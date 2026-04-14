import { supabase } from './supabase';

export interface Upvote {
    id: string;
    user_id: string;
    complaint_id: string;
    created_at: string;
}

/**
 * POST /complaint/:id/upvote
 * Returns { success, upvote_count, already_upvoted }
 */
export async function toggleUpvote(
    userId: string,
    complaintId: string
): Promise<{ upvoted: boolean; upvote_count: number }> {
    const { data: existing, error: existingErr } = await supabase
        .from('upvotes')
        .select('id')
        .eq('user_id', userId)
        .eq('complaint_id', complaintId)
        .maybeSingle();
    if (existingErr) throw existingErr;

    if (existing?.id) {
        const { error: delErr } = await supabase.from('upvotes').delete().eq('id', existing.id);
        if (delErr) throw delErr;
        const count = await getUpvoteCount(complaintId);
        await updateCachedCount(complaintId, count);
        return { upvoted: false, upvote_count: count };
    }

    const { error: insertErr } = await supabase
        .from('upvotes')
        .insert({ user_id: userId, complaint_id: complaintId });
    if (insertErr) throw insertErr;
    const count = await getUpvoteCount(complaintId);
    await updateCachedCount(complaintId, count);
    return { upvoted: true, upvote_count: count };
}

/** Check if user has upvoted a complaint */
export async function hasUserUpvoted(userId: string, complaintId: string): Promise<boolean> {
    const { data, error } = await supabase
        .from('upvotes')
        .select('id')
        .eq('user_id', userId)
        .eq('complaint_id', complaintId)
        .maybeSingle();
    if (error) return false;
    return Boolean(data?.id);
}

/** Get upvote count for a complaint */
export async function getUpvoteCount(complaintId: string): Promise<number> {
    const { count } = await supabase
        .from('upvotes')
        .select('*', { count: 'exact', head: true })
        .eq('complaint_id', complaintId);
    return count || 0;
}

/** Get all upvote counts as a map { complaintId: count } */
export async function getAllUpvoteCounts(): Promise<Record<string, number>> {
    const { data: upvotes } = await supabase.from('upvotes').select('complaint_id');
    const counts: Record<string, number> = {};
    for (const u of upvotes || []) {
        counts[u.complaint_id] = (counts[u.complaint_id] || 0) + 1;
    }
    return counts;
}

/** Get set of complaint IDs the user has upvoted */
export async function getUserUpvotedIds(userId: string): Promise<Set<string>> {
    const { data } = await supabase.from('upvotes').select('complaint_id').eq('user_id', userId);
    return new Set((data || []).map((u: any) => String(u.complaint_id)));
}

/** Update the cached upvote_count on the complaint record */
async function updateCachedCount(complaintId: string, count: number): Promise<void> {
    await supabase
        .from('complaints')
        .update({ upvote_count: count, updated_at: new Date().toISOString() })
        .eq('id', complaintId);
}
