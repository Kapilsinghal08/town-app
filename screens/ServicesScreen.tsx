import React, { useState, useCallback, useEffect } from 'react';
import {
    View, Text, TouchableOpacity, StyleSheet, FlatList,
    ActivityIndicator, RefreshControl, Linking, Alert, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { COLORS, SHADOWS } from '../lib/theme';
import { getVendors, getServiceIcon, getServiceColor, getServiceBg, SERVICE_TYPES } from '../lib/vendors';
import type { Vendor, ServiceType } from '../lib/vendors';

interface Props { onBack: () => void; }

export default function ServicesScreen({ onBack }: Props) {
    const [vendors, setVendors] = useState<Vendor[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [activeFilter, setActiveFilter] = useState<ServiceType | null>(null);

    const load = useCallback(async () => {
        try {
            const data = await getVendors({ service_type: activeFilter });
            setVendors(data);
        } catch (e) { console.error(e); }
        finally { setLoading(false); setRefreshing(false); }
    }, [activeFilter]);

    useEffect(() => { setLoading(true); load(); }, [load]);

    const handleCall = (phone: string, name: string) => {
        const url = `tel:${phone}`;
        Linking.canOpenURL(url).then(supported => {
            if (supported) Linking.openURL(url);
            else Alert.alert('Call', `Call ${name} at ${phone}`);
        }).catch(() => Alert.alert('Call', `Call ${name} at ${phone}`));
    };

    const renderCategory = ({ item }: { item: ServiceType | 'All' }) => {
        const isAll = item === 'All';
        const active = isAll ? !activeFilter : activeFilter === item;
        const color = isAll ? COLORS.primary : getServiceColor(item as ServiceType);
        const bg = isAll ? '#E8F5E9' : getServiceBg(item as ServiceType);
        const icon = isAll ? 'apps' : getServiceIcon(item as ServiceType);
        return (
            <TouchableOpacity
                style={[styles.catChip, active && { backgroundColor: color, borderColor: color }]}
                onPress={() => setActiveFilter(isAll ? null : item as ServiceType)}
                activeOpacity={0.7}
            >
                <MaterialIcons name={icon as any} size={16} color={active ? '#fff' : color} />
                <Text style={[styles.catChipText, active && { color: '#fff' }]}>{item}</Text>
            </TouchableOpacity>
        );
    };

    const renderVendor = ({ item }: { item: Vendor }) => {
        const color = getServiceColor(item.service_type);
        const bg = getServiceBg(item.service_type);
        const icon = getServiceIcon(item.service_type);
        return (
            <View style={styles.vendorCard}>
                <View style={styles.vendorTop}>
                    <View style={[styles.vendorIconBg, { backgroundColor: bg }]}>
                        <MaterialIcons name={icon as any} size={26} color={color} />
                    </View>
                    <View style={styles.vendorInfo}>
                        <Text style={styles.vendorName}>{item.name}</Text>
                        <View style={styles.vendorMeta}>
                            <View style={[styles.typeBadge, { backgroundColor: bg }]}>
                                <Text style={[styles.typeText, { color }]}>{item.service_type}</Text>
                            </View>
                            {item.ward_number && (
                                <View style={styles.wardBadge}>
                                    <Ionicons name="location" size={11} color={COLORS.textLight} />
                                    <Text style={styles.wardText}>Ward {item.ward_number}</Text>
                                </View>
                            )}
                        </View>
                        {item.rating > 0 && (
                            <View style={styles.ratingRow}>
                                {[1, 2, 3, 4, 5].map(i => (
                                    <Ionicons
                                        key={i}
                                        name={i <= Math.floor(item.rating) ? 'star' : i - 0.5 <= item.rating ? 'star-half' : 'star-outline'}
                                        size={14}
                                        color="#FFA000"
                                    />
                                ))}
                                <Text style={styles.ratingText}>{item.rating.toFixed(1)}</Text>
                            </View>
                        )}
                    </View>
                </View>
                <View style={styles.vendorBottom}>
                    <View style={styles.phoneRow}>
                        <Ionicons name="call-outline" size={14} color={COLORS.textSecondary} />
                        <Text style={styles.phoneText}>+91 {item.phone}</Text>
                    </View>
                    <TouchableOpacity
                        style={[styles.callBtn, { backgroundColor: color }]}
                        onPress={() => handleCall(item.phone, item.name)}
                        activeOpacity={0.8}
                    >
                        <Ionicons name="call" size={16} color="#fff" />
                        <Text style={styles.callBtnText}>Call Now</Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    };

    const renderEmpty = () => (
        <View style={styles.emptyState}>
            <MaterialIcons name="search-off" size={52} color={COLORS.textLight} />
            <Text style={styles.emptyTitle}>No Services Found</Text>
            <Text style={styles.emptyText}>
                {activeFilter ? `No ${activeFilter} vendors available. Try another category.` : 'No vendors listed yet.'}
            </Text>
        </View>
    );

    const categories: (ServiceType | 'All')[] = ['All', ...SERVICE_TYPES];

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity style={styles.backBtn} onPress={onBack}>
                    <Ionicons name="arrow-back" size={24} color="#fff" />
                </TouchableOpacity>
                <View style={styles.headerCenter}>
                    <Text style={styles.headerTitle}>Local Services</Text>
                    <Text style={styles.headerSub}>{vendors.length} vendors available</Text>
                </View>
                <View style={{ width: 40 }} />
            </View>

            {/* Category Filter */}
            <View style={styles.catBar}>
                <FlatList
                    data={categories}
                    keyExtractor={item => item}
                    renderItem={renderCategory}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.catList}
                />
            </View>

            {loading ? (
                <View style={styles.loadingC}>
                    <ActivityIndicator size="large" color={COLORS.primary} />
                    <Text style={styles.loadingText}>Loading services...</Text>
                </View>
            ) : (
                <FlatList
                    data={vendors}
                    keyExtractor={item => item.id}
                    renderItem={renderVendor}
                    ListEmptyComponent={renderEmpty}
                    contentContainerStyle={[styles.listContent, vendors.length === 0 && styles.listEmpty]}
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
        backgroundColor: '#00695C', flexDirection: 'row', alignItems: 'center',
        justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14,
        borderBottomLeftRadius: 20, borderBottomRightRadius: 20,
    },
    backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
    headerCenter: { alignItems: 'center' },
    headerTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
    headerSub: { fontSize: 11, color: 'rgba(255,255,255,0.7)', marginTop: 1 },
    catBar: { paddingVertical: 10 },
    catList: { paddingHorizontal: 16, gap: 8 },
    catChip: {
        flexDirection: 'row', alignItems: 'center', gap: 5,
        paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10,
        backgroundColor: COLORS.white, borderWidth: 1.5, borderColor: COLORS.borderLight,
        ...SHADOWS.small,
    },
    catChipText: { fontSize: 12, fontWeight: '700', color: COLORS.text },
    loadingC: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
    loadingText: { fontSize: 14, color: COLORS.textSecondary },
    listContent: { paddingHorizontal: 16, paddingBottom: 30 },
    listEmpty: { flex: 1 },
    vendorCard: {
        backgroundColor: COLORS.white, borderRadius: 14, padding: 16,
        marginBottom: 12, ...SHADOWS.medium,
    },
    vendorTop: { flexDirection: 'row', gap: 14, marginBottom: 14 },
    vendorIconBg: {
        width: 54, height: 54, borderRadius: 14, alignItems: 'center', justifyContent: 'center',
    },
    vendorInfo: { flex: 1 },
    vendorName: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 5 },
    vendorMeta: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginBottom: 4 },
    typeBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 5 },
    typeText: { fontSize: 11, fontWeight: '700' },
    wardBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#F5F5F5', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5 },
    wardText: { fontSize: 10, fontWeight: '600', color: COLORS.textLight },
    ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 2 },
    ratingText: { fontSize: 12, fontWeight: '700', color: '#FFA000', marginLeft: 4 },
    vendorBottom: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        borderTopWidth: 1, borderTopColor: '#F5F5F5', paddingTop: 12,
    },
    phoneRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    phoneText: { fontSize: 13, color: COLORS.textSecondary, fontWeight: '500' },
    callBtn: {
        flexDirection: 'row', alignItems: 'center', gap: 6,
        paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10,
    },
    callBtnText: { fontSize: 13, fontWeight: '700', color: '#fff' },
    emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
    emptyTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginTop: 16, marginBottom: 8 },
    emptyText: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 20 },
});
