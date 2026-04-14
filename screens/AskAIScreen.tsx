import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
    View, Text, TextInput, TouchableOpacity, StyleSheet, FlatList,
    KeyboardAvoidingView, Platform, ActivityIndicator, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { COLORS, SHADOWS } from '../lib/theme';
import {
    askAI, getChatHistory, saveChatHistory, clearChatHistory,
    getSuggestedQuestions,
} from '../lib/rulebook';
import type { ChatMessage } from '../lib/rulebook';

interface Props { userId: string; onBack: () => void; }

function generateId() { return Date.now().toString(36) + Math.random().toString(36).substr(2, 9); }

export default function AskAIScreen({ userId, onBack }: Props) {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [initialLoad, setInitialLoad] = useState(true);
    const flatListRef = useRef<FlatList>(null);
    const pulseAnim = useRef(new Animated.Value(0.4)).current;

    // Typing indicator animation
    useEffect(() => {
        if (loading) {
            const anim = Animated.loop(
                Animated.sequence([
                    Animated.timing(pulseAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
                    Animated.timing(pulseAnim, { toValue: 0.4, duration: 500, useNativeDriver: true }),
                ])
            );
            anim.start();
            return () => anim.stop();
        }
    }, [loading, pulseAnim]);

    const loadHistory = useCallback(async () => {
        const history = await getChatHistory(userId);
        setMessages(history);
        setInitialLoad(false);
    }, [userId]);

    useEffect(() => { loadHistory(); }, [loadHistory]);

    const scrollToEnd = () => {
        setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    };

    const handleSend = async (text?: string) => {
        const question = (text || input).trim();
        if (!question || loading) return;
        setInput('');

        const userMsg: ChatMessage = {
            id: generateId(), user_id: userId, role: 'user',
            text: question, created_at: new Date().toISOString(),
        };

        const newMessages = [...messages, userMsg];
        setMessages(newMessages);
        scrollToEnd();
        setLoading(true);

        try {
            // Simulate network delay for realism
            await new Promise(r => setTimeout(r, 800 + Math.random() * 700));
            const answer = await askAI(question);

            const aiMsg: ChatMessage = {
                id: generateId(), user_id: 'ai', role: 'ai',
                text: answer, created_at: new Date().toISOString(),
            };

            const updated = [...newMessages, aiMsg];
            setMessages(updated);
            await saveChatHistory(userId, updated);
            scrollToEnd();
        } catch (e) {
            const errMsg: ChatMessage = {
                id: generateId(), user_id: 'ai', role: 'ai',
                text: 'Sorry, something went wrong. Please try again.',
                created_at: new Date().toISOString(),
            };
            const updated = [...newMessages, errMsg];
            setMessages(updated);
            await saveChatHistory(userId, updated);
        } finally {
            setLoading(false);
        }
    };

    const handleClear = async () => {
        await clearChatHistory(userId);
        setMessages([]);
    };

    const suggestions = getSuggestedQuestions();

    const renderMessage = ({ item }: { item: ChatMessage }) => {
        const isUser = item.role === 'user';
        return (
            <View style={[styles.msgRow, isUser && styles.msgRowUser]}>
                {!isUser && (
                    <View style={styles.aiAvatar}>
                        <MaterialIcons name="smart-toy" size={18} color="#fff" />
                    </View>
                )}
                <View style={[styles.msgBubble, isUser ? styles.userBubble : styles.aiBubble]}>
                    <Text style={[styles.msgText, isUser && styles.userMsgText]}>{item.text}</Text>
                    <Text style={[styles.msgTime, isUser && styles.userMsgTime]}>
                        {new Date(item.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}
                    </Text>
                </View>
                {isUser && (
                    <View style={styles.userAvatar}>
                        <Ionicons name="person" size={16} color="#fff" />
                    </View>
                )}
            </View>
        );
    };

    const renderEmpty = () => (
        <View style={styles.emptyContainer}>
            <View style={styles.emptyIconCircle}>
                <MaterialIcons name="smart-toy" size={44} color="#7C4DFF" />
            </View>
            <Text style={styles.emptyTitle}>Town AI Assistant</Text>
            <Text style={styles.emptySubtitle}>Ask me anything about town rules, timings, fees, and more!</Text>

            <Text style={styles.suggestionsTitle}>Try asking:</Text>
            <View style={styles.suggestionsGrid}>
                {suggestions.slice(0, 6).map((q, i) => (
                    <TouchableOpacity
                        key={i}
                        style={styles.suggestionChip}
                        onPress={() => handleSend(q)}
                        activeOpacity={0.7}
                    >
                        <Ionicons name="chatbubble-ellipses-outline" size={14} color="#7C4DFF" />
                        <Text style={styles.suggestionText} numberOfLines={1}>{q}</Text>
                    </TouchableOpacity>
                ))}
            </View>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity style={styles.backBtn} onPress={onBack}>
                    <Ionicons name="arrow-back" size={24} color="#fff" />
                </TouchableOpacity>
                <View style={styles.headerCenter}>
                    <View style={styles.headerTitleRow}>
                        <MaterialIcons name="smart-toy" size={20} color="#fff" />
                        <Text style={styles.headerTitle}>Ask AI</Text>
                    </View>
                    <Text style={styles.headerSub}>Powered by Town Rulebook</Text>
                </View>
                <TouchableOpacity style={styles.clearBtn} onPress={handleClear}>
                    <Ionicons name="trash-outline" size={20} color="rgba(255,255,255,0.8)" />
                </TouchableOpacity>
            </View>

            {/* Info Banner */}
            <View style={styles.infoBanner}>
                <Ionicons name="information-circle" size={16} color="#5E35B1" />
                <Text style={styles.infoBannerText}>Answers are based on official town rules. For unlisted queries, contact the ward office.</Text>
            </View>

            {/* Messages */}
            <FlatList
                ref={flatListRef}
                data={messages}
                keyExtractor={item => item.id}
                renderItem={renderMessage}
                contentContainerStyle={[styles.chatContent, messages.length === 0 && styles.chatEmpty]}
                ListEmptyComponent={!initialLoad ? renderEmpty : null}
                showsVerticalScrollIndicator={false}
                onContentSizeChange={scrollToEnd}
            />

            {/* Typing indicator */}
            {loading && (
                <View style={styles.typingRow}>
                    <View style={styles.aiAvatarSmall}>
                        <MaterialIcons name="smart-toy" size={14} color="#fff" />
                    </View>
                    <Animated.View style={[styles.typingBubble, { opacity: pulseAnim }]}>
                        <Text style={styles.typingText}>AI is thinking...</Text>
                    </Animated.View>
                </View>
            )}

            {/* Quick suggestions when chat has messages */}
            {messages.length > 0 && !loading && (
                <FlatList
                    data={suggestions.slice(0, 5)}
                    horizontal
                    keyExtractor={(_, i) => 'sug' + i}
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.quickSuggestions}
                    renderItem={({ item }) => (
                        <TouchableOpacity style={styles.quickChip} onPress={() => handleSend(item)} activeOpacity={0.7}>
                            <Text style={styles.quickChipText} numberOfLines={1}>{item}</Text>
                        </TouchableOpacity>
                    )}
                />
            )}

            {/* Input */}
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <View style={styles.inputBar}>
                    <View style={styles.inputContainer}>
                        <TextInput
                            style={styles.textInput}
                            placeholder="Ask your question..."
                            placeholderTextColor={COLORS.textLight}
                            value={input}
                            onChangeText={setInput}
                            multiline
                            maxLength={300}
                            returnKeyType="send"
                            onSubmitEditing={() => handleSend()}
                            blurOnSubmit
                        />
                    </View>
                    <TouchableOpacity
                        style={[styles.sendBtn, (!input.trim() || loading) && styles.sendBtnDisabled]}
                        onPress={() => handleSend()}
                        disabled={!input.trim() || loading}
                        activeOpacity={0.7}
                    >
                        {loading ? (
                            <ActivityIndicator size="small" color="#fff" />
                        ) : (
                            <Ionicons name="send" size={20} color="#fff" />
                        )}
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const AI_PURPLE = '#7C4DFF';

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8F7FC' },
    header: {
        backgroundColor: AI_PURPLE, flexDirection: 'row', alignItems: 'center',
        justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14,
        borderBottomLeftRadius: 20, borderBottomRightRadius: 20,
    },
    backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
    headerCenter: { alignItems: 'center' },
    headerTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    headerTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
    headerSub: { fontSize: 11, color: 'rgba(255,255,255,0.7)', marginTop: 1 },
    clearBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },

    infoBanner: {
        flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 16,
        marginTop: 12, marginBottom: 4, padding: 10, backgroundColor: '#EDE7F6',
        borderRadius: 10, borderWidth: 1, borderColor: '#D1C4E9',
    },
    infoBannerText: { fontSize: 11, color: '#5E35B1', flex: 1, lineHeight: 15 },

    chatContent: { padding: 16, paddingBottom: 8 },
    chatEmpty: { flex: 1 },

    // Empty state
    emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 30 },
    emptyIconCircle: {
        width: 88, height: 88, borderRadius: 44, backgroundColor: '#EDE7F6',
        alignItems: 'center', justifyContent: 'center', marginBottom: 16,
    },
    emptyTitle: { fontSize: 22, fontWeight: '800', color: COLORS.text, marginBottom: 8 },
    emptySubtitle: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 20, marginBottom: 28 },
    suggestionsTitle: { fontSize: 13, fontWeight: '600', color: COLORS.textLight, marginBottom: 12 },
    suggestionsGrid: { width: '100%', gap: 8 },
    suggestionChip: {
        flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff',
        paddingHorizontal: 14, paddingVertical: 12, borderRadius: 12,
        borderWidth: 1, borderColor: '#E8E4F0', ...SHADOWS.small,
    },
    suggestionText: { fontSize: 13, color: COLORS.text, fontWeight: '500', flex: 1 },

    // Messages
    msgRow: { flexDirection: 'row', marginBottom: 12, alignItems: 'flex-end', gap: 8 },
    msgRowUser: { flexDirection: 'row', justifyContent: 'flex-end' },
    aiAvatar: {
        width: 32, height: 32, borderRadius: 16, backgroundColor: AI_PURPLE,
        alignItems: 'center', justifyContent: 'center',
    },
    userAvatar: {
        width: 32, height: 32, borderRadius: 16, backgroundColor: COLORS.primary,
        alignItems: 'center', justifyContent: 'center',
    },
    msgBubble: { maxWidth: '75%', borderRadius: 16, padding: 14 },
    userBubble: { backgroundColor: COLORS.primary, borderBottomRightRadius: 4 },
    aiBubble: { backgroundColor: '#fff', borderBottomLeftRadius: 4, ...SHADOWS.small, borderWidth: 1, borderColor: '#F0ECF5' },
    msgText: { fontSize: 14, color: COLORS.text, lineHeight: 21 },
    userMsgText: { color: '#fff' },
    msgTime: { fontSize: 10, color: COLORS.textLight, marginTop: 6, textAlign: 'right' },
    userMsgTime: { color: 'rgba(255,255,255,0.6)' },

    // Typing indicator
    typingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingBottom: 8 },
    aiAvatarSmall: {
        width: 28, height: 28, borderRadius: 14, backgroundColor: AI_PURPLE,
        alignItems: 'center', justifyContent: 'center',
    },
    typingBubble: {
        backgroundColor: '#EDE7F6', paddingHorizontal: 14, paddingVertical: 10,
        borderRadius: 14, borderBottomLeftRadius: 4,
    },
    typingText: { fontSize: 13, color: AI_PURPLE, fontWeight: '600' },

    // Quick suggestions
    quickSuggestions: { paddingHorizontal: 12, paddingVertical: 6, gap: 8 },
    quickChip: {
        backgroundColor: '#EDE7F6', paddingHorizontal: 12, paddingVertical: 8,
        borderRadius: 16, maxWidth: 200,
    },
    quickChipText: { fontSize: 12, color: AI_PURPLE, fontWeight: '600' },

    // Input bar
    inputBar: {
        flexDirection: 'row', alignItems: 'flex-end', gap: 10,
        paddingHorizontal: 16, paddingVertical: 12, paddingBottom: 16,
        backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#F0ECF5',
    },
    inputContainer: {
        flex: 1, backgroundColor: '#F8F7FC', borderRadius: 20,
        borderWidth: 1.5, borderColor: '#E8E4F0', minHeight: 44, maxHeight: 100,
        justifyContent: 'center',
    },
    textInput: {
        paddingHorizontal: 16, paddingVertical: 10, fontSize: 15,
        color: COLORS.text, lineHeight: 20,
    },
    sendBtn: {
        width: 44, height: 44, borderRadius: 22, backgroundColor: AI_PURPLE,
        alignItems: 'center', justifyContent: 'center', ...SHADOWS.small,
    },
    sendBtnDisabled: { opacity: 0.4 },
});
