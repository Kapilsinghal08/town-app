import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
    ActivityIndicator,
    Alert,
    Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { COLORS, SHADOWS } from '../lib/theme';
import { getComplaintById, updateComplaintStatus, getUserPhone } from '../lib/storage';
import { getCategoryIcon, getCategoryColor, getCategoryBg, getPriorityColor, getPriorityBg } from '../lib/ai';
import type { Complaint, AdminUser } from '../lib/storage';

const ADMIN_BLUE = '#1A237E';

function getStatusColor(status: string) {
    switch (status) {
        case 'Pending': return '#FF8F00';
        case 'In Progress': return '#1565C0';
        case 'Completed': return '#2E7D32';
        default: return '#888';
    }
}

function getStatusBg(status: string) {
    switch (status) {
        case 'Pending': return '#FFF3E0';
        case 'In Progress': return '#E3F2FD';
        case 'Completed': return '#E8F5E9';
        default: return '#F5F5F5';
    }
}

function getStatusIcon(status: string): string {
    switch (status) {
        case 'Pending': return 'time-outline';
        case 'In Progress': return 'construct-outline';
        case 'Completed': return 'checkmark-circle-outline';
        default: return 'help-outline';
    }
}

function formatFullDate(dateStr: string) {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    }) + ' at ' + d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
}

interface Props {
    complaintId: string;
    admin: AdminUser;
    onBack: () => void;
}

export default function AdminComplaintDetailScreen({ complaintId, admin, onBack }: Props) {
    const [complaint, setComplaint] = useState<Complaint | null>(null);
    const [userPhone, setUserPhone] = useState<string>('');
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState<string | null>(null);

    const loadComplaint = useCallback(async () => {
        try {
            const data = await getComplaintById(complaintId);
            setComplaint(data);
            if (data) {
                const phone = await getUserPhone(data.user_id);
                setUserPhone(phone);
            }
        } catch (e) {
            console.error('Failed to load complaint', e);
        } finally {
            setLoading(false);
        }
    }, [complaintId]);

    useEffect(() => { loadComplaint(); }, [loadComplaint]);
    // Auto-refresh every 10s
    useEffect(() => { const i = setInterval(loadComplaint, 10000); return () => clearInterval(i); }, [loadComplaint]);

    const handleStatusUpdate = async (newStatus: 'Pending' | 'In Progress' | 'Completed') => {
        if (!complaint || complaint.status === newStatus) return;
        setUpdating(newStatus);
        try {
            const updated = await updateComplaintStatus(complaintId, newStatus);
            if (updated) {
                setComplaint(updated);
                Alert.alert('Status Updated', `Complaint status changed to "${newStatus}".`);
            }
        } catch (e) {
            Alert.alert('Error', 'Failed to update status.');
        } finally {
            setUpdating(null);
        }
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.header}>
                    <TouchableOpacity style={styles.backBtn} onPress={onBack}>
                        <Ionicons name="arrow-back" size={24} color={COLORS.white} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Complaint Details</Text>
                    <View style={{ width: 40 }} />
                </View>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={ADMIN_BLUE} />
                </View>
            </SafeAreaView>
        );
    }

    if (!complaint) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.header}>
                    <TouchableOpacity style={styles.backBtn} onPress={onBack}>
                        <Ionicons name="arrow-back" size={24} color={COLORS.white} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Complaint Details</Text>
                    <View style={{ width: 40 }} />
                </View>
                <View style={styles.loadingContainer}>
                    <MaterialIcons name="error-outline" size={48} color={COLORS.textLight} />
                    <Text style={styles.errorText}>Complaint not found</Text>
                </View>
            </SafeAreaView>
        );
    }

    const statusColor = getStatusColor(complaint.status);
    const statusBg = getStatusBg(complaint.status);
    const catColor = complaint.category ? getCategoryColor(complaint.category) : '#888';
    const catBg = complaint.category ? getCategoryBg(complaint.category) : '#F5F5F5';
    const catIcon = complaint.category ? getCategoryIcon(complaint.category) : 'help-outline';
    const priColor = complaint.priority ? getPriorityColor(complaint.priority) : '#888';
    const priBg = complaint.priority ? getPriorityBg(complaint.priority) : '#F5F5F5';
    const isUrgent = complaint.priority === 'Urgent';

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity style={styles.backBtn} onPress={onBack}>
                    <Ionicons name="arrow-back" size={24} color={COLORS.white} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Complaint Details</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {/* Urgent Banner */}
                {isUrgent && (
                    <View style={styles.urgentBanner}>
                        <Ionicons name="alert-circle" size={22} color="#C62828" />
                        <View style={{ flex: 1 }}>
                            <Text style={styles.urgentBannerTitle}>URGENT COMPLAINT</Text>
                            <Text style={styles.urgentBannerText}>This complaint has been flagged as urgent by AI analysis</Text>
                        </View>
                    </View>
                )}

                {/* Escalation Banner */}
                {complaint.escalated && (
                    <View style={styles.escalationBanner}>
                        <Ionicons name="arrow-up-circle" size={22} color="#B71C1C" />
                        <View style={{ flex: 1 }}>
                            <Text style={styles.escalationTitle}>ESCALATED TO CHAIRMAN</Text>
                            <Text style={styles.escalationText}>
                                This complaint was pending for over 48 hours and has been auto-escalated.
                                {complaint.escalated_at ? ` Escalated ${new Date(complaint.escalated_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}` : ''}
                            </Text>
                        </View>
                    </View>
                )}

                {/* Status Banner */}
                <View style={[styles.statusBanner, { backgroundColor: statusBg, borderColor: statusColor + '40' }]}>
                    <Ionicons name={getStatusIcon(complaint.status) as any} size={24} color={statusColor} />
                    <View style={styles.statusBannerContent}>
                        <Text style={[styles.statusBannerLabel, { color: statusColor }]}>Current Status</Text>
                        <Text style={[styles.statusBannerValue, { color: statusColor }]}>{complaint.status}</Text>
                    </View>
                </View>

                {/* AI Analysis Card */}
                <View style={styles.aiCard}>
                    <View style={styles.aiCardHeader}>
                        <MaterialIcons name="auto-awesome" size={18} color="#7C4DFF" />
                        <Text style={styles.aiCardTitle}>AI Analysis</Text>
                        {complaint.ai_confidence > 0 && (
                            <View style={styles.confidenceBadge}>
                                <Text style={styles.confidenceText}>{complaint.ai_confidence}% confidence</Text>
                            </View>
                        )}
                    </View>

                    <View style={styles.aiTagsRow}>
                        {/* Category */}
                        <View style={styles.aiTagBlock}>
                            <Text style={styles.aiTagLabel}>Category</Text>
                            <View style={[styles.aiTagBadge, { backgroundColor: catBg }]}>
                                <MaterialIcons name={catIcon as any} size={16} color={catColor} />
                                <Text style={[styles.aiTagValue, { color: catColor }]}>{complaint.category || 'N/A'}</Text>
                            </View>
                        </View>

                        {/* Priority */}
                        <View style={styles.aiTagBlock}>
                            <Text style={styles.aiTagLabel}>Priority</Text>
                            <View style={[styles.aiTagBadge, { backgroundColor: priBg }]}>
                                <Ionicons name={isUrgent ? 'alert-circle' : 'checkmark-circle'} size={16} color={priColor} />
                                <Text style={[styles.aiTagValue, { color: priColor }]}>{complaint.priority || 'N/A'}</Text>
                            </View>
                        </View>
                    </View>

                    {/* AI Keywords */}
                    {complaint.ai_keywords && complaint.ai_keywords.length > 0 && (
                        <View style={styles.keywordsSection}>
                            <Text style={styles.keywordsLabel}>Detected Keywords</Text>
                            <View style={styles.keywordsWrap}>
                                {complaint.ai_keywords.map((kw, i) => (
                                    <View key={i} style={styles.keywordChip}>
                                        <Text style={styles.keywordText}>{kw}</Text>
                                    </View>
                                ))}
                            </View>
                        </View>
                    )}
                </View>

                {/* Info Row */}
                <View style={styles.infoRow}>
                    <View style={styles.infoCard}>
                        <Ionicons name="document-text" size={20} color={ADMIN_BLUE} />
                        <Text style={styles.infoLabel}>Complaint ID</Text>
                        <Text style={styles.infoValue}>#{complaint.id.slice(-6).toUpperCase()}</Text>
                    </View>
                    <View style={styles.infoCard}>
                        <Ionicons name="location" size={20} color={COLORS.primary} />
                        <Text style={styles.infoLabel}>Ward Number</Text>
                        <Text style={styles.infoValue}>Ward {complaint.ward_number}</Text>
                    </View>
                </View>

                {/* Community Upvotes */}
                <View style={styles.detailCard}>
                    <View style={styles.detailHeader}>
                        <Ionicons name="arrow-up-circle" size={20} color="#1B5E20" />
                        <Text style={styles.detailTitle}>Community Support</Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: '#E8F5E9', alignItems: 'center', justifyContent: 'center' }}>
                            <Text style={{ fontSize: 22, fontWeight: '800', color: '#1B5E20' }}>{complaint.upvote_count || 0}</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 15, fontWeight: '700', color: COLORS.text }}>
                                {(complaint.upvote_count || 0) === 0 ? 'No upvotes yet' : `${complaint.upvote_count} citizen${(complaint.upvote_count || 0) > 1 ? 's' : ''} upvoted`}
                            </Text>
                            <Text style={{ fontSize: 12, color: COLORS.textSecondary, marginTop: 2 }}>
                                Community-driven priority indicator
                            </Text>
                        </View>
                    </View>
                </View>

                {/* User Info */}
                <View style={styles.detailCard}>
                    <View style={styles.detailHeader}>
                        <Ionicons name="person-circle-outline" size={20} color={ADMIN_BLUE} />
                        <Text style={styles.detailTitle}>Complainant</Text>
                    </View>
                    <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Phone</Text>
                        <Text style={styles.detailValue}>+91 {userPhone}</Text>
                    </View>
                    <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>User ID</Text>
                        <Text style={[styles.detailValue, styles.monoText]}>{complaint.user_id}</Text>
                    </View>
                </View>

                {/* Voice Recording */}
                {complaint.voice_url && (
                    <View style={styles.detailCard}>
                        <View style={styles.detailHeader}>
                            <Ionicons name="mic" size={20} color="#7C4DFF" />
                            <Text style={styles.detailTitle}>Voice Recording</Text>
                        </View>
                        <View style={styles.voicePlayback}>
                            <View style={styles.voiceIcon}>
                                <Ionicons name="musical-notes" size={24} color="#7C4DFF" />
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.voiceFileName}>{complaint.voice_url}</Text>
                                <Text style={styles.voiceNote}>Complaint was submitted via voice input</Text>
                            </View>
                        </View>
                    </View>
                )}

                {/* Complaint Text */}
                <View style={styles.detailCard}>
                    <View style={styles.detailHeader}>
                        <Ionicons name="chatbox-ellipses-outline" size={20} color={ADMIN_BLUE} />
                        <Text style={styles.detailTitle}>Complaint Description</Text>
                    </View>
                    <Text style={styles.complaintFullText}>{complaint.text}</Text>
                </View>

                {/* Timestamps */}
                <View style={styles.detailCard}>
                    <View style={styles.detailHeader}>
                        <Ionicons name="time-outline" size={20} color={ADMIN_BLUE} />
                        <Text style={styles.detailTitle}>Timeline</Text>
                    </View>
                    <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Created</Text>
                        <Text style={styles.detailValue}>{formatFullDate(complaint.created_at)}</Text>
                    </View>
                    <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
                        <Text style={styles.detailLabel}>Last Updated</Text>
                        <Text style={styles.detailValue}>{formatFullDate(complaint.updated_at)}</Text>
                    </View>
                </View>

                {/* Status Update Actions */}
                <View style={styles.actionsCard}>
                    <Text style={styles.actionsTitle}>Update Status</Text>
                    <Text style={styles.actionsSubtitle}>Change the complaint status below</Text>

                    <View style={styles.actionBtns}>
                        <TouchableOpacity
                            style={[styles.actionBtn, styles.inProgressBtn, complaint.status === 'In Progress' && styles.actionBtnDisabled]}
                            onPress={() => handleStatusUpdate('In Progress')}
                            disabled={updating !== null || complaint.status === 'In Progress'}
                            activeOpacity={0.8}
                        >
                            {updating === 'In Progress' ? <ActivityIndicator size="small" color={COLORS.white} /> : (
                                <><Ionicons name="construct" size={18} color={COLORS.white} /><Text style={styles.actionBtnText}>Mark In Progress</Text></>
                            )}
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.actionBtn, styles.completedBtn, complaint.status === 'Completed' && styles.actionBtnDisabled]}
                            onPress={() => handleStatusUpdate('Completed')}
                            disabled={updating !== null || complaint.status === 'Completed'}
                            activeOpacity={0.8}
                        >
                            {updating === 'Completed' ? <ActivityIndicator size="small" color={COLORS.white} /> : (
                                <><Ionicons name="checkmark-circle" size={18} color={COLORS.white} /><Text style={styles.actionBtnText}>Mark Completed</Text></>
                            )}
                        </TouchableOpacity>
                    </View>

                    {complaint.status !== 'Pending' && (
                        <TouchableOpacity
                            style={styles.resetBtn}
                            onPress={() => handleStatusUpdate('Pending')}
                            disabled={updating !== null}
                            activeOpacity={0.7}
                        >
                            {updating === 'Pending' ? <ActivityIndicator size="small" color="#FF8F00" /> : (
                                <><Ionicons name="refresh" size={16} color="#FF8F00" /><Text style={styles.resetBtnText}>Reset to Pending</Text></>
                            )}
                        </TouchableOpacity>
                    )}
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F4F6FA' },
    header: {
        backgroundColor: ADMIN_BLUE, flexDirection: 'row', alignItems: 'center',
        justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 16,
    },
    backBtn: {
        width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.15)',
        alignItems: 'center', justifyContent: 'center',
    },
    headerTitle: { fontSize: 18, fontWeight: '700', color: COLORS.white },
    loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
    errorText: { fontSize: 16, color: COLORS.textSecondary, marginTop: 8 },
    scrollView: { flex: 1 },
    scrollContent: { padding: 16, paddingBottom: 40 },

    // Urgent Banner
    urgentBanner: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
        backgroundColor: '#FFEBEE', borderRadius: 14, padding: 16,
        borderWidth: 1, borderColor: '#FFCDD2', marginBottom: 12,
    },
    urgentBannerTitle: { fontSize: 13, fontWeight: '800', color: '#C62828' },
    urgentBannerText: { fontSize: 12, color: '#D32F2F', marginTop: 2 },

    escalationBanner: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
        backgroundColor: '#FBE9E7', borderRadius: 14, padding: 16,
        borderWidth: 1.5, borderColor: '#FFAB91', marginBottom: 12,
    },
    escalationTitle: { fontSize: 13, fontWeight: '800', color: '#B71C1C' },
    escalationText: { fontSize: 12, color: '#BF360C', marginTop: 2, lineHeight: 17 },

    // Status Banner
    statusBanner: {
        flexDirection: 'row', alignItems: 'center', gap: 14,
        padding: 18, borderRadius: 14, borderWidth: 1, marginBottom: 12,
    },
    statusBannerContent: { flex: 1 },
    statusBannerLabel: { fontSize: 12, fontWeight: '600' },
    statusBannerValue: { fontSize: 20, fontWeight: '800', marginTop: 2 },

    // AI Card
    aiCard: {
        backgroundColor: COLORS.white, borderRadius: 14, padding: 18,
        marginBottom: 12, borderWidth: 1.5, borderColor: '#D1C4E9', ...SHADOWS.small,
    },
    aiCardHeader: {
        flexDirection: 'row', alignItems: 'center', gap: 8,
        marginBottom: 14, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#F0F0F5',
    },
    aiCardTitle: { fontSize: 15, fontWeight: '700', color: '#5E35B1', flex: 1 },
    confidenceBadge: {
        backgroundColor: '#EDE7F6', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6,
    },
    confidenceText: { fontSize: 11, fontWeight: '700', color: '#7C4DFF' },
    aiTagsRow: { flexDirection: 'row', gap: 12, marginBottom: 4 },
    aiTagBlock: { flex: 1 },
    aiTagLabel: { fontSize: 11, fontWeight: '600', color: COLORS.textLight, marginBottom: 6 },
    aiTagBadge: {
        flexDirection: 'row', alignItems: 'center', gap: 6,
        paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10,
    },
    aiTagValue: { fontSize: 14, fontWeight: '700' },
    keywordsSection: { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F0F0F5' },
    keywordsLabel: { fontSize: 11, fontWeight: '600', color: COLORS.textLight, marginBottom: 8 },
    keywordsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    keywordChip: { backgroundColor: '#F5F5FF', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
    keywordText: { fontSize: 11, color: '#5E35B1', fontWeight: '600' },

    // Info Row
    infoRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
    infoCard: {
        flex: 1, backgroundColor: COLORS.white, borderRadius: 12, padding: 16,
        alignItems: 'center', gap: 6, ...SHADOWS.small,
    },
    infoLabel: { fontSize: 11, color: COLORS.textLight, fontWeight: '600' },
    infoValue: {
        fontSize: 15, fontWeight: '700', color: COLORS.text,
        fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
    },

    // Detail Card
    detailCard: {
        backgroundColor: COLORS.white, borderRadius: 14, padding: 18, marginBottom: 12, ...SHADOWS.small,
    },
    detailHeader: {
        flexDirection: 'row', alignItems: 'center', gap: 8,
        marginBottom: 14, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#F0F0F5',
    },
    detailTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text },
    detailRow: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F8F8FB',
    },
    detailLabel: { fontSize: 13, color: COLORS.textSecondary, fontWeight: '500' },
    detailValue: { fontSize: 13, color: COLORS.text, fontWeight: '600', maxWidth: '60%', textAlign: 'right' },
    monoText: { fontFamily: Platform.OS === 'web' ? 'monospace' : undefined, fontSize: 11 },
    complaintFullText: { fontSize: 15, color: COLORS.text, lineHeight: 24 },

    // Voice Playback
    voicePlayback: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
        backgroundColor: '#F5F5FF', borderRadius: 10, padding: 14,
    },
    voiceIcon: {
        width: 48, height: 48, borderRadius: 24, backgroundColor: '#EDE7F6',
        alignItems: 'center', justifyContent: 'center',
    },
    voiceFileName: { fontSize: 12, fontWeight: '600', color: '#5E35B1' },
    voiceNote: { fontSize: 11, color: COLORS.textLight, marginTop: 2 },

    // Actions Card
    actionsCard: {
        backgroundColor: COLORS.white, borderRadius: 14, padding: 20, marginBottom: 12, ...SHADOWS.medium,
    },
    actionsTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
    actionsSubtitle: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 18 },
    actionBtns: { flexDirection: 'row', gap: 10 },
    actionBtn: {
        flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        gap: 8, paddingVertical: 14, borderRadius: 12,
    },
    inProgressBtn: { backgroundColor: '#1565C0' },
    completedBtn: { backgroundColor: '#2E7D32' },
    actionBtnDisabled: { opacity: 0.4 },
    actionBtnText: { color: COLORS.white, fontSize: 13, fontWeight: '700' },
    resetBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
        marginTop: 12, paddingVertical: 12, borderRadius: 10,
        borderWidth: 1.5, borderColor: '#FFE0B2', backgroundColor: '#FFF8E1',
    },
    resetBtnText: { fontSize: 13, fontWeight: '600', color: '#FF8F00' },
});
