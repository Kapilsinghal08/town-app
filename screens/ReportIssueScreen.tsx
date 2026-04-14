import React, { useState, useRef, useEffect } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
    KeyboardAvoidingView,
    Platform,
    ActivityIndicator,
    Alert,
    Modal,
    FlatList,
    Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { COLORS, SHADOWS } from '../lib/theme';
import { createComplaint, uploadAudio, uploadImage } from '../lib/storage';
import {
    analyzeComplaint,
    simulateSpeechToText,
    getCategoryIcon,
    getCategoryColor,
    getCategoryBg,
    getPriorityColor,
    getPriorityBg,
} from '../lib/ai';
import type { User } from '../lib/storage';
import type { AIAnalysisResult } from '../lib/ai';

const WARD_NUMBERS = Array.from({ length: 20 }, (_, i) => i + 1);

interface Props {
    user: User;
    onBack: () => void;
    onSuccess: () => void;
}

type InputMode = 'choose' | 'text' | 'voice';
type VoiceState = 'idle' | 'recording' | 'recorded' | 'transcribing';

export default function ReportIssueScreen({ user, onBack, onSuccess }: Props) {
    const [inputMode, setInputMode] = useState<InputMode>('choose');
    const [complaintText, setComplaintText] = useState('');
    const [wardNumber, setWardNumber] = useState<number | null>(null);
    const [showWardPicker, setShowWardPicker] = useState(false);
    const [loading, setLoading] = useState(false);
    const [aiResult, setAiResult] = useState<AIAnalysisResult | null>(null);
    const [showAiPreview, setShowAiPreview] = useState(false);

    // Voice states
    const [voiceState, setVoiceState] = useState<VoiceState>('idle');
    const [recordingDuration, setRecordingDuration] = useState(0);
    const [voiceUri, setVoiceUri] = useState<string | null>(null);
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const pulseAnim = useRef(new Animated.Value(1)).current;
    const recordStartTime = useRef<number>(0);

    // Pulse animation for recording
    useEffect(() => {
        if (voiceState === 'recording') {
            const pulse = Animated.loop(
                Animated.sequence([
                    Animated.timing(pulseAnim, { toValue: 1.3, duration: 600, useNativeDriver: true }),
                    Animated.timing(pulseAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
                ])
            );
            pulse.start();
            return () => pulse.stop();
        } else {
            pulseAnim.setValue(1);
        }
    }, [voiceState, pulseAnim]);

    const startRecording = async () => {
        setVoiceState('recording');
        setRecordingDuration(0);
        recordStartTime.current = Date.now();

        timerRef.current = setInterval(() => {
            setRecordingDuration(Math.floor((Date.now() - recordStartTime.current) / 1000));
        }, 100);
    };

    const stopRecording = async () => {
        if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
        }

        const duration = Date.now() - recordStartTime.current;

        if (duration < 1000) {
            Alert.alert('Too Short', 'Please record for at least 1 second.');
            setVoiceState('idle');
            return;
        }

        setVoiceState('transcribing');
        setVoiceUri(`voice_recording_${Date.now()}.m4a`);

        // Simulate transcription delay
        setTimeout(() => {
            const transcribedText = simulateSpeechToText(duration);
            setComplaintText(transcribedText);
            setVoiceState('recorded');

            // Auto-run AI analysis
            const result = analyzeComplaint(transcribedText);
            setAiResult(result);
            setShowAiPreview(true);
        }, 1500);
    };

    const resetVoice = () => {
        setVoiceState('idle');
        setVoiceUri(null);
        setRecordingDuration(0);
        setComplaintText('');
        setAiResult(null);
        setShowAiPreview(false);
    };

    const formatDuration = (seconds: number): string => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const runAiAnalysis = () => {
        if (!complaintText.trim()) {
            Alert.alert('No Text', 'Please enter or record a complaint first.');
            return;
        }
        const result = analyzeComplaint(complaintText);
        setAiResult(result);
        setShowAiPreview(true);
    };

    const handleSubmit = async () => {
        if (!complaintText.trim()) {
            Alert.alert('Missing Info', 'Please describe the issue.');
            return;
        }
        if (!wardNumber) {
            Alert.alert('Missing Info', 'Please select a ward number.');
            return;
        }

        // Run AI analysis if not already done
        let analysis = aiResult;
        if (!analysis) {
            analysis = analyzeComplaint(complaintText);
            setAiResult(analysis);
        }

        setLoading(true);
        try {
            const uploadedImageUrl = await uploadImage('');
            const uploadedAudioUrl = voiceUri ? await uploadAudio(voiceUri) : null;
            await createComplaint({
                user_id: user.id,
                text: analysis.cleanText,
                ward_number: wardNumber,
                category: analysis.category,
                priority: analysis.priority,
                image_uri: uploadedImageUrl,
                voice_url: uploadedAudioUrl,
                ai_confidence: analysis.confidence,
                ai_keywords: analysis.keywords,
            });

            const priorityMsg = analysis.priority === 'Urgent'
                ? '\n\n🔴 This has been marked as URGENT and will be prioritized.'
                : '';

            Alert.alert(
                'Complaint Submitted! ✅',
                `Your complaint has been registered.\n\n📂 Category: ${analysis.category}\n⚡ Priority: ${analysis.priority}${priorityMsg}`,
                [{ text: 'OK', onPress: onSuccess }]
            );
        } catch (e) {
            Alert.alert('Error', 'Failed to submit complaint. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity style={styles.backBtn} onPress={onBack}>
                    <Ionicons name="arrow-back" size={24} color={COLORS.white} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Report Issue</Text>
                <View style={{ width: 40 }} />
            </View>

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <ScrollView
                    style={styles.scrollView}
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* AI Badge */}
                    <View style={styles.aiBanner}>
                        <MaterialIcons name="auto-awesome" size={18} color="#7C4DFF" />
                        <Text style={styles.aiBannerText}>
                            AI-powered auto categorization & priority detection
                        </Text>
                    </View>

                    {/* Input Mode Selector */}
                    {inputMode === 'choose' && (
                        <View style={styles.modeSelector}>
                            <Text style={styles.modeSelectorTitle}>How would you like to report?</Text>
                            <View style={styles.modeCards}>
                                <TouchableOpacity
                                    style={styles.modeCard}
                                    onPress={() => setInputMode('voice')}
                                    activeOpacity={0.8}
                                >
                                    <View style={[styles.modeIconBg, { backgroundColor: '#EDE7F6' }]}>
                                        <Ionicons name="mic" size={32} color="#7C4DFF" />
                                    </View>
                                    <Text style={styles.modeCardTitle}>Voice</Text>
                                    <Text style={styles.modeCardDesc}>Speak your complaint</Text>
                                    <View style={styles.modeAiBadge}>
                                        <MaterialIcons name="auto-awesome" size={12} color="#7C4DFF" />
                                        <Text style={styles.modeAiText}>AI Transcription</Text>
                                    </View>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={styles.modeCard}
                                    onPress={() => setInputMode('text')}
                                    activeOpacity={0.8}
                                >
                                    <View style={[styles.modeIconBg, { backgroundColor: '#E8F5E9' }]}>
                                        <Ionicons name="create" size={32} color={COLORS.primary} />
                                    </View>
                                    <Text style={styles.modeCardTitle}>Type</Text>
                                    <Text style={styles.modeCardDesc}>Write your complaint</Text>
                                    <View style={[styles.modeAiBadge, { backgroundColor: '#E8F5E9' }]}>
                                        <MaterialIcons name="auto-awesome" size={12} color={COLORS.primary} />
                                        <Text style={[styles.modeAiText, { color: COLORS.primary }]}>AI Analysis</Text>
                                    </View>
                                </TouchableOpacity>
                            </View>
                        </View>
                    )}

                    {/* Voice Recording Section */}
                    {inputMode === 'voice' && (
                        <View style={styles.voiceSection}>
                            <View style={styles.voiceSectionHeader}>
                                <View style={styles.voiceSectionTitleRow}>
                                    <Ionicons name="mic" size={20} color="#7C4DFF" />
                                    <Text style={styles.voiceSectionTitle}>Voice Recording</Text>
                                </View>
                                <TouchableOpacity onPress={() => { resetVoice(); setInputMode('choose'); }}>
                                    <Text style={styles.switchModeText}>Switch to Text</Text>
                                </TouchableOpacity>
                            </View>

                            {/* Recording UI */}
                            <View style={styles.recorderCard}>
                                {voiceState === 'idle' && (
                                    <View style={styles.recorderIdle}>
                                        <TouchableOpacity
                                            style={styles.recordBtn}
                                            onPress={startRecording}
                                            activeOpacity={0.8}
                                        >
                                            <Ionicons name="mic" size={36} color={COLORS.white} />
                                        </TouchableOpacity>
                                        <Text style={styles.recorderHint}>Tap to start recording</Text>
                                        <Text style={styles.recorderSubhint}>Describe the issue in your own words</Text>
                                    </View>
                                )}

                                {voiceState === 'recording' && (
                                    <View style={styles.recorderActive}>
                                        <Animated.View style={[styles.recordingPulse, { transform: [{ scale: pulseAnim }] }]}>
                                            <TouchableOpacity
                                                style={styles.stopBtn}
                                                onPress={stopRecording}
                                                activeOpacity={0.8}
                                            >
                                                <Ionicons name="stop" size={32} color={COLORS.white} />
                                            </TouchableOpacity>
                                        </Animated.View>
                                        <View style={styles.recordingInfo}>
                                            <View style={styles.recordingDot} />
                                            <Text style={styles.recordingText}>Recording...</Text>
                                        </View>
                                        <Text style={styles.durationText}>{formatDuration(recordingDuration)}</Text>
                                        <Text style={styles.recorderSubhint}>Tap the button to stop</Text>
                                    </View>
                                )}

                                {voiceState === 'transcribing' && (
                                    <View style={styles.transcribingState}>
                                        <ActivityIndicator size="large" color="#7C4DFF" />
                                        <Text style={styles.transcribingText}>AI is processing your voice...</Text>
                                        <Text style={styles.recorderSubhint}>Converting speech to text</Text>
                                    </View>
                                )}

                                {voiceState === 'recorded' && (
                                    <View style={styles.recordedState}>
                                        <View style={styles.recordedHeader}>
                                            <Ionicons name="checkmark-circle" size={24} color={COLORS.success} />
                                            <Text style={styles.recordedTitle}>Voice Captured</Text>
                                        </View>
                                        <View style={styles.playbackRow}>
                                            <View style={styles.playbackInfo}>
                                                <Ionicons name="musical-notes" size={16} color="#7C4DFF" />
                                                <Text style={styles.playbackText}>
                                                    {formatDuration(recordingDuration)} recorded
                                                </Text>
                                            </View>
                                            <TouchableOpacity style={styles.reRecordBtn} onPress={resetVoice}>
                                                <Ionicons name="refresh" size={16} color={COLORS.error} />
                                                <Text style={styles.reRecordText}>Re-record</Text>
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                )}
                            </View>
                        </View>
                    )}

                    {/* Text Input Section */}
                    {(inputMode === 'text' || (inputMode === 'voice' && voiceState === 'recorded')) && (
                        <View>
                            {inputMode === 'text' && (
                                <View style={styles.textSectionHeader}>
                                    <View style={styles.voiceSectionTitleRow}>
                                        <Ionicons name="create" size={20} color={COLORS.primary} />
                                        <Text style={styles.voiceSectionTitle}>Describe the Issue</Text>
                                    </View>
                                    <TouchableOpacity onPress={() => { setComplaintText(''); setAiResult(null); setShowAiPreview(false); setInputMode('choose'); }}>
                                        <Text style={styles.switchModeText}>Switch to Voice</Text>
                                    </TouchableOpacity>
                                </View>
                            )}

                            {inputMode === 'voice' && voiceState === 'recorded' && (
                                <Text style={styles.label}>Transcribed Text (editable)</Text>
                            )}

                            <View style={styles.textAreaContainer}>
                                <TextInput
                                    style={styles.textArea}
                                    placeholder="Explain the problem in detail..."
                                    placeholderTextColor={COLORS.textLight}
                                    multiline
                                    numberOfLines={5}
                                    textAlignVertical="top"
                                    value={complaintText}
                                    onChangeText={(t) => {
                                        setComplaintText(t);
                                        if (aiResult) { setAiResult(null); setShowAiPreview(false); }
                                    }}
                                    maxLength={500}
                                />
                                <View style={styles.textAreaFooter}>
                                    <Text style={styles.charCount}>{complaintText.length}/500</Text>
                                    {complaintText.trim().length > 10 && !aiResult && (
                                        <TouchableOpacity style={styles.analyzeBtn} onPress={runAiAnalysis}>
                                            <MaterialIcons name="auto-awesome" size={14} color="#7C4DFF" />
                                            <Text style={styles.analyzeBtnText}>Analyze</Text>
                                        </TouchableOpacity>
                                    )}
                                </View>
                            </View>
                        </View>
                    )}

                    {/* AI Analysis Preview */}
                    {showAiPreview && aiResult && (
                        <View style={styles.aiPreviewCard}>
                            <View style={styles.aiPreviewHeader}>
                                <MaterialIcons name="auto-awesome" size={18} color="#7C4DFF" />
                                <Text style={styles.aiPreviewTitle}>AI Analysis</Text>
                                <View style={styles.confidenceBadge}>
                                    <Text style={styles.confidenceText}>{aiResult.confidence}% match</Text>
                                </View>
                            </View>

                            <View style={styles.aiResultRow}>
                                <View style={styles.aiResultItem}>
                                    <Text style={styles.aiResultLabel}>Category</Text>
                                    <View style={[styles.aiResultBadge, { backgroundColor: getCategoryBg(aiResult.category) }]}>
                                        <MaterialIcons name={getCategoryIcon(aiResult.category) as any} size={16} color={getCategoryColor(aiResult.category)} />
                                        <Text style={[styles.aiResultValue, { color: getCategoryColor(aiResult.category) }]}>
                                            {aiResult.category}
                                        </Text>
                                    </View>
                                </View>
                                <View style={styles.aiResultItem}>
                                    <Text style={styles.aiResultLabel}>Priority</Text>
                                    <View style={[styles.aiResultBadge, { backgroundColor: getPriorityBg(aiResult.priority) }]}>
                                        <Ionicons
                                            name={aiResult.priority === 'Urgent' ? 'alert-circle' : 'checkmark-circle'}
                                            size={16}
                                            color={getPriorityColor(aiResult.priority)}
                                        />
                                        <Text style={[styles.aiResultValue, { color: getPriorityColor(aiResult.priority) }]}>
                                            {aiResult.priority}
                                        </Text>
                                    </View>
                                </View>
                            </View>

                            {aiResult.keywords.length > 0 && (
                                <View style={styles.keywordsRow}>
                                    <Text style={styles.keywordsLabel}>Keywords:</Text>
                                    <View style={styles.keywordsWrap}>
                                        {aiResult.keywords.slice(0, 5).map((kw, i) => (
                                            <View key={i} style={styles.keywordChip}>
                                                <Text style={styles.keywordText}>{kw}</Text>
                                            </View>
                                        ))}
                                    </View>
                                </View>
                            )}
                        </View>
                    )}

                    {/* Ward Number */}
                    {inputMode !== 'choose' && (
                        <>
                            <Text style={styles.label}>Ward Number *</Text>
                            <TouchableOpacity
                                style={styles.wardPicker}
                                onPress={() => setShowWardPicker(true)}
                                activeOpacity={0.7}
                            >
                                <Ionicons name="location-outline" size={20} color={COLORS.primary} />
                                <Text style={[styles.wardText, !wardNumber && styles.wardPlaceholder]}>
                                    {wardNumber ? `Ward ${wardNumber}` : 'Select ward number'}
                                </Text>
                                <Ionicons name="chevron-down" size={20} color={COLORS.textSecondary} />
                            </TouchableOpacity>

                            {/* Image Upload */}
                            <Text style={styles.label}>Attach Photo (Optional)</Text>
                            <TouchableOpacity
                                style={styles.imageUpload}
                                onPress={() => Alert.alert('Coming Soon', 'Image upload will be available in the next update.')}
                                activeOpacity={0.7}
                            >
                                <Ionicons name="camera-outline" size={24} color={COLORS.primary} />
                                <Text style={styles.uploadText}>Tap to add a photo</Text>
                            </TouchableOpacity>

                            {/* Submit Button */}
                            <TouchableOpacity
                                style={[
                                    styles.submitBtn,
                                    (!complaintText.trim() || !wardNumber) && styles.submitBtnDisabled,
                                ]}
                                onPress={handleSubmit}
                                disabled={loading || !complaintText.trim() || !wardNumber}
                                activeOpacity={0.85}
                            >
                                {loading ? (
                                    <ActivityIndicator color={COLORS.white} />
                                ) : (
                                    <>
                                        <Ionicons name="send" size={20} color={COLORS.white} />
                                        <Text style={styles.submitText}>Submit Complaint</Text>
                                    </>
                                )}
                            </TouchableOpacity>
                        </>
                    )}
                </ScrollView>
            </KeyboardAvoidingView>

            {/* Ward Picker Modal */}
            <Modal
                visible={showWardPicker}
                transparent
                animationType="slide"
                onRequestClose={() => setShowWardPicker(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Select Ward</Text>
                            <TouchableOpacity onPress={() => setShowWardPicker(false)}>
                                <Ionicons name="close" size={24} color={COLORS.text} />
                            </TouchableOpacity>
                        </View>
                        <FlatList
                            data={WARD_NUMBERS}
                            keyExtractor={(item) => item.toString()}
                            numColumns={4}
                            contentContainerStyle={styles.wardGrid}
                            renderItem={({ item }) => (
                                <TouchableOpacity
                                    style={[styles.wardItem, wardNumber === item && styles.wardItemActive]}
                                    onPress={() => { setWardNumber(item); setShowWardPicker(false); }}
                                >
                                    <Text style={[styles.wardItemText, wardNumber === item && styles.wardItemTextActive]}>
                                        {item}
                                    </Text>
                                </TouchableOpacity>
                            )}
                        />
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    header: {
        backgroundColor: COLORS.primary,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 16,
        borderBottomLeftRadius: 20,
        borderBottomRightRadius: 20,
    },
    backBtn: {
        width: 40, height: 40, borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.15)',
        alignItems: 'center', justifyContent: 'center',
    },
    headerTitle: { fontSize: 18, fontWeight: '700', color: COLORS.white },
    scrollView: { flex: 1 },
    scrollContent: { padding: 20, paddingBottom: 40 },

    // AI Banner
    aiBanner: {
        flexDirection: 'row', alignItems: 'center', gap: 8,
        backgroundColor: '#EDE7F6', borderRadius: 10, padding: 12, marginBottom: 18,
        borderWidth: 1, borderColor: '#D1C4E9',
    },
    aiBannerText: { fontSize: 12, fontWeight: '600', color: '#5E35B1', flex: 1 },

    // Mode Selector
    modeSelector: { marginBottom: 10 },
    modeSelectorTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 16, textAlign: 'center' },
    modeCards: { flexDirection: 'row', gap: 12 },
    modeCard: {
        flex: 1, backgroundColor: COLORS.white, borderRadius: 16, padding: 22,
        alignItems: 'center', ...SHADOWS.medium,
    },
    modeIconBg: {
        width: 64, height: 64, borderRadius: 32,
        alignItems: 'center', justifyContent: 'center', marginBottom: 12,
    },
    modeCardTitle: { fontSize: 17, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
    modeCardDesc: { fontSize: 12, color: COLORS.textSecondary, textAlign: 'center', marginBottom: 10 },
    modeAiBadge: {
        flexDirection: 'row', alignItems: 'center', gap: 4,
        backgroundColor: '#EDE7F6', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6,
    },
    modeAiText: { fontSize: 10, fontWeight: '700', color: '#7C4DFF' },

    // Voice Section
    voiceSection: { marginBottom: 16 },
    voiceSectionHeader: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12,
    },
    voiceSectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    voiceSectionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text },
    switchModeText: { fontSize: 13, fontWeight: '600', color: '#7C4DFF' },

    recorderCard: {
        backgroundColor: COLORS.white, borderRadius: 16, padding: 28,
        alignItems: 'center', ...SHADOWS.medium,
    },
    recorderIdle: { alignItems: 'center' },
    recordBtn: {
        width: 80, height: 80, borderRadius: 40, backgroundColor: '#7C4DFF',
        alignItems: 'center', justifyContent: 'center', marginBottom: 16,
        ...SHADOWS.medium,
    },
    recorderHint: { fontSize: 15, fontWeight: '600', color: COLORS.text },
    recorderSubhint: { fontSize: 12, color: COLORS.textLight, marginTop: 4 },

    recorderActive: { alignItems: 'center' },
    recordingPulse: {
        width: 96, height: 96, borderRadius: 48,
        backgroundColor: 'rgba(198, 40, 40, 0.1)', alignItems: 'center', justifyContent: 'center',
        marginBottom: 16,
    },
    stopBtn: {
        width: 72, height: 72, borderRadius: 36, backgroundColor: '#C62828',
        alignItems: 'center', justifyContent: 'center',
    },
    recordingInfo: {
        flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4,
    },
    recordingDot: {
        width: 8, height: 8, borderRadius: 4, backgroundColor: '#C62828',
    },
    recordingText: { fontSize: 15, fontWeight: '700', color: '#C62828' },
    durationText: { fontSize: 28, fontWeight: '800', color: COLORS.text, marginBottom: 4 },

    transcribingState: { alignItems: 'center', paddingVertical: 20 },
    transcribingText: { fontSize: 15, fontWeight: '600', color: '#7C4DFF', marginTop: 16 },

    recordedState: { width: '100%' },
    recordedHeader: {
        flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12,
    },
    recordedTitle: { fontSize: 16, fontWeight: '700', color: COLORS.success },
    playbackRow: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        backgroundColor: '#F5F5FF', borderRadius: 10, padding: 12,
    },
    playbackInfo: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    playbackText: { fontSize: 13, fontWeight: '600', color: '#7C4DFF' },
    reRecordBtn: {
        flexDirection: 'row', alignItems: 'center', gap: 4,
        paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8,
        backgroundColor: '#FFEBEE',
    },
    reRecordText: { fontSize: 12, fontWeight: '600', color: COLORS.error },

    // Text Section
    textSectionHeader: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12,
    },
    label: {
        fontSize: 14, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 10, marginTop: 8,
    },
    textAreaContainer: {
        backgroundColor: COLORS.white, borderRadius: 14,
        borderWidth: 1.5, borderColor: COLORS.borderLight, marginBottom: 16, ...SHADOWS.small,
    },
    textArea: { padding: 16, fontSize: 15, color: COLORS.text, minHeight: 120, lineHeight: 22 },
    textAreaFooter: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 12, paddingBottom: 8,
    },
    charCount: { fontSize: 12, color: COLORS.textLight },
    analyzeBtn: {
        flexDirection: 'row', alignItems: 'center', gap: 4,
        backgroundColor: '#EDE7F6', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8,
    },
    analyzeBtnText: { fontSize: 12, fontWeight: '700', color: '#7C4DFF' },

    // AI Preview
    aiPreviewCard: {
        backgroundColor: COLORS.white, borderRadius: 14, padding: 18,
        marginBottom: 16, borderWidth: 1.5, borderColor: '#D1C4E9', ...SHADOWS.small,
    },
    aiPreviewHeader: {
        flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14,
        paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#F0F0F5',
    },
    aiPreviewTitle: { fontSize: 15, fontWeight: '700', color: '#5E35B1', flex: 1 },
    confidenceBadge: {
        backgroundColor: '#EDE7F6', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6,
    },
    confidenceText: { fontSize: 11, fontWeight: '700', color: '#7C4DFF' },
    aiResultRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
    aiResultItem: { flex: 1 },
    aiResultLabel: { fontSize: 11, fontWeight: '600', color: COLORS.textLight, marginBottom: 6 },
    aiResultBadge: {
        flexDirection: 'row', alignItems: 'center', gap: 6,
        paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10,
    },
    aiResultValue: { fontSize: 14, fontWeight: '700' },
    keywordsRow: { marginTop: 4 },
    keywordsLabel: { fontSize: 11, fontWeight: '600', color: COLORS.textLight, marginBottom: 6 },
    keywordsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    keywordChip: {
        backgroundColor: '#F5F5F5', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6,
    },
    keywordText: { fontSize: 11, color: COLORS.textSecondary, fontWeight: '500' },

    // Ward Picker
    wardPicker: {
        flexDirection: 'row', alignItems: 'center', gap: 10,
        backgroundColor: COLORS.white, borderRadius: 14,
        borderWidth: 1.5, borderColor: COLORS.borderLight, padding: 16, marginBottom: 16,
        ...SHADOWS.small,
    },
    wardText: { flex: 1, fontSize: 15, fontWeight: '600', color: COLORS.text },
    wardPlaceholder: { color: COLORS.textLight, fontWeight: '400' },

    // Image Upload
    imageUpload: {
        backgroundColor: COLORS.white, borderRadius: 14,
        borderWidth: 1.5, borderColor: COLORS.borderLight, borderStyle: 'dashed',
        padding: 18, flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 24,
    },
    uploadText: { fontSize: 14, fontWeight: '600', color: COLORS.textSecondary },

    // Submit
    submitBtn: {
        backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 18,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
        ...SHADOWS.medium,
    },
    submitBtnDisabled: { opacity: 0.5 },
    submitText: { color: COLORS.white, fontSize: 16, fontWeight: '700' },

    // Modal
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modalContent: {
        backgroundColor: COLORS.white, borderTopLeftRadius: 24, borderTopRightRadius: 24,
        paddingBottom: 40, maxHeight: '60%',
    },
    modalHeader: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        padding: 20, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight,
    },
    modalTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text },
    wardGrid: { padding: 20 },
    wardItem: {
        flex: 1, margin: 6, aspectRatio: 1, borderRadius: 14,
        backgroundColor: COLORS.surfaceAlt, alignItems: 'center', justifyContent: 'center',
        maxWidth: '25%',
    },
    wardItemActive: { backgroundColor: COLORS.primary },
    wardItemText: { fontSize: 18, fontWeight: '700', color: COLORS.text },
    wardItemTextActive: { color: COLORS.white },
});
