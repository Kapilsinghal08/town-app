import React, { useState, useEffect, useCallback } from 'react';
import {
    View, Text, TouchableOpacity, StyleSheet, ScrollView,
    ActivityIndicator, RefreshControl, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { COLORS, SHADOWS } from '../lib/theme';
import {
    getAnalyticsOverview, getComplaintTrends, getCategoryDistribution,
    getWardStats, getWardLeaderboard,
} from '../lib/analytics';
import type {
    AnalyticsOverview, TrendPoint, CategoryStat, WardStat, LeaderboardEntry,
} from '../lib/analytics';

const AB = '#1A237E';

interface Props { onBack: () => void; }

export default function AdminAnalyticsScreen({ onBack }: Props) {
    const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
    const [trends, setTrends] = useState<TrendPoint[]>([]);
    const [categories, setCategories] = useState<CategoryStat[]>([]);
    const [wards, setWards] = useState<WardStat[]>([]);
    const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [tab, setTab] = useState<'overview' | 'wards' | 'leaderboard'>('overview');

    const load = useCallback(async () => {
        try {
            const [o, t, c, w, l] = await Promise.all([
                getAnalyticsOverview(), getComplaintTrends(7),
                getCategoryDistribution(), getWardStats(), getWardLeaderboard(),
            ]);
            setOverview(o); setTrends(t); setCategories(c); setWards(w); setLeaderboard(l);
        } catch (e) { console.error(e); }
        finally { setLoading(false); setRefreshing(false); }
    }, []);

    useEffect(() => { load(); }, [load]);
    useEffect(() => { const i = setInterval(load, 15000); return () => clearInterval(i); }, [load]);

    const maxTrend = Math.max(...trends.map(t => t.count), 1);
    const maxCat = Math.max(...categories.map(c => c.count), 1);

    const medalEmoji = (r: number) => r === 1 ? '🥇' : r === 2 ? '🥈' : r === 3 ? '🥉' : `#${r}`;
    const medalColor = (r: number) => r === 1 ? '#FFD600' : r === 2 ? '#B0BEC5' : r === 3 ? '#A1887F' : '#E0E0E0';

    if (loading) return (
        <SafeAreaView style={s.container}>
            <View style={s.header}>
                <TouchableOpacity style={s.backBtn} onPress={onBack}><Ionicons name="arrow-back" size={24} color="#fff" /></TouchableOpacity>
                <Text style={s.headerTitle}>Analytics & Reports</Text>
                <View style={{ width: 40 }} />
            </View>
            <View style={s.loadC}><ActivityIndicator size="large" color={AB} /></View>
        </SafeAreaView>
    );

    return (
        <SafeAreaView style={s.container}>
            <View style={s.header}>
                <TouchableOpacity style={s.backBtn} onPress={onBack}><Ionicons name="arrow-back" size={24} color="#fff" /></TouchableOpacity>
                <Text style={s.headerTitle}>Analytics & Reports</Text>
                <View style={{ width: 40 }} />
            </View>

            {/* Tabs */}
            <View style={s.tabs}>
                {(['overview', 'wards', 'leaderboard'] as const).map(t => (
                    <TouchableOpacity key={t} style={[s.tab, tab === t && s.tabActive]} onPress={() => setTab(t)}>
                        <Ionicons name={t === 'overview' ? 'bar-chart' : t === 'wards' ? 'grid' : 'trophy'} size={16} color={tab === t ? '#fff' : AB} />
                        <Text style={[s.tabText, tab === t && s.tabTextActive]}>{t === 'overview' ? 'Overview' : t === 'wards' ? 'Wards' : 'Leaderboard'}</Text>
                    </TouchableOpacity>
                ))}
            </View>

            <ScrollView style={{ flex: 1 }} contentContainerStyle={s.scrollC}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} colors={[AB]} />}
                showsVerticalScrollIndicator={false}>

                {/* ===== OVERVIEW TAB ===== */}
                {tab === 'overview' && overview && (
                    <>
                        {/* KPI Cards */}
                        <View style={s.kpiGrid}>
                            <View style={[s.kpi, { borderTopColor: AB }]}><Text style={[s.kpiN, { color: AB }]}>{overview.total}</Text><Text style={s.kpiL}>Total</Text></View>
                            <View style={[s.kpi, { borderTopColor: '#FF8F00' }]}><Text style={[s.kpiN, { color: '#FF8F00' }]}>{overview.pending}</Text><Text style={s.kpiL}>Pending</Text></View>
                            <View style={[s.kpi, { borderTopColor: '#1565C0' }]}><Text style={[s.kpiN, { color: '#1565C0' }]}>{overview.inProgress}</Text><Text style={s.kpiL}>In Progress</Text></View>
                            <View style={[s.kpi, { borderTopColor: '#2E7D32' }]}><Text style={[s.kpiN, { color: '#2E7D32' }]}>{overview.completed}</Text><Text style={s.kpiL}>Completed</Text></View>
                        </View>

                        <View style={s.kpiGrid}>
                            <View style={[s.kpi, { borderTopColor: '#C62828' }]}><Text style={[s.kpiN, { color: '#C62828' }]}>{overview.escalated}</Text><Text style={s.kpiL}>Escalated</Text></View>
                            <View style={[s.kpi, { borderTopColor: '#7C4DFF' }]}>
                                <Text style={[s.kpiN, { color: '#7C4DFF' }]}>{overview.avgResolutionHours > 0 ? `${overview.avgResolutionHours}h` : '—'}</Text>
                                <Text style={s.kpiL}>Avg Resolve</Text>
                            </View>
                            <View style={[s.kpi, { borderTopColor: '#00897B' }]}><Text style={[s.kpiN, { color: '#00897B' }]}>{overview.resolutionRate}%</Text><Text style={s.kpiL}>Resolved</Text></View>
                            <View style={[s.kpi, { borderTopColor: '#1B5E20' }]}><Text style={[s.kpiN, { color: '#1B5E20' }]}>{overview.totalUpvotes}</Text><Text style={s.kpiL}>Upvotes</Text></View>
                        </View>

                        {/* Resolution Rate Bar */}
                        <View style={s.card}>
                            <Text style={s.cardTitle}>Resolution Rate</Text>
                            <View style={s.progressBg}>
                                <View style={[s.progressFill, { width: `${Math.min(overview.resolutionRate, 100)}%`, backgroundColor: '#2E7D32' }]} />
                            </View>
                            <Text style={s.progressLabel}>{overview.resolutionRate}% of complaints resolved</Text>
                        </View>

                        {/* Complaints Over Time */}
                        <View style={s.card}>
                            <Text style={s.cardTitle}>Complaints This Week</Text>
                            <View style={s.chart}>
                                {trends.map((t, i) => (
                                    <View key={i} style={s.barCol}>
                                        <Text style={s.barVal}>{t.count}</Text>
                                        <View style={[s.bar, { height: Math.max((t.count / maxTrend) * 100, 4), backgroundColor: t.count > 0 ? AB : '#E0E0E0' }]} />
                                        <Text style={s.barLabel}>{t.label.split(' ')[0]}</Text>
                                    </View>
                                ))}
                            </View>
                        </View>

                        {/* Category Distribution */}
                        <View style={s.card}>
                            <Text style={s.cardTitle}>Category Distribution</Text>
                            {categories.map((c, i) => (
                                <View key={i} style={s.catRow}>
                                    <View style={s.catInfo}>
                                        <View style={[s.catDot, { backgroundColor: c.color }]} />
                                        <Text style={s.catName}>{c.category}</Text>
                                        <Text style={s.catCount}>{c.count}</Text>
                                    </View>
                                    <View style={s.catBarBg}>
                                        <View style={[s.catBarFill, { width: `${(c.count / maxCat) * 100}%`, backgroundColor: c.color }]} />
                                    </View>
                                    <Text style={s.catPct}>{c.percentage}%</Text>
                                </View>
                            ))}
                            {categories.length === 0 && <Text style={s.noData}>No data yet</Text>}
                        </View>
                    </>
                )}

                {/* ===== WARDS TAB ===== */}
                {tab === 'wards' && (
                    <>
                        <View style={s.card}>
                            <Text style={s.cardTitle}>Ward Performance Table</Text>
                            <Text style={s.cardSub}>{wards.length} active wards</Text>
                        </View>

                        {/* Table Header */}
                        <View style={s.tableHeader}>
                            <Text style={[s.th, { flex: 0.6 }]}>Ward</Text>
                            <Text style={[s.th, { flex: 0.6 }]}>Total</Text>
                            <Text style={[s.th, { flex: 0.8 }]}>Done</Text>
                            <Text style={[s.th, { flex: 0.8 }]}>Pending</Text>
                            <Text style={[s.th, { flex: 1 }]}>Resolve%</Text>
                            <Text style={[s.th, { flex: 0.8 }]}>Votes</Text>
                        </View>

                        {wards.sort((a, b) => a.ward - b.ward).map((w, i) => (
                            <View key={w.ward} style={[s.tableRow, i % 2 === 0 && { backgroundColor: '#F8F9FD' }]}>
                                <Text style={[s.td, { flex: 0.6, fontWeight: '700' }]}>W{w.ward}</Text>
                                <Text style={[s.td, { flex: 0.6 }]}>{w.total}</Text>
                                <Text style={[s.td, { flex: 0.8, color: '#2E7D32', fontWeight: '600' }]}>{w.completed}</Text>
                                <Text style={[s.td, { flex: 0.8, color: w.pending > 0 ? '#FF8F00' : '#888' }]}>{w.pending}</Text>
                                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                    <View style={s.miniBarBg}><View style={[s.miniBarFill, { width: `${w.resolutionRate}%` }]} /></View>
                                    <Text style={s.tdSmall}>{w.resolutionRate}%</Text>
                                </View>
                                <Text style={[s.td, { flex: 0.8, color: '#1B5E20', fontWeight: '600' }]}>{w.upvotes}</Text>
                            </View>
                        ))}
                        {wards.length === 0 && <View style={s.emptyCard}><Text style={s.noData}>No ward data available</Text></View>}
                    </>
                )}

                {/* ===== LEADERBOARD TAB ===== */}
                {tab === 'leaderboard' && (
                    <>
                        <View style={s.card}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                <Ionicons name="trophy" size={24} color="#FFD600" />
                                <View>
                                    <Text style={s.cardTitle}>Ward Leaderboard</Text>
                                    <Text style={s.cardSub}>Ranked by resolution rate, speed & efficiency</Text>
                                </View>
                            </View>
                        </View>

                        {/* Top 3 Podium */}
                        {leaderboard.length >= 1 && (
                            <View style={s.podium}>
                                {leaderboard.length >= 2 && (
                                    <View style={[s.podiumItem, s.podium2]}>
                                        <Text style={s.podiumMedal}>🥈</Text>
                                        <View style={[s.podiumCircle, { backgroundColor: '#ECEFF1', borderColor: '#B0BEC5' }]}>
                                            <Text style={s.podiumWard}>W{leaderboard[1].ward}</Text>
                                        </View>
                                        <Text style={s.podiumScore}>{leaderboard[1].score}pts</Text>
                                        <Text style={s.podiumRate}>{leaderboard[1].resolutionRate}%</Text>
                                    </View>
                                )}
                                <View style={[s.podiumItem, s.podium1]}>
                                    <Text style={s.podiumMedal}>🥇</Text>
                                    <View style={[s.podiumCircle, { backgroundColor: '#FFF8E1', borderColor: '#FFD600' }]}>
                                        <Text style={[s.podiumWard, { color: '#F57F17' }]}>W{leaderboard[0].ward}</Text>
                                    </View>
                                    <Text style={[s.podiumScore, { color: '#F57F17' }]}>{leaderboard[0].score}pts</Text>
                                    <Text style={s.podiumRate}>{leaderboard[0].resolutionRate}%</Text>
                                </View>
                                {leaderboard.length >= 3 && (
                                    <View style={[s.podiumItem, s.podium3]}>
                                        <Text style={s.podiumMedal}>🥉</Text>
                                        <View style={[s.podiumCircle, { backgroundColor: '#EFEBE9', borderColor: '#A1887F' }]}>
                                            <Text style={s.podiumWard}>W{leaderboard[2].ward}</Text>
                                        </View>
                                        <Text style={s.podiumScore}>{leaderboard[2].score}pts</Text>
                                        <Text style={s.podiumRate}>{leaderboard[2].resolutionRate}%</Text>
                                    </View>
                                )}
                            </View>
                        )}

                        {/* Full Rankings */}
                        {leaderboard.map((e, i) => (
                            <View key={e.ward} style={[s.rankRow, e.rank <= 3 && s.rankRowTop]}>
                                <View style={[s.rankBadge, { backgroundColor: e.rank <= 3 ? medalColor(e.rank) : '#F5F5F5' }]}>
                                    <Text style={[s.rankNum, e.rank <= 3 && { color: '#fff' }]}>{medalEmoji(e.rank)}</Text>
                                </View>
                                <View style={s.rankInfo}>
                                    <Text style={s.rankWard}>Ward {e.ward}</Text>
                                    <View style={s.rankMeta}>
                                        <Text style={s.rankMetaT}>{e.completed}/{e.total} resolved</Text>
                                        <Text style={s.rankMetaT}>
                                            {e.avgResponseHours > 0 ? `${e.avgResponseHours}h avg` : 'N/A'}
                                        </Text>
                                    </View>
                                </View>
                                <View style={s.rankScoreBox}>
                                    <Text style={s.rankScoreNum}>{e.score}</Text>
                                    <Text style={s.rankScoreLabel}>pts</Text>
                                </View>
                                <View style={s.rankRateBox}>
                                    <View style={s.miniBarBg2}><View style={[s.miniBarFill2, { width: `${e.resolutionRate}%` }]} /></View>
                                    <Text style={s.rankRateT}>{e.resolutionRate}%</Text>
                                </View>
                            </View>
                        ))}
                        {leaderboard.length === 0 && <View style={s.emptyCard}><Text style={s.noData}>No data yet</Text></View>}
                    </>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F4F6FA' },
    header: { backgroundColor: AB, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 16 },
    backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
    loadC: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    tabs: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
    tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 10, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#D0D5E0', ...SHADOWS.small },
    tabActive: { backgroundColor: AB, borderColor: AB },
    tabText: { fontSize: 12, fontWeight: '700', color: AB },
    tabTextActive: { color: '#fff' },
    scrollC: { padding: 16, paddingBottom: 40 },

    // KPI
    kpiGrid: { flexDirection: 'row', gap: 8, marginBottom: 8 },
    kpi: { flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 12, alignItems: 'center', borderTopWidth: 3, ...SHADOWS.small },
    kpiN: { fontSize: 20, fontWeight: '800' },
    kpiL: { fontSize: 9, color: COLORS.textSecondary, fontWeight: '600', marginTop: 2, textTransform: 'uppercase' },

    // Card
    card: { backgroundColor: '#fff', borderRadius: 14, padding: 18, marginBottom: 12, ...SHADOWS.small },
    cardTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
    cardSub: { fontSize: 12, color: COLORS.textSecondary },

    // Progress bar
    progressBg: { height: 12, backgroundColor: '#E8F5E9', borderRadius: 6, marginTop: 12, marginBottom: 6, overflow: 'hidden' },
    progressFill: { height: 12, borderRadius: 6 },
    progressLabel: { fontSize: 12, color: COLORS.textSecondary },

    // Bar chart
    chart: { flexDirection: 'row', alignItems: 'flex-end', height: 130, marginTop: 12, gap: 2 },
    barCol: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
    bar: { width: '70%', borderRadius: 4, minWidth: 8 },
    barVal: { fontSize: 10, fontWeight: '700', color: AB, marginBottom: 4 },
    barLabel: { fontSize: 9, color: COLORS.textLight, marginTop: 4 },

    // Category
    catRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 8 },
    catInfo: { flexDirection: 'row', alignItems: 'center', width: 100, gap: 6 },
    catDot: { width: 10, height: 10, borderRadius: 5 },
    catName: { fontSize: 12, fontWeight: '600', color: COLORS.text, flex: 1 },
    catCount: { fontSize: 11, fontWeight: '700', color: COLORS.textSecondary },
    catBarBg: { flex: 1, height: 8, backgroundColor: '#F0F0F5', borderRadius: 4, overflow: 'hidden' },
    catBarFill: { height: 8, borderRadius: 4 },
    catPct: { width: 36, textAlign: 'right', fontSize: 11, fontWeight: '700', color: COLORS.textSecondary },
    noData: { fontSize: 13, color: COLORS.textLight, textAlign: 'center', paddingVertical: 20 },

    // Ward table
    tableHeader: { flexDirection: 'row', backgroundColor: AB, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12, marginBottom: 2 },
    th: { fontSize: 10, fontWeight: '700', color: '#fff', textAlign: 'center' },
    tableRow: { flexDirection: 'row', paddingVertical: 10, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: '#F0F0F5' },
    td: { fontSize: 12, color: COLORS.text, textAlign: 'center' },
    tdSmall: { fontSize: 10, color: COLORS.textSecondary },
    miniBarBg: { flex: 1, height: 6, backgroundColor: '#E8F5E9', borderRadius: 3, overflow: 'hidden' },
    miniBarFill: { height: 6, backgroundColor: '#2E7D32', borderRadius: 3 },
    emptyCard: { backgroundColor: '#fff', borderRadius: 14, padding: 30, alignItems: 'center', ...SHADOWS.small },

    // Leaderboard
    podium: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', marginBottom: 16, paddingTop: 10 },
    podiumItem: { alignItems: 'center', flex: 1 },
    podium1: { marginBottom: 0 },
    podium2: { marginBottom: 20 },
    podium3: { marginBottom: 20 },
    podiumMedal: { fontSize: 28, marginBottom: 6 },
    podiumCircle: { width: 60, height: 60, borderRadius: 30, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
    podiumWard: { fontSize: 16, fontWeight: '800', color: COLORS.text },
    podiumScore: { fontSize: 13, fontWeight: '800', color: COLORS.text, marginTop: 4 },
    podiumRate: { fontSize: 11, color: COLORS.textSecondary },

    rankRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 8, gap: 12, ...SHADOWS.small },
    rankRowTop: { borderLeftWidth: 3, borderLeftColor: '#FFD600' },
    rankBadge: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
    rankNum: { fontSize: 14, fontWeight: '800', color: COLORS.text },
    rankInfo: { flex: 1 },
    rankWard: { fontSize: 15, fontWeight: '700', color: COLORS.text },
    rankMeta: { flexDirection: 'row', gap: 10, marginTop: 2 },
    rankMetaT: { fontSize: 11, color: COLORS.textSecondary },
    rankScoreBox: { alignItems: 'center' },
    rankScoreNum: { fontSize: 18, fontWeight: '800', color: AB },
    rankScoreLabel: { fontSize: 9, color: COLORS.textSecondary },
    rankRateBox: { width: 60, alignItems: 'center' },
    miniBarBg2: { width: 50, height: 5, backgroundColor: '#E8F5E9', borderRadius: 3, overflow: 'hidden' },
    miniBarFill2: { height: 5, backgroundColor: '#2E7D32', borderRadius: 3 },
    rankRateT: { fontSize: 10, fontWeight: '700', color: '#2E7D32', marginTop: 2 },
});
