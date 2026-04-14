import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
    View, Text, TouchableOpacity, StyleSheet, FlatList,
    ActivityIndicator, RefreshControl, Platform, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { COLORS, SHADOWS } from '../lib/theme';
import { getPublicComplaints } from '../lib/storage';
import type { Complaint, PublicSortBy } from '../lib/storage';
import { getCategoryIcon, getCategoryColor, getCategoryBg } from '../lib/ai';
import { toggleUpvote, getUserUpvotedIds } from '../lib/upvotes';

interface Props { userId: string; onBack: () => void; }

const SORT_OPTIONS: { key: PublicSortBy; label: string; icon: string }[] = [
    { key: 'upvotes', label: 'Top Voted', icon: 'arrow-up-circle' },
    { key: 'latest', label: 'Latest', icon: 'time-outline' },
    { key: 'urgent', label: 'Urgent', icon: 'alert-circle' },
];

function getStatusColor(s: string) {
    switch (s) { case 'Pending': return '#9E9E9E'; case 'In Progress': return '#FF8F00'; case 'Completed': return '#2E7D32'; default: return '#888'; }
}
function getStatusBg(s: string) {
    switch (s) { case 'Pending': return '#F5F5F5'; case 'In Progress': return '#FFF3E0'; case 'Completed': return '#E8F5E9'; default: return '#F5F5F5'; }
}

function formatTime(dateStr: string): string {
    const d = new Date(dateStr); const now = new Date();
    const ms = now.getTime() - d.getTime();
    const mins = Math.floor(ms / 60000); const hrs = Math.floor(ms / 3600000); const days = Math.floor(ms / 86400000);
    if (mins < 1) return 'Just now'; if (mins < 60) return `${mins}m ago`;
    if (hrs < 24) return `${hrs}h ago`; if (days < 7) return `${days}d ago`;
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export default function PublicFeedScreen({ userId, onBack }: Props) {
    const [complaints, setComplaints] = useState<Complaint[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [sortBy, setSortBy] = useState<PublicSortBy>('upvotes');
    const [upvotedIds, setUpvotedIds] = useState<Set<string>>(new Set());
    const [animatingId, setAnimatingId] = useState<string | null>(null);

    const load = useCallback(async () => {
        try {
            const [data, ids] = await Promise.all([
                getPublicComplaints(sortBy),
                getUserUpvotedIds(userId),
            ]);
            setComplaints(data);
            setUpvotedIds(ids);
        } catch (e) { console.error(e); }
        finally { setLoading(false); setRefreshing(false); }
    }, [sortBy, userId]);

    useEffect(() => { setLoading(true); load(); }, [load]);
    useEffect(() => { const i = setInterval(load, 20000); return () => clearInterval(i); }, [load]);

    const handleUpvote = async (complaintId: string) => {
        setAnimatingId(complaintId);
        try {
            const result = await toggleUpvote(userId, complaintId);
            // Optimistic update
            setComplaints(prev => prev.map(c =>
                c.id === complaintId ? { ...c, upvote_count: result.upvote_count } : c
            ));
            setUpvotedIds(prev => {
                const next = new Set(prev);
                if (result.upvoted) next.add(complaintId); else next.delete(complaintId);
                return next;
            });
        } catch (e) { console.error(e); }
        finally { setTimeout(() => setAnimatingId(null), 300); }
    };

    const totalUpvotes = complaints.reduce((sum, c) => sum + (c.upvote_count || 0), 0);

    const renderCard = ({ item }: { item: Complaint }) => {
        const isUpvoted = upvotedIds.has(item.id);
        const sc = getStatusColor(item.status);
        const sBg = getStatusBg(item.status);
        const cc = item.category ? getCategoryColor(item.category) : '#888';
        const cBg = item.category ? getCategoryBg(item.category) : '#F5F5F5';
        const cIcon = item.category ? getCategoryIcon(item.category) : 'help-outline';
        const count = item.upvote_count || 0;

        return (
            <View style={styles.card}>
                {/* Upvote column */}
                <View style={styles.upvoteCol}>
                    <TouchableOpacity
                        style={[styles.upvoteBtn, isUpvoted && styles.upvoteBtnActive]}
                        onPress={() => handleUpvote(item.id)}
                        activeOpacity={0.6}
                    >
                        <Ionicons
                            name={isUpvoted ? 'arrow-up-circle' : 'arrow-up-circle-outline'}
                            size={28}
                            color={isUpvoted ? '#1B5E20' : '#9E9E9E'}
                        />
                    </TouchableOpacity>
                    <Text style={[styles.upvoteCount, isUpvoted && styles.upvoteCountActive]}>
                        {count}
                    </Text>
                </View>

                {/* Content column */}
                <View style={styles.cardContent}>
                    <View style={styles.cardTopRow}>
                        <View style={[styles.catBadge, { backgroundColor: cBg }]}>
                            <MaterialIcons name={cIcon as any} size={12} color={cc} />
                            <Text style={[styles.catText, { color: cc }]}>{item.category || 'Other'}</Text>
                        </View>
                        <View style={[styles.statusBadge, { backgroundColor: sBg }]}>
                            <View style={[styles.statusDot, { backgroundColor: sc }]} />
                            <Text style={[styles.statusText, { color: sc }]}>{item.status}</Text>
                        </View>
                    </View>

                    <Text style={styles.complaintText} numberOfLines={3}>{item.text}</Text>

                    <View style={styles.cardMeta}>
                        <View style={styles.metaItem}>
                            <Ionicons name="location" size={12} color={COLORS.textLight} />
                            <Text style={styles.metaText}>Ward {item.ward_number}</Text>
                        </View>
                        <View style={styles.metaItem}>
                            <Ionicons name="time-outline" size={12} color={COLORS.textLight} />
                            <Text style={styles.metaText}>{formatTime(item.created_at)}</Text>
                        </View>
                        {item.priority === 'Urgent' && (
                            <View style={styles.urgentTag}>
                                <Ionicons name="alert-circle" size={11} color="#C62828" />
                                <Text style={styles.urgentText}>Urgent</Text>
                            </View>
                        )}
                        {item.escalated && (
                            <View style={styles.escTag}>
                                <Ionicons name="arrow-up-circle" size={11} color="#B71C1C" />
                                <Text style={styles.escText}>Escalated</Text>
                            </View>
                        )}
                    </View>
                </View>
            </View>
        );
    };

    const renderEmpty = () => (
        <View style={styles.emptyState}>
            <MaterialIcons name="forum" size={56} color={COLORS.textLight} />
            <Text style={styles.emptyTitle}>No Complaints Yet</Text>
            <Text style={styles.emptyText}>Be the first to report an issue in your town!</Text>
        </View>
    );

    const renderHeader = () => (
        <View style={styles.feedHeader}>
            <View style={styles.feedStatsRow}>
                <View style={styles.feedStat}>
                    <Ionicons name="documents" size={18} color={COLORS.primary} />
                    <Text style={styles.feedStatNum}>{complaints.length}</Text>
                    <Text style={styles.feedStatLabel}>Issues</Text>
                </View>
                <View style={styles.feedStatDivider} />
                <View style={styles.feedStat}>
                    <Ionicons name="arrow-up-circle" size={18} color="#1B5E20" />
                    <Text style={styles.feedStatNum}>{totalUpvotes}</Text>
                    <Text style={styles.feedStatLabel}>Upvotes</Text>
                </View>
                <View style={styles.feedStatDivider} />
                <View style={styles.feedStat}>
                    <Ionicons name="checkmark-circle" size={18} color="#2E7D32" />
                    <Text style={styles.feedStatNum}>{complaints.filter(c => c.status === 'Completed').length}</Text>
                    <Text style={styles.feedStatLabel}>Resolved</Text>
                </View>
            </View>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity style={styles.backBtn} onPress={onBack}>
                    <Ionicons name="arrow-back" size={24} color={COLORS.white} />
                </TouchableOpacity>
                <View style={styles.headerCenter}>
                    <Text style={styles.headerTitle}>Public Feed</Text>
                    <Text style={styles.headerSub}>Community complaints</Text>
                </View>
                <View style={{ width: 40 }} />
            </View>

            {/* Sort tabs */}
            <View style={styles.sortBar}>
                {SORT_OPTIONS.map(opt => {
                    const active = sortBy === opt.key;
                    return (
                        <TouchableOpacity
                            key={opt.key}
                            style={[styles.sortTab, active && styles.sortTabActive]}
                            onPress={() => setSortBy(opt.key)}
                            activeOpacity={0.7}
                        >
                            <Ionicons name={opt.icon as any} size={16} color={active ? COLORS.white : COLORS.primary} />
                            <Text style={[styles.sortTabText, active && styles.sortTabTextActive]}>{opt.label}</Text>
                        </TouchableOpacity>
                    );
                })}
            </View>

            {loading ? (
                <View style={styles.loadingC}>
                    <ActivityIndicator size="large" color={COLORS.primary} />
                    <Text style={styles.loadingText}>Loading public feed...</Text>
                </View>
            ) : (
                <FlatList
                    data={complaints}
                    keyExtractor={item => item.id}
                    renderItem={renderCard}
                    ListHeaderComponent={renderHeader}
                    ListEmptyComponent={renderEmpty}
                    contentContainerStyle={[styles.listContent, complaints.length === 0 && styles.listEmpty]}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} colors={[COLORS.primary]} />
                    }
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
        justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14,
        borderBottomLeftRadius: 20, borderBottomRightRadius: 20,
    },
    backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
    headerCenter: { alignItems: 'center' },
    headerTitle: { fontSize: 18, fontWeight: '700', color: COLORS.white },
    headerSub: { fontSize: 11, color: 'rgba(255,255,255,0.7)', marginTop: 1 },

    // Sort bar
    sortBar: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
    sortTab: {
        flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5,
        paddingVertical: 10, borderRadius: 12, backgroundColor: COLORS.white,
        borderWidth: 1.5, borderColor: COLORS.borderLight, ...SHADOWS.small,
    },
    sortTabActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
    sortTabText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
    sortTabTextActive: { color: COLORS.white },

    // Feed header stats
    feedHeader: { paddingHorizontal: 16, marginBottom: 8 },
    feedStatsRow: {
        flexDirection: 'row', backgroundColor: COLORS.white, borderRadius: 14, padding: 16,
        alignItems: 'center', ...SHADOWS.small,
    },
    feedStat: { flex: 1, alignItems: 'center', gap: 4 },
    feedStatNum: { fontSize: 20, fontWeight: '800', color: COLORS.text },
    feedStatLabel: { fontSize: 11, color: COLORS.textSecondary, fontWeight: '600' },
    feedStatDivider: { width: 1, height: 36, backgroundColor: COLORS.borderLight },

    // Card
    card: {
        flexDirection: 'row', backgroundColor: COLORS.white, borderRadius: 14,
        marginHorizontal: 16, marginBottom: 10, ...SHADOWS.medium, overflow: 'hidden',
    },
    upvoteCol: {
        width: 58, alignItems: 'center', justifyContent: 'center', paddingVertical: 14,
        backgroundColor: '#FAFAFA', borderRightWidth: 1, borderRightColor: '#F0F0F0',
    },
    upvoteBtn: { padding: 4, borderRadius: 20 },
    upvoteBtnActive: { backgroundColor: '#E8F5E9' },
    upvoteCount: { fontSize: 15, fontWeight: '800', color: '#9E9E9E', marginTop: 2 },
    upvoteCountActive: { color: '#1B5E20' },
    cardContent: { flex: 1, padding: 14 },
    cardTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
    catBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
    catText: { fontSize: 11, fontWeight: '700' },
    statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
    statusDot: { width: 6, height: 6, borderRadius: 3 },
    statusText: { fontSize: 10, fontWeight: '700' },
    complaintText: { fontSize: 14, color: COLORS.text, lineHeight: 20, marginBottom: 10 },
    cardMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, borderTopWidth: 1, borderTopColor: '#F5F5F5', paddingTop: 8 },
    metaItem: { flexDirection: 'row', alignItems: 'center', gap: 3 },
    metaText: { fontSize: 11, color: COLORS.textLight },
    urgentTag: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#FFEBEE', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
    urgentText: { fontSize: 10, fontWeight: '700', color: '#C62828' },
    escTag: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#FBE9E7', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
    escText: { fontSize: 10, fontWeight: '700', color: '#B71C1C' },

    // States
    loadingC: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
    loadingText: { fontSize: 14, color: COLORS.textSecondary },
    listContent: { paddingBottom: 30, paddingTop: 4 },
    listEmpty: { flex: 1 },
    emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
    emptyTitle: { fontSize: 20, fontWeight: '700', color: COLORS.text, marginTop: 16, marginBottom: 8 },
    emptyText: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 20 },
});
