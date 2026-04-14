import type { ComplaintCategory, ComplaintPriority } from './ai';
import { notifyNewComplaint, notifyStatusUpdate } from './notification';
import { supabase } from './supabase';

let adminSessionCache: AdminUser | null = null;

export interface User {
    id: string;
    phone_number: string;
    created_at: string;
}

export interface Complaint {
    id: string;
    user_id: string;
    text: string;
    ward_number: number;
    status: 'Pending' | 'In Progress' | 'Completed';
    category: ComplaintCategory;
    priority: ComplaintPriority;
    image_uri: string | null;
    voice_url: string | null;
    ai_confidence: number;
    ai_keywords: string[];
    escalated: boolean;
    escalated_at: string | null;
    upvote_count: number;
    created_at: string;
    updated_at: string;
}

export interface AdminUser {
    id: string;
    username: string;
    role: 'ward_member' | 'chairman';
    name: string;
}

const ADMIN_ACCOUNTS: (AdminUser & { password: string })[] = [
    { id: 'admin_ward_1', username: 'ward1', password: 'ward123', role: 'ward_member', name: 'Ward Member 1' },
    { id: 'admin_ward_2', username: 'ward2', password: 'ward123', role: 'ward_member', name: 'Ward Member 2' },
    { id: 'admin_chair', username: 'chairman', password: 'chair123', role: 'chairman', name: 'Town Chairman' },
];

function normalizePhone(phone: string): string {
    const digits = phone.replace(/\D/g, '');
    return digits.startsWith('91') ? `+${digits}` : `+91${digits}`;
}

function toUser(row: any): User {
    return {
        id: String(row.id),
        phone_number: String(row.phone_number || ''),
        created_at: String(row.created_at || new Date().toISOString()),
    };
}

function toComplaint(row: any): Complaint {
    return {
        id: String(row.id),
        user_id: String(row.user_id),
        text: String(row.text || ''),
        ward_number: Number(row.ward_number || 0),
        status: (row.status || 'Pending') as Complaint['status'],
        category: (row.category || 'Other') as ComplaintCategory,
        priority: (row.priority || 'Normal') as ComplaintPriority,
        image_uri: row.image_url ?? row.image_uri ?? null,
        voice_url: row.voice_url ?? null,
        ai_confidence: Number(row.ai_confidence || 0),
        ai_keywords: Array.isArray(row.ai_keywords) ? row.ai_keywords : [],
        escalated: Boolean(row.escalated),
        escalated_at: row.escalated_at ?? null,
        upvote_count: Number(row.upvote_count || 0),
        created_at: String(row.created_at || new Date().toISOString()),
        updated_at: String(row.updated_at || row.created_at || new Date().toISOString()),
    };
}

async function ensureUserForAuth(phone: string): Promise<User> {
    const auth = await supabase.auth.getUser();
    if (!auth.data.user) throw new Error('Not authenticated');
    const userId = auth.data.user.id;
    const { data: existing, error: selErr } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .maybeSingle();
    if (selErr) throw selErr;
    if (existing) return toUser(existing);

    const payload = {
        id: userId,
        phone_number: normalizePhone(phone),
        created_at: new Date().toISOString(),
    };
    const { data: created, error: insErr } = await supabase
        .from('users')
        .insert(payload)
        .select('*')
        .single();
    if (insErr) throw insErr;
    return toUser(created);
}

// ===== USER APIs =====

export async function getUsers(): Promise<User[]> {
    const { data, error } = await supabase
        .from('users')
        .select('*')
        .order('created_at', { ascending: false });
    if (error) return [];
    return (data || []).map(toUser);
}

export async function requestOtp(phone: string): Promise<void> {
    const { error } = await supabase.auth.signInWithOtp({ phone: normalizePhone(phone) });
    if (error) throw error;
}

export async function verifyOtpAndLogin(phone: string, token: string): Promise<User> {
    const { error } = await supabase.auth.verifyOtp({
        phone: normalizePhone(phone),
        token,
        type: 'sms',
    });
    if (error) throw error;
    return ensureUserForAuth(phone);
}

export async function loginOrRegister(phone: string): Promise<User> {
    return ensureUserForAuth(phone);
}

export async function getCurrentSession(): Promise<User | null> {
    const { data } = await supabase.auth.getSession();
    const session = data.session;
    if (!session?.user?.id) return null;
    const { data: profile, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', session.user.id)
        .maybeSingle();
    if (error || !profile) return null;
    return toUser(profile);
}

export async function logout(): Promise<void> {
    await supabase.auth.signOut();
}

// ===== ADMIN AUTH =====

export async function adminLogin(username: string, password: string): Promise<AdminUser | null> {
    const a = ADMIN_ACCOUNTS.find(x => x.username === username && x.password === password);
    if (!a) return null;
    const au: AdminUser = { id: a.id, username: a.username, role: a.role, name: a.name };
    adminSessionCache = au;
    return au;
}

export async function getAdminSession(): Promise<AdminUser | null> {
    return adminSessionCache;
}

export async function adminLogout(): Promise<void> { adminSessionCache = null; }

// ===== COMPLAINT APIs =====

export async function getComplaints(): Promise<Complaint[]> {
    const { data, error } = await supabase
        .from('complaints')
        .select('*')
        .order('created_at', { ascending: false });
    if (error) return [];
    const complaints = (data || []).map(toComplaint);
    const { data: upvotes } = await supabase.from('upvotes').select('complaint_id');
    const counts = new Map<string, number>();
    (upvotes || []).forEach((u: any) => {
        const key = String(u.complaint_id);
        counts.set(key, (counts.get(key) || 0) + 1);
    });
    return complaints.map(c => ({ ...c, upvote_count: counts.get(c.id) || c.upvote_count || 0 }));
}

async function uploadFileToBucket(bucket: string, fileUri: string): Promise<string> {
    if (!fileUri) return '';
    if (fileUri.startsWith('http')) return fileUri;
    if (!fileUri.includes('://')) return fileUri;
    const filename = fileUri.split('/').pop() || `${Date.now()}`;
    const ext = filename.includes('.') ? filename.split('.').pop() : 'bin';
    const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const response = await fetch(fileUri);
    const blob = await response.blob();
    const bytes = await blob.arrayBuffer();
    const { error } = await supabase.storage.from(bucket).upload(path, bytes, {
        contentType: blob.type || 'application/octet-stream',
        upsert: false,
    });
    if (error) throw error;
    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    return data.publicUrl;
}

export async function uploadImage(fileUri: string): Promise<string | null> {
    if (!fileUri) return null;
    return uploadFileToBucket('complaint-images', fileUri);
}

export async function uploadAudio(fileUri: string): Promise<string | null> {
    if (!fileUri) return null;
    return uploadFileToBucket('complaint-audio', fileUri);
}

export async function createComplaint(params: {
    user_id: string; text: string; ward_number: number;
    category: ComplaintCategory; priority: ComplaintPriority;
    image_uri?: string | null; voice_url?: string | null;
    ai_confidence?: number; ai_keywords?: string[];
}): Promise<Complaint> {
    const imageUrl = params.image_uri ? await uploadImage(params.image_uri).catch(() => null) : null;
    const voiceUrl = params.voice_url ? await uploadAudio(params.voice_url).catch(() => params.voice_url || null) : null;
    const payload = {
        user_id: params.user_id,
        text: params.text,
        ward_number: params.ward_number,
        status: 'Pending',
        category: params.category,
        priority: params.priority,
        image_url: imageUrl,
        voice_url: voiceUrl,
        ai_confidence: params.ai_confidence || 0,
        ai_keywords: params.ai_keywords || [],
        escalated: false,
        escalated_at: null,
    };
    const { data, error } = await supabase.from('complaints').insert(payload).select('*').single();
    if (error) throw error;
    const nc = toComplaint(data);
    notifyNewComplaint(nc.id, nc.ward_number, nc.category).catch(() => { });
    return nc;
}

export async function getComplaintsByUser(userId: string): Promise<Complaint[]> {
    return (await getComplaints()).filter(c => c.user_id === userId);
}

// ===== PUBLIC FEED API: GET /public/complaints =====

export type PublicSortBy = 'upvotes' | 'latest' | 'urgent';

export async function getPublicComplaints(sortBy: PublicSortBy = 'upvotes'): Promise<Complaint[]> {
    let complaints = await getComplaints();
    switch (sortBy) {
        case 'upvotes':
            complaints.sort((a, b) => (b.upvote_count || 0) - (a.upvote_count || 0));
            break;
        case 'latest':
            complaints.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
            break;
        case 'urgent':
            complaints.sort((a, b) => {
                const pa = a.priority === 'Urgent' ? 1 : 0;
                const pb = b.priority === 'Urgent' ? 1 : 0;
                if (pb !== pa) return pb - pa;
                return (b.upvote_count || 0) - (a.upvote_count || 0);
            });
            break;
    }
    return complaints;
}

// ===== ADMIN COMPLAINT APIs =====

export async function getAdminComplaints(filters?: {
    ward_number?: number | null; status?: string | null;
    priority?: string | null; category?: string | null;
    escalated?: boolean | null; sort_by_upvotes?: boolean | null;
}): Promise<Complaint[]> {
    let complaints = await getComplaints();
    if (filters?.ward_number) complaints = complaints.filter(c => c.ward_number === filters.ward_number);
    if (filters?.status) complaints = complaints.filter(c => c.status === filters.status);
    if (filters?.priority) complaints = complaints.filter(c => c.priority === filters.priority);
    if (filters?.category) complaints = complaints.filter(c => c.category === filters.category);
    if (filters?.escalated === true) complaints = complaints.filter(c => c.escalated === true);
    if (filters?.sort_by_upvotes) complaints.sort((a, b) => (b.upvote_count || 0) - (a.upvote_count || 0));
    return complaints;
}

export async function updateComplaintStatus(
    complaintId: string, status: 'Pending' | 'In Progress' | 'Completed'
): Promise<Complaint | null> {
    const { data: current, error: currErr } = await supabase
        .from('complaints')
        .select('*')
        .eq('id', complaintId)
        .maybeSingle();
    if (currErr || !current) return null;
    const prev = current.status as Complaint['status'];
    const { data, error } = await supabase
        .from('complaints')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', complaintId)
        .select('*')
        .single();
    if (error) throw error;
    const updated = toComplaint(data);
    if (prev !== status) notifyStatusUpdate(updated.user_id, complaintId, status).catch(() => { });
    return updated;
}

export async function getComplaintById(id: string): Promise<Complaint | null> {
    const { data, error } = await supabase.from('complaints').select('*').eq('id', id).maybeSingle();
    if (error || !data) return null;
    const complaint = toComplaint(data);
    const { count } = await supabase.from('upvotes').select('*', { count: 'exact', head: true }).eq('complaint_id', id);
    complaint.upvote_count = count || 0;
    return complaint;
}

export async function getUserPhone(userId: string): Promise<string> {
    const { data, error } = await supabase.from('users').select('phone_number').eq('id', userId).maybeSingle();
    if (error || !data) return 'Unknown';
    return String(data.phone_number || 'Unknown');
}

export function subscribeToComplaints(onChange: () => void): () => void {
    const channel = supabase
        .channel(`complaints-watch-${Date.now()}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'complaints' }, onChange)
        .subscribe();
    return () => { supabase.removeChannel(channel); };
}
