import React, { useState, useEffect, useCallback } from 'react';
import {
    View, Text, TouchableOpacity, StyleSheet, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { COLORS, SHADOWS } from '../lib/theme';
import { getUnreadCount } from '../lib/notification';
import { getWardLeaderboard } from '../lib/analytics';
import type { LeaderboardEntry } from '../lib/analytics';
import type { User } from '../lib/storage';

interface Props {
    user: User;
    onNavigate: (screen: string) => void;
    onLogout: () => void;
}

export default function HomeScreen({ user, onNavigate, onLogout }: Props) {
    const [unreadCount, setUnreadCount] = useState(0);
    const [topWards, setTopWards] = useState<LeaderboardEntry[]>([]);

    const loadUnread = useCallback(async () => {
        setUnreadCount(await getUnreadCount(user.id));
        try { const lb = await getWardLeaderboard(); setTopWards(lb.slice(0, 3)); } catch { }
    }, [user.id]);

    useEffect(() => { loadUnread(); }, [loadUnread]);
    useEffect(() => { const i = setInterval(loadUnread, 10000); return () => clearInterval(i); }, [loadUnread]);

    const greeting = () => {
        const h = new Date().getHours();
        if (h < 12) return 'Good Morning';
        if (h < 17) return 'Good Afternoon';
        return 'Good Evening';
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <View style={styles.headerTop}>
                    <View style={styles.headerLeft}>
                        <View style={styles.avatarCircle}>
                            <Ionicons name="person" size={22} color={COLORS.white} />
                        </View>
                        <View>
                            <Text style={styles.greeting}>{greeting()}</Text>
                            <Text style={styles.phone}>+91 {user.phone_number}</Text>
                        </View>
                    </View>
                    <View style={styles.headerRight}>
                        <TouchableOpacity style={styles.bellBtn} onPress={() => onNavigate('Notifications')}>
                            <Ionicons name="notifications-outline" size={22} color={COLORS.white} />
                            {unreadCount > 0 && <View style={styles.bellBadge}><Text style={styles.bellBadgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text></View>}
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
                            <Ionicons name="log-out-outline" size={22} color={COLORS.white} />
                        </TouchableOpacity>
                    </View>
                </View>
            </View>

            <ScrollView style={styles.scrollView} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <View style={styles.welcomeCard}>
                    <MaterialIcons name="location-city" size={32} color={COLORS.primary} />
                    <Text style={styles.welcomeTitle}>Town Complaint System</Text>
                    <Text style={styles.welcomeText}>Report issues, track progress, and support community complaints.</Text>
                </View>

                {/* Top Wards */}
                {topWards.length > 0 && (
                    <View style={styles.topWardsCard}>
                        <View style={styles.topWardsHeader}>
                            <Ionicons name="trophy" size={18} color="#FFD600" />
                            <Text style={styles.topWardsTitle}>Top Performing Wards</Text>
                        </View>
                        <View style={styles.topWardsRow}>
                            {topWards.map((w, i) => (
                                <View key={w.ward} style={styles.topWardItem}>
                                    <Text style={styles.topWardMedal}>{i === 0 ? '🥇' : i === 1 ? '🥈' : '🥉'}</Text>
                                    <Text style={styles.topWardName}>Ward {w.ward}</Text>
                                    <Text style={styles.topWardRate}>{w.resolutionRate}% resolved</Text>
                                </View>
                            ))}
                        </View>
                    </View>
                )}

                <Text style={styles.sectionTitle}>Quick Actions</Text>

                <TouchableOpacity style={[styles.actionCard, { borderLeftColor: COLORS.primary }]} onPress={() => onNavigate('ReportIssue')} activeOpacity={0.85}>
                    <View style={[styles.actionIconBg, { backgroundColor: '#E8F5E9' }]}>
                        <MaterialIcons name="report-problem" size={28} color={COLORS.primary} />
                    </View>
                    <View style={styles.actionContent}>
                        <Text style={styles.actionTitle}>Report Issue</Text>
                        <Text style={styles.actionDesc}>Submit a new complaint via text or voice</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={22} color={COLORS.primary} />
                </TouchableOpacity>

                <TouchableOpacity style={[styles.actionCard, { borderLeftColor: '#1565C0' }]} onPress={() => onNavigate('PublicFeed')} activeOpacity={0.85}>
                    <View style={[styles.actionIconBg, { backgroundColor: '#E3F2FD' }]}>
                        <Ionicons name="globe-outline" size={28} color="#1565C0" />
                    </View>
                    <View style={styles.actionContent}>
                        <Text style={styles.actionTitle}>Public Feed</Text>
                        <Text style={styles.actionDesc}>Browse & upvote community complaints</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={22} color="#1565C0" />
                </TouchableOpacity>

                <TouchableOpacity style={[styles.actionCard, { borderLeftColor: COLORS.accent }]} onPress={() => onNavigate('MyComplaints')} activeOpacity={0.85}>
                    <View style={[styles.actionIconBg, { backgroundColor: '#FFF3E0' }]}>
                        <Ionicons name="list" size={28} color={COLORS.accent} />
                    </View>
                    <View style={styles.actionContent}>
                        <Text style={styles.actionTitle}>My Complaints</Text>
                        <Text style={styles.actionDesc}>Track your submitted complaints</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={22} color={COLORS.accent} />
                </TouchableOpacity>

                <TouchableOpacity style={[styles.actionCard, { borderLeftColor: '#7C4DFF' }]} onPress={() => onNavigate('AskAI')} activeOpacity={0.85}>
                    <View style={[styles.actionIconBg, { backgroundColor: '#EDE7F6' }]}>
                        <MaterialIcons name="smart-toy" size={28} color="#7C4DFF" />
                    </View>
                    <View style={styles.actionContent}>
                        <Text style={styles.actionTitle}>Ask AI</Text>
                        <Text style={styles.actionDesc}>Ask about town rules, timings & fees</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={22} color="#7C4DFF" />
                </TouchableOpacity>

                <TouchableOpacity style={[styles.actionCard, { borderLeftColor: '#00695C' }]} onPress={() => onNavigate('Services')} activeOpacity={0.85}>
                    <View style={[styles.actionIconBg, { backgroundColor: '#E0F2F1' }]}>
                        <MaterialIcons name="handyman" size={28} color="#00695C" />
                    </View>
                    <View style={styles.actionContent}>
                        <Text style={styles.actionTitle}>Local Services</Text>
                        <Text style={styles.actionDesc}>Find plumbers, electricians & more</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={22} color="#00695C" />
                </TouchableOpacity>

                <TouchableOpacity style={[styles.actionCard, { borderLeftColor: '#FF8F00' }]} onPress={() => onNavigate('Notifications')} activeOpacity={0.85}>
                    <View style={[styles.actionIconBg, { backgroundColor: '#FFF3E0' }]}>
                        <Ionicons name="notifications" size={28} color="#FF8F00" />
                    </View>
                    <View style={styles.actionContent}>
                        <Text style={styles.actionTitle}>Notifications</Text>
                        <Text style={styles.actionDesc}>Status updates and escalation alerts</Text>
                    </View>
                    <View style={styles.actionRight}>
                        {unreadCount > 0 && <View style={styles.actionBadge}><Text style={styles.actionBadgeText}>{unreadCount}</Text></View>}
                        <Ionicons name="chevron-forward" size={22} color="#FF8F00" />
                    </View>
                </TouchableOpacity>
            </ScrollView>

            <View style={styles.footer}>
                <View style={styles.liveDot} />
                <Text style={styles.footerText}>Real-time updates active</Text>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    header: { backgroundColor: COLORS.primary, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
    headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    avatarCircle: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
    greeting: { fontSize: 14, color: 'rgba(255,255,255,0.75)' },
    phone: { fontSize: 16, fontWeight: '700', color: COLORS.white },
    bellBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
    bellBadge: { position: 'absolute', top: 4, right: 4, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: '#C62828', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
    bellBadgeText: { fontSize: 10, fontWeight: '800', color: '#fff' },
    logoutBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
    scrollView: { flex: 1 },
    content: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10 },
    welcomeCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 22, alignItems: 'center', marginBottom: 22, ...SHADOWS.medium },
    welcomeTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginTop: 10, marginBottom: 6 },
    welcomeText: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 19 },
    topWardsCard: { backgroundColor: COLORS.white, borderRadius: 14, padding: 16, marginBottom: 18, ...SHADOWS.medium },
    topWardsHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
    topWardsTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text },
    topWardsRow: { flexDirection: 'row', gap: 8 },
    topWardItem: { flex: 1, alignItems: 'center', backgroundColor: '#FAFAFA', borderRadius: 10, padding: 10 },
    topWardMedal: { fontSize: 20, marginBottom: 4 },
    topWardName: { fontSize: 13, fontWeight: '700', color: COLORS.text },
    topWardRate: { fontSize: 10, color: COLORS.textSecondary, marginTop: 2 },
    sectionTitle: { fontSize: 15, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 12 },
    actionCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, borderRadius: 14, padding: 16, marginBottom: 10, borderLeftWidth: 4, ...SHADOWS.medium },
    actionIconBg: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    actionContent: { flex: 1, marginLeft: 14, marginRight: 8 },
    actionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginBottom: 2 },
    actionDesc: { fontSize: 12, color: COLORS.textSecondary, lineHeight: 16 },
    actionRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    actionBadge: { minWidth: 20, height: 20, borderRadius: 10, backgroundColor: '#C62828', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
    actionBadgeText: { fontSize: 10, fontWeight: '800', color: '#fff' },
    footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingBottom: 14, paddingTop: 6 },
    liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#4CAF50' },
    footerText: { fontSize: 12, color: COLORS.textLight },
});
