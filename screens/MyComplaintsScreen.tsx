import React, { useState, useCallback, useEffect } from 'react';
import {
    View, Text, TouchableOpacity, StyleSheet, FlatList,
    ActivityIndicator, RefreshControl, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { COLORS, SHADOWS } from '../lib/theme';
import { getComplaintsByUser, subscribeToComplaints } from '../lib/storage';
import { getCategoryIcon, getCategoryColor, getCategoryBg, getPriorityColor, getPriorityBg } from '../lib/ai';
import type { User, Complaint } from '../lib/storage';

interface Props { user: User; onBack: () => void; }

function getStatusColor(s: string) {
    switch (s) { case 'Pending': return '#9E9E9E'; case 'In Progress': return '#FF8F00'; case 'Completed': return '#2E7D32'; default: return '#888'; }
}
function getStatusBg(s: string) {
    switch (s) { case 'Pending': return '#F5F5F5'; case 'In Progress': return '#FFF3E0'; case 'Completed': return '#E8F5E9'; default: return '#F5F5F5'; }
}
function getStatusIcon(s: string) {
    switch (s) { case 'Pending': return 'time-outline'; case 'In Progress': return 'construct-outline'; case 'Completed': return 'checkmark-circle-outline'; default: return 'help-outline'; }
}

function formatDate(dateStr: string) {
    const d = new Date(dateStr); const now = new Date();
    const ms = now.getTime() - d.getTime();
    const mins = Math.floor(ms / 60000); const hrs = Math.floor(ms / 3600000); const days = Math.floor(ms / 86400000);
    if (mins < 1) return 'Just now'; if (mins < 60) return `${mins}m ago`;
    if (hrs < 24) return `${hrs}h ago`; if (days < 7) return `${days}d ago`;
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function MyComplaintsScreen({ user, onBack }: Props) {
    const [complaints, setComplaints] = useState<Complaint[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const load = useCallback(async () => {
        try { setComplaints(await getComplaintsByUser(user.id)); }
        catch (e) { console.error(e); }
        finally { setLoading(false); setRefreshing(false); }
    }, [user.id]);

    useEffect(() => { load(); }, [load]);
    useEffect(() => { const i = setInterval(load, 15000); return () => clearInterval(i); }, [load]);
    useEffect(() => {
        const unsubscribe = subscribeToComplaints(load);
        return unsubscribe;
    }, [load]);

    const renderComplaint = ({ item }: { item: Complaint }) => {
        const sc = getStatusColor(item.status); const si = getStatusIcon(item.status); const sb = getStatusBg(item.status);
        const cc = item.category ? getCategoryColor(item.category) : '#888';
        const cb = item.category ? getCategoryBg(item.category) : '#F5F5F5';
        const ci = item.category ? getCategoryIcon(item.category) : 'help-outline';
        const pc = item.priority ? getPriorityColor(item.priority) : '#888';
        const pb = item.priority ? getPriorityBg(item.priority) : '#F5F5F5';

        return (
            <View style={[styles.card, { borderLeftColor: sc }]}>
                <View style={styles.cardHeader}>
                    <View style={styles.wardBadge}>
                        <Ionicons name="location" size={13} color={COLORS.primary} />
                        <Text style={styles.wardText}>Ward {item.ward_number}</Text>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: sb }]}>
                        <Ionicons name={si as any} size={13} color={sc} />
                        <Text style={[styles.statusText, { color: sc }]}>{item.status}</Text>
                    </View>
                </View>

                <View style={styles.tagsRow}>
                    {item.category && (
                        <View style={[styles.tag, { backgroundColor: cb }]}>
                            <MaterialIcons name={ci as any} size={12} color={cc} />
                            <Text style={[styles.tagText, { color: cc }]}>{item.category}</Text>
                        </View>
                    )}
                    {item.priority && (
                        <View style={[styles.tag, { backgroundColor: pb }]}>
                            <Ionicons name={item.priority === 'Urgent' ? 'alert-circle' : 'checkmark-circle'} size={12} color={pc} />
                            <Text style={[styles.tagText, { color: pc }]}>{item.priority}</Text>
                        </View>
                    )}
                    {item.escalated && (
                        <View style={[styles.tag, { backgroundColor: '#FFEBEE' }]}>
                            <Ionicons name="arrow-up-circle" size={12} color="#C62828" />
                            <Text style={[styles.tagText, { color: '#C62828' }]}>Escalated</Text>
                        </View>
                    )}
                    {item.voice_url && (
                        <View style={[styles.tag, { backgroundColor: '#EDE7F6' }]}>
                            <Ionicons name="mic" size={12} color="#7C4DFF" />
                            <Text style={[styles.tagText, { color: '#7C4DFF' }]}>Voice</Text>
                        </View>
                    )}
                </View>

                <Text style={styles.complaintText} numberOfLines={3}>{item.text}</Text>

                <View style={styles.cardFooter}>
                    <View style={styles.footerItem}>
                        <Ionicons name="time-outline" size={13} color={COLORS.textLight} />
                        <Text style={styles.footerText}>{formatDate(item.created_at)}</Text>
                    </View>
                    <Text style={styles.complaintId}>#{item.id.slice(-6).toUpperCase()}</Text>
                </View>

                {item.updated_at && item.updated_at !== item.created_at && (
                    <View style={styles.updatedRow}>
                        <Ionicons name="refresh-outline" size={11} color={COLORS.textLight} />
                        <Text style={styles.updatedText}>Updated {formatDate(item.updated_at)}</Text>
                    </View>
                )}
            </View>
        );
    };

    const renderEmpty = () => (
        <View style={styles.emptyState}>
            <View style={styles.emptyIcon}><MaterialIcons name="inbox" size={48} color={COLORS.textLight} /></View>
            <Text style={styles.emptyTitle}>No Complaints Yet</Text>
            <Text style={styles.emptyText}>You haven't submitted any complaints.{"\n"}Tap back and report an issue.</Text>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity style={styles.backBtn} onPress={onBack}>
                    <Ionicons name="arrow-back" size={24} color={COLORS.white} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>My Complaints</Text>
                <View style={styles.countBadge}><Text style={styles.countText}>{complaints.length}</Text></View>
            </View>
            <View style={styles.liveBar}><View style={styles.liveDot} /><Text style={styles.liveText}>Auto-refreshing every 15s</Text></View>
            {loading ? (
                <View style={styles.loadingContainer}><ActivityIndicator size="large" color={COLORS.primary} /></View>
            ) : (
                <FlatList data={complaints} keyExtractor={i => i.id} renderItem={renderComplaint}
                    contentContainerStyle={[styles.listContent, complaints.length === 0 && styles.listEmpty]}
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
    header: { backgroundColor: COLORS.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 16, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 },
    backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 18, fontWeight: '700', color: COLORS.white },
    countBadge: { minWidth: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
    countText: { fontSize: 14, fontWeight: '700', color: COLORS.white },
    liveBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 8, gap: 6 },
    liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#4CAF50' },
    liveText: { fontSize: 11, color: COLORS.textLight },
    loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    listContent: { padding: 16, paddingBottom: 40 },
    listEmpty: { flex: 1 },
    card: { backgroundColor: COLORS.white, borderRadius: 14, padding: 16, marginBottom: 12, borderLeftWidth: 4, ...SHADOWS.medium },
    cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
    wardBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#E8F5E9', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
    wardText: { fontSize: 11, fontWeight: '700', color: COLORS.primary },
    statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
    statusText: { fontSize: 11, fontWeight: '700' },
    tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginBottom: 8 },
    tag: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 5 },
    tagText: { fontSize: 10, fontWeight: '700' },
    complaintText: { fontSize: 14, color: COLORS.text, lineHeight: 20, marginBottom: 10 },
    cardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: COLORS.borderLight, paddingTop: 8 },
    footerItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    footerText: { fontSize: 11, color: COLORS.textLight },
    complaintId: { fontSize: 10, fontWeight: '600', color: COLORS.textLight, fontFamily: Platform.OS === 'web' ? 'monospace' : undefined },
    updatedRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6, paddingTop: 6, borderTopWidth: 1, borderTopColor: COLORS.borderLight },
    updatedText: { fontSize: 10, color: COLORS.textLight, fontStyle: 'italic' },
    emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
    emptyIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: COLORS.surfaceAlt, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
    emptyTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginBottom: 8 },
    emptyText: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 19 },
});
