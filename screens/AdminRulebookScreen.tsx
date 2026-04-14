import React, { useState, useCallback, useEffect } from 'react';
import {
    View, Text, TextInput, TouchableOpacity, StyleSheet, FlatList,
    ActivityIndicator, Alert, Modal, KeyboardAvoidingView, Platform,
    ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { COLORS, SHADOWS } from '../lib/theme';
import { getRules, addRule, updateRule, deleteRule } from '../lib/rulebook';
import type { Rule } from '../lib/rulebook';

const AB = '#1A237E';

interface Props { onBack: () => void; }

export default function AdminRulebookScreen({ onBack }: Props) {
    const [rules, setRules] = useState<Rule[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingRule, setEditingRule] = useState<Rule | null>(null);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [saving, setSaving] = useState(false);

    const load = useCallback(async () => {
        try { setRules(await getRules()); }
        catch (e) { console.error(e); }
        finally { setLoading(false); }
    }, []);

    useEffect(() => { load(); }, [load]);

    const openAdd = () => {
        setEditingRule(null); setTitle(''); setDescription('');
        setShowModal(true);
    };

    const openEdit = (rule: Rule) => {
        setEditingRule(rule); setTitle(rule.title); setDescription(rule.description);
        setShowModal(true);
    };

    const handleSave = async () => {
        if (!title.trim()) { Alert.alert('Missing', 'Please enter a title.'); return; }
        if (!description.trim()) { Alert.alert('Missing', 'Please enter a description.'); return; }
        setSaving(true);
        try {
            if (editingRule) {
                await updateRule(editingRule.id, title.trim(), description.trim());
            } else {
                await addRule(title.trim(), description.trim());
            }
            setShowModal(false);
            load();
        } catch (e) {
            Alert.alert('Error', 'Failed to save rule.');
        } finally { setSaving(false); }
    };

    const handleDelete = (rule: Rule) => {
        Alert.alert('Delete Rule', `Are you sure you want to delete "${rule.title}"?`, [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete', style: 'destructive', onPress: async () => {
                    await deleteRule(rule.id);
                    load();
                }
            },
        ]);
    };

    const renderRule = ({ item, index }: { item: Rule; index: number }) => (
        <View style={styles.ruleCard}>
            <View style={styles.ruleHeader}>
                <View style={styles.ruleNumBadge}>
                    <Text style={styles.ruleNum}>{index + 1}</Text>
                </View>
                <Text style={styles.ruleTitle} numberOfLines={1}>{item.title}</Text>
                <View style={styles.ruleActions}>
                    <TouchableOpacity style={styles.editBtn} onPress={() => openEdit(item)}>
                        <Ionicons name="create-outline" size={18} color={AB} />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDelete(item)}>
                        <Ionicons name="trash-outline" size={18} color="#C62828" />
                    </TouchableOpacity>
                </View>
            </View>
            <Text style={styles.ruleDesc} numberOfLines={3}>{item.description}</Text>
            <Text style={styles.ruleDate}>
                Added {new Date(item.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            </Text>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity style={styles.backBtn} onPress={onBack}>
                    <Ionicons name="arrow-back" size={24} color="#fff" />
                </TouchableOpacity>
                <View style={styles.headerCenter}>
                    <Text style={styles.headerTitle}>Rulebook Manager</Text>
                    <Text style={styles.headerSub}>{rules.length} rules</Text>
                </View>
                <TouchableOpacity style={styles.addBtn} onPress={openAdd}>
                    <Ionicons name="add" size={24} color="#fff" />
                </TouchableOpacity>
            </View>

            <View style={styles.infoBanner}>
                <MaterialIcons name="auto-awesome" size={16} color="#5E35B1" />
                <Text style={styles.infoBannerText}>These rules power the AI Q&A for citizens. Add, edit, or remove rules to control what the AI can answer.</Text>
            </View>

            {loading ? (
                <View style={styles.loadingC}><ActivityIndicator size="large" color={AB} /></View>
            ) : (
                <FlatList
                    data={rules}
                    keyExtractor={item => item.id}
                    renderItem={renderRule}
                    contentContainerStyle={[styles.listContent, rules.length === 0 && styles.listEmpty]}
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <MaterialIcons name="menu-book" size={48} color={COLORS.textLight} />
                            <Text style={styles.emptyTitle}>No Rules Yet</Text>
                            <Text style={styles.emptyText}>Add rules to power the AI assistant.</Text>
                        </View>
                    }
                    showsVerticalScrollIndicator={false}
                />
            )}

            {/* Add/Edit Modal */}
            <Modal visible={showModal} transparent animationType="slide" onRequestClose={() => setShowModal(false)}>
                <View style={styles.modalOverlay}>
                    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalKAV}>
                        <View style={styles.modalContent}>
                            <View style={styles.modalHeader}>
                                <Text style={styles.modalTitle}>{editingRule ? 'Edit Rule' : 'Add New Rule'}</Text>
                                <TouchableOpacity onPress={() => setShowModal(false)}>
                                    <Ionicons name="close" size={24} color={COLORS.text} />
                                </TouchableOpacity>
                            </View>

                            <ScrollView style={styles.modalBody} keyboardShouldPersistTaps="handled">
                                <Text style={styles.fieldLabel}>Title *</Text>
                                <TextInput
                                    style={styles.fieldInput}
                                    placeholder="e.g., Community Hall Rules"
                                    placeholderTextColor={COLORS.textLight}
                                    value={title}
                                    onChangeText={setTitle}
                                    maxLength={100}
                                />

                                <Text style={styles.fieldLabel}>Description *</Text>
                                <TextInput
                                    style={[styles.fieldInput, styles.fieldTextarea]}
                                    placeholder="Describe the rule in detail. Include timings, fees, penalties, and any exceptions..."
                                    placeholderTextColor={COLORS.textLight}
                                    value={description}
                                    onChangeText={setDescription}
                                    multiline
                                    numberOfLines={8}
                                    textAlignVertical="top"
                                    maxLength={1000}
                                />
                                <Text style={styles.charCount}>{description.length}/1000</Text>

                                <View style={styles.tipBox}>
                                    <Ionicons name="bulb-outline" size={16} color="#FF8F00" />
                                    <Text style={styles.tipText}>Tip: Include specific details like timings, fees, phone numbers, and penalties. The AI uses this text to answer citizen questions.</Text>
                                </View>
                            </ScrollView>

                            <View style={styles.modalFooter}>
                                <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowModal(false)}>
                                    <Text style={styles.cancelBtnText}>Cancel</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.saveBtn, (!title.trim() || !description.trim()) && styles.saveBtnDisabled]}
                                    onPress={handleSave}
                                    disabled={saving || !title.trim() || !description.trim()}
                                >
                                    {saving ? <ActivityIndicator size="small" color="#fff" /> : (
                                        <><Ionicons name="checkmark" size={18} color="#fff" />
                                            <Text style={styles.saveBtnText}>{editingRule ? 'Update' : 'Add Rule'}</Text></>
                                    )}
                                </TouchableOpacity>
                            </View>
                        </View>
                    </KeyboardAvoidingView>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F4F6FA' },
    header: {
        backgroundColor: AB, flexDirection: 'row', alignItems: 'center',
        justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14,
    },
    backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
    headerCenter: { alignItems: 'center' },
    headerTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
    headerSub: { fontSize: 11, color: 'rgba(255,255,255,0.7)', marginTop: 1 },
    addBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },

    infoBanner: {
        flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 16,
        marginTop: 12, marginBottom: 8, padding: 12, backgroundColor: '#EDE7F6',
        borderRadius: 10, borderWidth: 1, borderColor: '#D1C4E9',
    },
    infoBannerText: { fontSize: 12, color: '#5E35B1', flex: 1, lineHeight: 17 },

    loadingC: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    listContent: { padding: 16, paddingBottom: 30 },
    listEmpty: { flex: 1 },

    ruleCard: {
        backgroundColor: '#fff', borderRadius: 14, padding: 16, marginBottom: 10,
        borderLeftWidth: 3, borderLeftColor: AB, ...SHADOWS.small,
    },
    ruleHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 10 },
    ruleNumBadge: {
        width: 28, height: 28, borderRadius: 14, backgroundColor: '#E8EAF6',
        alignItems: 'center', justifyContent: 'center',
    },
    ruleNum: { fontSize: 12, fontWeight: '800', color: AB },
    ruleTitle: { flex: 1, fontSize: 15, fontWeight: '700', color: COLORS.text },
    ruleActions: { flexDirection: 'row', gap: 6 },
    editBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#E8EAF6', alignItems: 'center', justifyContent: 'center' },
    deleteBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#FFEBEE', alignItems: 'center', justifyContent: 'center' },
    ruleDesc: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 19, marginBottom: 8 },
    ruleDate: { fontSize: 11, color: COLORS.textLight },

    emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
    emptyTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginTop: 16, marginBottom: 6 },
    emptyText: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center' },

    // Modal
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modalKAV: { justifyContent: 'flex-end' },
    modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '85%' },
    modalHeader: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        padding: 20, borderBottomWidth: 1, borderBottomColor: '#F0F0F5',
    },
    modalTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text },
    modalBody: { padding: 20 },
    fieldLabel: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 8, marginTop: 4 },
    fieldInput: {
        backgroundColor: '#F8F8FC', borderRadius: 12, borderWidth: 1.5,
        borderColor: '#E8E4F0', paddingHorizontal: 14, paddingVertical: 12,
        fontSize: 15, color: COLORS.text, marginBottom: 4,
    },
    fieldTextarea: { minHeight: 140, textAlignVertical: 'top', lineHeight: 22 },
    charCount: { textAlign: 'right', fontSize: 11, color: COLORS.textLight, marginBottom: 12 },
    tipBox: {
        flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: '#FFF8E1',
        borderRadius: 10, padding: 12, borderWidth: 1, borderColor: '#FFE082', marginBottom: 12,
    },
    tipText: { fontSize: 12, color: '#F57C00', flex: 1, lineHeight: 17 },
    modalFooter: {
        flexDirection: 'row', padding: 20, gap: 12,
        borderTopWidth: 1, borderTopColor: '#F0F0F5',
    },
    cancelBtn: {
        flex: 1, paddingVertical: 14, borderRadius: 12,
        borderWidth: 1.5, borderColor: '#D0D5E0', alignItems: 'center',
    },
    cancelBtnText: { fontSize: 15, fontWeight: '600', color: COLORS.textSecondary },
    saveBtn: {
        flex: 2, paddingVertical: 14, borderRadius: 12, backgroundColor: AB,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    },
    saveBtnDisabled: { opacity: 0.4 },
    saveBtnText: { fontSize: 15, fontWeight: '700', color: '#fff' },
});
