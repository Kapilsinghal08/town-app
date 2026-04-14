import React, { useState, useCallback, useEffect } from 'react';
import {
    View, Text, TouchableOpacity, StyleSheet, FlatList,
    ActivityIndicator, RefreshControl, Modal, TextInput,
    Alert, Platform, KeyboardAvoidingView, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { COLORS, SHADOWS } from '../lib/theme';
import {
    getVendors, createVendor, deleteVendor, updateVendor,
    getServiceIcon, getServiceColor, getServiceBg, SERVICE_TYPES,
} from '../lib/vendors';
import type { Vendor, ServiceType } from '../lib/vendors';

const AB = '#1A237E';
const WARD_NUMS = Array.from({ length: 20 }, (_, i) => i + 1);

interface Props { onBack: () => void; }

export default function AdminVendorsScreen({ onBack }: Props) {
    const [vendors, setVendors] = useState<Vendor[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);
    const [saving, setSaving] = useState(false);

    // Form fields
    const [fName, setFName] = useState('');
    const [fPhone, setFPhone] = useState('');
    const [fType, setFType] = useState<ServiceType>('Plumber');
    const [fWard, setFWard] = useState<number | null>(null);

    const load = useCallback(async () => {
        try { setVendors(await getVendors()); }
        catch (e) { console.error(e); }
        finally { setLoading(false); setRefreshing(false); }
    }, []);

    useEffect(() => { load(); }, [load]);

    const openAddForm = () => {
        setEditingVendor(null); setFName(''); setFPhone(''); setFType('Plumber'); setFWard(null); setShowForm(true);
    };

    const openEditForm = (v: Vendor) => {
        setEditingVendor(v); setFName(v.name); setFPhone(v.phone); setFType(v.service_type); setFWard(v.ward_number); setShowForm(true);
    };

    const handleSave = async () => {
        if (!fName.trim()) { Alert.alert('Required', 'Please enter vendor name.'); return; }
        if (!fPhone.trim() || fPhone.length < 10) { Alert.alert('Required', 'Please enter a valid phone number.'); return; }
        setSaving(true);
        try {
            if (editingVendor) {
                await updateVendor(editingVendor.id, { name: fName.trim(), phone: fPhone.trim(), service_type: fType, ward_number: fWard });
                Alert.alert('Updated', 'Vendor updated successfully.');
            } else {
                await createVendor({ name: fName.trim(), phone: fPhone.trim(), service_type: fType, ward_number: fWard });
                Alert.alert('Added', 'New vendor added successfully.');
            }
            setShowForm(false); load();
        } catch (e) { Alert.alert('Error', 'Failed to save vendor.'); }
        finally { setSaving(false); }
    };

    const handleDelete = (v: Vendor) => {
        Alert.alert('Delete Vendor', `Remove ${v.name}?`, [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete', style: 'destructive', onPress: async () => {
                    await deleteVendor(v.id); load();
                }
            },
        ]);
    };

    const renderVendor = ({ item }: { item: Vendor }) => {
        const color = getServiceColor(item.service_type);
        const bg = getServiceBg(item.service_type);
        const icon = getServiceIcon(item.service_type);
        return (
            <View style={styles.vendorCard}>
                <View style={styles.vendorTop}>
                    <View style={[styles.vendorIconBg, { backgroundColor: bg }]}>
                        <MaterialIcons name={icon as any} size={24} color={color} />
                    </View>
                    <View style={styles.vendorInfo}>
                        <Text style={styles.vendorName}>{item.name}</Text>
                        <View style={styles.vendorMeta}>
                            <View style={[styles.typeBadge, { backgroundColor: bg }]}>
                                <Text style={[styles.typeText, { color }]}>{item.service_type}</Text>
                            </View>
                            {item.ward_number && (
                                <Text style={styles.wardLabel}>Ward {item.ward_number}</Text>
                            )}
                        </View>
                        <Text style={styles.phoneLabel}>+91 {item.phone}</Text>
                    </View>
                    <View style={styles.vendorActions}>
                        <TouchableOpacity style={styles.editBtn} onPress={() => openEditForm(item)}>
                            <Ionicons name="create-outline" size={18} color={AB} />
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDelete(item)}>
                            <Ionicons name="trash-outline" size={18} color="#C62828" />
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity style={styles.backBtn} onPress={onBack}>
                    <Ionicons name="arrow-back" size={24} color="#fff" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Manage Vendors</Text>
                <TouchableOpacity style={styles.addBtn} onPress={openAddForm}>
                    <Ionicons name="add" size={24} color="#fff" />
                </TouchableOpacity>
            </View>

            <View style={styles.countBar}>
                <MaterialIcons name="store" size={18} color={COLORS.textSecondary} />
                <Text style={styles.countText}>{vendors.length} vendors registered</Text>
            </View>

            {loading ? (
                <View style={styles.loadingC}><ActivityIndicator size="large" color={AB} /></View>
            ) : (
                <FlatList
                    data={vendors}
                    keyExtractor={item => item.id}
                    renderItem={renderVendor}
                    contentContainerStyle={[styles.listContent, vendors.length === 0 && styles.listEmpty]}
                    ListEmptyComponent={() => (
                        <View style={styles.emptyState}>
                            <MaterialIcons name="store" size={48} color={COLORS.textLight} />
                            <Text style={styles.emptyTitle}>No Vendors</Text>
                            <Text style={styles.emptyText}>Tap + to add your first vendor.</Text>
                        </View>
                    )}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} colors={[AB]} />}
                    showsVerticalScrollIndicator={false}
                />
            )}

            {/* Add/Edit Vendor Modal */}
            <Modal visible={showForm} transparent animationType="slide" onRequestClose={() => setShowForm(false)}>
                <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
                    <View style={styles.mOverlay}>
                        <View style={styles.mContent}>
                            <View style={styles.mHeader}>
                                <Text style={styles.mTitle}>{editingVendor ? 'Edit Vendor' : 'Add Vendor'}</Text>
                                <TouchableOpacity onPress={() => setShowForm(false)}>
                                    <Ionicons name="close" size={24} color={COLORS.text} />
                                </TouchableOpacity>
                            </View>

                            <ScrollView style={styles.mBody} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                                <Text style={styles.fLabel}>Vendor Name *</Text>
                                <TextInput style={styles.fInput} placeholder="Enter vendor name" placeholderTextColor={COLORS.textLight}
                                    value={fName} onChangeText={setFName} />

                                <Text style={styles.fLabel}>Phone Number *</Text>
                                <TextInput style={styles.fInput} placeholder="10-digit phone number" placeholderTextColor={COLORS.textLight}
                                    value={fPhone} onChangeText={setFPhone} keyboardType="phone-pad" maxLength={10} />

                                <Text style={styles.fLabel}>Service Type *</Text>
                                <View style={styles.typeGrid}>
                                    {SERVICE_TYPES.map(t => {
                                        const active = fType === t;
                                        const color = getServiceColor(t);
                                        return (
                                            <TouchableOpacity key={t} style={[styles.typeChip, active && { backgroundColor: color, borderColor: color }]}
                                                onPress={() => setFType(t)}>
                                                <MaterialIcons name={getServiceIcon(t) as any} size={16} color={active ? '#fff' : color} />
                                                <Text style={[styles.typeChipText, active && { color: '#fff' }]}>{t}</Text>
                                            </TouchableOpacity>
                                        );
                                    })}
                                </View>

                                <Text style={styles.fLabel}>Ward Number (Optional)</Text>
                                <View style={styles.wardGrid}>
                                    <TouchableOpacity style={[styles.wardChip, !fWard && styles.wardChipActive]} onPress={() => setFWard(null)}>
                                        <Text style={[styles.wardChipText, !fWard && styles.wardChipTextActive]}>Any</Text>
                                    </TouchableOpacity>
                                    {WARD_NUMS.map(w => (
                                        <TouchableOpacity key={w} style={[styles.wardChip, fWard === w && styles.wardChipActive]} onPress={() => setFWard(w)}>
                                            <Text style={[styles.wardChipText, fWard === w && styles.wardChipTextActive]}>{w}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </ScrollView>

                            <View style={styles.mFooter}>
                                <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowForm(false)}>
                                    <Text style={styles.cancelBtnText}>Cancel</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
                                    {saving ? <ActivityIndicator size="small" color="#fff" /> : (
                                        <Text style={styles.saveBtnText}>{editingVendor ? 'Update' : 'Add Vendor'}</Text>
                                    )}
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                </KeyboardAvoidingView>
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
    headerTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
    addBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
    countBar: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 20, paddingVertical: 10 },
    countText: { fontSize: 13, color: COLORS.textSecondary, fontWeight: '500' },
    loadingC: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    listContent: { paddingHorizontal: 16, paddingBottom: 30 },
    listEmpty: { flex: 1 },
    vendorCard: { backgroundColor: COLORS.white, borderRadius: 12, padding: 14, marginBottom: 10, ...SHADOWS.small },
    vendorTop: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
    vendorIconBg: { width: 46, height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    vendorInfo: { flex: 1 },
    vendorName: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
    vendorMeta: { flexDirection: 'row', gap: 6, marginBottom: 3 },
    typeBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 5 },
    typeText: { fontSize: 10, fontWeight: '700' },
    wardLabel: { fontSize: 11, color: COLORS.textLight, fontWeight: '500' },
    phoneLabel: { fontSize: 12, color: COLORS.textSecondary },
    vendorActions: { flexDirection: 'row', gap: 6 },
    editBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#E8EAF6', alignItems: 'center', justifyContent: 'center' },
    deleteBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#FFEBEE', alignItems: 'center', justifyContent: 'center' },
    emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
    emptyTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginTop: 16, marginBottom: 8 },
    emptyText: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center' },
    // Modal
    mOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    mContent: { backgroundColor: COLORS.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '85%' },
    mHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, borderBottomWidth: 1, borderBottomColor: '#F0F0F5' },
    mTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text },
    mBody: { padding: 20 },
    fLabel: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 8, marginTop: 4 },
    fInput: {
        borderWidth: 1.5, borderColor: COLORS.borderLight, borderRadius: 10,
        paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: COLORS.text, marginBottom: 12,
    },
    typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
    typeChip: {
        flexDirection: 'row', alignItems: 'center', gap: 5,
        paddingHorizontal: 12, paddingVertical: 8, borderRadius: 9,
        backgroundColor: '#F4F6FA', borderWidth: 1.5, borderColor: '#E0E3EA',
    },
    typeChipText: { fontSize: 12, fontWeight: '600', color: COLORS.text },
    wardGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 16 },
    wardChip: {
        width: 46, height: 36, borderRadius: 8, backgroundColor: '#F4F6FA',
        borderWidth: 1.5, borderColor: '#E0E3EA', alignItems: 'center', justifyContent: 'center',
    },
    wardChipActive: { backgroundColor: AB, borderColor: AB },
    wardChipText: { fontSize: 12, fontWeight: '700', color: COLORS.text },
    wardChipTextActive: { color: '#fff' },
    mFooter: { flexDirection: 'row', padding: 20, gap: 12, borderTopWidth: 1, borderTopColor: '#F0F0F5' },
    cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, borderWidth: 1.5, borderColor: '#D0D5E0', alignItems: 'center' },
    cancelBtnText: { fontSize: 14, fontWeight: '600', color: COLORS.textSecondary },
    saveBtn: { flex: 2, paddingVertical: 14, borderRadius: 12, backgroundColor: AB, alignItems: 'center' },
    saveBtnText: { fontSize: 14, fontWeight: '700', color: '#fff' },
});
