import React, { useState, useCallback, useEffect } from 'react';
import {
    View, Text, TouchableOpacity, StyleSheet, FlatList,
    ActivityIndicator, RefreshControl, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { COLORS, SHADOWS } from '../lib/theme';
import { getNotificationsForUser, markAsRead, markAllAsRead } from '../lib/notification';
import type { AppNotification } from '../lib/notification';

interface Props {
    userId: string;
    onBack: () => void;
}

function getNotifIcon(type: string): { name: string; color: string; bg: string } {
    switch (type) {
        case 'status_update': return { name: 'swap-horizontal-outline', color: '#1565C0', bg: '#E3F2FD' };
        case 'new_complaint': return { name: 'add-circle-outline', color: '#2E7D32', bg: '#E8F5E9' };
        case 'escalation': return { name: 'alert-circle-outline', color: '#C62828', bg: '#FFEBEE' };
        case 'announcement': return { name: 'megaphone-outline', color: '#7C4DFF', bg: '#EDE7F6' };
        default: return { name: 'notifications-outline', color: COLORS.textSecondary, bg: '#F5F5F5' };
    }
}

function formatTime(dateStr: string): string {
    const d = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const mins = Math.floor(diffMs / 60000);
    const hrs = Math.floor(diffMs / 3600000);
    const days = Math.floor(diffMs / 86400000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    if (hrs < 24) return `${hrs}h ago`;
    if (days < 7) return `${days}d ago`;
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export default function NotificationsScreen({ userId, onBack }: Props) {
    const [notifications, setNotifications] = useState<AppNotification[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const load = useCallback(async () => {
        try {
            const data = await getNotificationsForUser(userId);
            setNotifications(data);
        } catch (e) { console.error(e); }
        finally { setLoading(false); setRefreshing(false); }
    }, [userId]);

    useEffect(() => { load(); }, [load]);

    // Auto-refresh every 10 seconds
    useEffect(() => {
        const interval = setInterval(load, 10000);
        return () => clearInterval(interval);
    }, [load]);

    const handleMarkAllRead = async () => {
        await markAllAsRead(userId);
        load();
    };

    const handleTap = async (item: AppNotification) => {
        if (!item.read) {
            await markAsRead(item.id);
            load();
        }
    };

    const unreadCount = notifications.filter(n => !n.read).length;

    const renderNotif = ({ item }: { item: AppNotification }) => {
        const icon = getNotifIcon(item.type);
        return (
            <TouchableOpacity
                style={[styles.notifCard, !item.read && styles.notifUnread]}
                onPress={() => handleTap(item)}
                activeOpacity={0.7}
            >
                <View style={[styles.notifIconBg, { backgroundColor: icon.bg }]}>
                    <Ionicons name={icon.name as any} size={22} color={icon.color} />
                </View>
                <View style={styles.notifContent}>
                    <View style={styles.notifTitleRow}>
                        <Text style={[styles.notifTitle, !item.read && styles.notifTitleUnread]} numberOfLines={1}>
                            {item.title}
                        </Text>
                        {!item.read && <View style={styles.unreadDot} />}
                    </View>
                    <Text style={styles.notifBody} numberOfLines={2}>{item.body}</Text>
                    <Text style={styles.notifTime}>{formatTime(item.created_at)}</Text>
                </View>
            </TouchableOpacity>
        );
    };

    const renderEmpty = () => (
        <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
                <Ionicons name="notifications-off-outline" size={48} color={COLORS.textLight} />
            </View>
            <Text style={styles.emptyTitle}>No Notifications</Text>
            <Text style={styles.emptyText}>You'll receive updates when your complaint status changes.</Text>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity style={styles.backBtn} onPress={onBack}>
                    <Ionicons name="arrow-back" size={24} color={COLORS.white} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Notifications</Text>
                {unreadCount > 0 ? (
                    <TouchableOpacity style={styles.markAllBtn} onPress={handleMarkAllRead}>
                        <Ionicons name="checkmark-done" size={20} color={COLORS.white} />
                    </TouchableOpacity>
                ) : <View style={{ width: 40 }} />}
            </View>

            {/* Live indicator */}
            <View style={styles.liveBar}>
                <View style={styles.liveDot} />
                <Text style={styles.liveText}>Live updates • Auto-refreshing</Text>
                {unreadCount > 0 && (
                    <View style={styles.unreadBadge}>
                        <Text style={styles.unreadBadgeText}>{unreadCount} new</Text>
                    </View>
                )}
            </View>

            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={COLORS.primary} />
                </View>
            ) : (
                <FlatList
                    data={notifications}
                    keyExtractor={item => item.id}
                    renderItem={renderNotif}
                    contentContainerStyle={[styles.listContent, notifications.length === 0 && styles.listEmpty]}
                    ListEmptyComponent={renderEmpty}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} colors={[COLORS.primary]} />}
                    showsVerticalScrollIndicator={false}
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    header: {
        backgroundColor: COLORS.primary, flexDirection: 'row', alignItems: 'center',
        justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 16,
        borderBottomLeftRadius: 20, borderBottomRightRadius: 20,
    },
    backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 18, fontWeight: '700', color: COLORS.white },
    markAllBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
    liveBar: {
        flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 10, gap: 8,
    },
    liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#4CAF50' },
    liveText: { fontSize: 12, color: COLORS.textLight, flex: 1 },
    unreadBadge: { backgroundColor: '#C62828', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
    unreadBadgeText: { fontSize: 11, fontWeight: '700', color: '#fff' },
    loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    listContent: { padding: 16, paddingBottom: 40 },
    listEmpty: { flex: 1 },
    notifCard: {
        flexDirection: 'row', backgroundColor: COLORS.white, borderRadius: 14, padding: 16,
        marginBottom: 10, gap: 14, ...SHADOWS.small,
    },
    notifUnread: { backgroundColor: '#F0FFF0', borderLeftWidth: 3, borderLeftColor: COLORS.primary },
    notifIconBg: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
    notifContent: { flex: 1 },
    notifTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
    notifTitle: { fontSize: 14, fontWeight: '600', color: COLORS.text, flex: 1 },
    notifTitleUnread: { fontWeight: '800' },
    unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.primary },
    notifBody: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 18, marginBottom: 6 },
    notifTime: { fontSize: 11, color: COLORS.textLight },
    emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
    emptyIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: COLORS.surfaceAlt, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
    emptyTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginBottom: 8 },
    emptyText: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 20 },
});
