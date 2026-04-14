import { supabase } from './supabase';

export type NotificationType = 'status_update' | 'new_complaint' | 'escalation' | 'announcement';

export interface AppNotification {
    id: string;
    user_id: string | null;
    type: NotificationType;
    title: string;
    body: string;
    complaint_id?: string;
    read: boolean;
    created_at: string;
}

export interface DeviceToken {
    id: string;
    user_id: string;
    token: string;
    created_at: string;
}

// ===== DEVICE TOKEN APIs (POST /register-device) =====

export async function registerDeviceToken(userId: string, token: string): Promise<DeviceToken> {
    const { data: existing } = await supabase
        .from('device_tokens')
        .select('*')
        .eq('user_id', userId)
        .eq('token', token)
        .maybeSingle();
    if (existing) {
        return {
            id: String(existing.id),
            user_id: String(existing.user_id),
            token: String(existing.token),
            created_at: String(existing.created_at || new Date().toISOString()),
        };
    }
    const { data, error } = await supabase
        .from('device_tokens')
        .insert({ user_id: userId, token })
        .select('*')
        .single();
    if (error) throw error;
    return {
        id: String(data.id),
        user_id: String(data.user_id),
        token: String(data.token),
        created_at: String(data.created_at || new Date().toISOString()),
    };
}

export async function getDeviceTokens(): Promise<DeviceToken[]> {
    const { data, error } = await supabase.from('device_tokens').select('*').order('created_at', { ascending: false });
    if (error) return [];
    return (data || []).map((row: any) => ({
        id: String(row.id),
        user_id: String(row.user_id),
        token: String(row.token),
        created_at: String(row.created_at || new Date().toISOString()),
    }));
}

// ===== NOTIFICATION APIs =====

export async function getNotifications(): Promise<AppNotification[]> {
    const { data, error } = await supabase
        .from('feedback')
        .select('*')
        .eq('type', 'notification')
        .order('created_at', { ascending: false });
    if (error) return [];
    return (data || []).map((row: any) => ({
        id: String(row.id),
        user_id: row.user_id ? String(row.user_id) : null,
        type: (row.notification_type || 'announcement') as NotificationType,
        title: String(row.title || ''),
        body: String(row.message || ''),
        complaint_id: row.complaint_id ? String(row.complaint_id) : undefined,
        read: Boolean(row.read),
        created_at: String(row.created_at || new Date().toISOString()),
    }));
}

export async function createNotification(params: {
    user_id?: string | null;
    type: NotificationType;
    title: string;
    body: string;
    complaint_id?: string;
}): Promise<AppNotification> {
    const payload = {
        user_id: params.user_id ?? null,
        type: 'notification',
        notification_type: params.type,
        title: params.title,
        message: params.body,
        complaint_id: params.complaint_id ?? null,
        read: false,
    };
    const { data, error } = await supabase.from('feedback').insert(payload).select('*').single();
    if (error) throw error;
    return {
        id: String(data.id),
        user_id: data.user_id ? String(data.user_id) : (params.user_id ?? null),
        type: (data.notification_type || params.type) as NotificationType,
        title: String(data.title || params.title),
        body: String(data.message || params.body),
        complaint_id: data.complaint_id ? String(data.complaint_id) : undefined,
        read: Boolean(data.read),
        created_at: String(data.created_at || new Date().toISOString()),
    };
}

export async function getNotificationsForUser(userId: string): Promise<AppNotification[]> {
    const notifs = await getNotifications();
    return notifs.filter(n => n.user_id === userId || (n.type === 'announcement' && n.user_id === null));
}

export async function getNotificationsForAdmin(): Promise<AppNotification[]> {
    const notifs = await getNotifications();
    return notifs.filter(n => n.type === 'new_complaint' || n.type === 'escalation' || n.type === 'announcement');
}

export async function getUnreadCount(userId: string): Promise<number> {
    const notifs = await getNotificationsForUser(userId);
    return notifs.filter(n => !n.read).length;
}

export async function getAdminUnreadCount(): Promise<number> {
    const notifs = await getNotificationsForAdmin();
    return notifs.filter(n => !n.read).length;
}

export async function markAsRead(notificationId: string): Promise<void> {
    await supabase.from('feedback').update({ read: true }).eq('id', notificationId).eq('type', 'notification');
}

export async function markAllAsRead(userId: string): Promise<void> {
    await supabase
        .from('feedback')
        .update({ read: true })
        .eq('type', 'notification')
        .eq('user_id', userId);
}

export async function markAllAdminAsRead(): Promise<void> {
    const notifs = await getNotificationsForAdmin();
    await Promise.all(notifs.filter(n => !n.read).map(n => markAsRead(n.id)));
}

// ===== NOTIFICATION TRIGGERS =====

/** When a new complaint is created → notify ward members */
export async function notifyNewComplaint(complaintId: string, wardNumber: number, category: string): Promise<void> {
    await createNotification({
        type: 'new_complaint',
        title: 'New Complaint Filed',
        body: `A new ${category} complaint has been filed in Ward ${wardNumber}.`,
        complaint_id: complaintId,
    });
}

/** When status is updated → notify the user */
export async function notifyStatusUpdate(
    userId: string,
    complaintId: string,
    newStatus: string
): Promise<void> {
    const messages: Record<string, string> = {
        'In Progress': 'Your complaint is now being worked on.',
        'Completed': 'Your complaint has been resolved! Thank you for reporting.',
        'Pending': 'Your complaint status has been reset to pending.',
    };
    await createNotification({
        user_id: userId,
        type: 'status_update',
        title: `Complaint ${newStatus}`,
        body: messages[newStatus] || `Your complaint status changed to ${newStatus}.`,
        complaint_id: complaintId,
    });
}

/** When complaint is escalated → notify chairman */
export async function notifyEscalation(
    complaintId: string,
    wardNumber: number,
    userId: string
): Promise<void> {
    // Admin-visible escalation notification (no user binding).
    await createNotification({
        type: 'escalation',
        title: '⚠️ Complaint Escalated',
        body: `A complaint in Ward ${wardNumber} has been pending for over 48 hours and has been auto-escalated.`,
        complaint_id: complaintId,
    });
    // Also notify the user
    await createNotification({
        user_id: userId,
        type: 'escalation',
        title: 'Complaint Escalated',
        body: 'Your complaint has been escalated to the Town Chairman for faster resolution.',
        complaint_id: complaintId,
    });
}

// ===== ESCALATION ENGINE =====

const ESCALATION_THRESHOLD_MS = 48 * 60 * 60 * 1000; // 48 hours
// For demo: use 2 minutes so users can see it in action
const DEMO_ESCALATION_THRESHOLD_MS = 2 * 60 * 1000; // 2 minutes

export async function runEscalationCheck(): Promise<number> {
    try {
        const { data: complaints } = await supabase.from('complaints').select('*');
        const now = Date.now();
        let escalatedCount = 0;
        for (const c of complaints || []) {
            if (
                c.status === 'Pending' &&
                !c.escalated &&
                (now - new Date(c.created_at).getTime()) > DEMO_ESCALATION_THRESHOLD_MS
            ) {
                await supabase
                    .from('complaints')
                    .update({ escalated: true, escalated_at: new Date().toISOString(), updated_at: new Date().toISOString() })
                    .eq('id', c.id);
                notifyEscalation(String(c.id), Number(c.ward_number), String(c.user_id));
                escalatedCount++;
            }
        }
        return escalatedCount;
    } catch (e) {
        console.error('Escalation check failed:', e);
        return 0;
    }
}

export async function getLastEscalationRun(): Promise<string | null> {
    const { data } = await supabase
        .from('complaints')
        .select('updated_at')
        .eq('escalated', true)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();
    return data?.updated_at || null;
}
