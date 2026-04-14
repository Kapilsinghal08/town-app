import { supabase } from './supabase';

export type ServiceType = 'Plumber' | 'Electrician' | 'Laundry' | 'Milkman' | 'Tuition' | 'Other';

export const SERVICE_TYPES: ServiceType[] = ['Plumber', 'Electrician', 'Laundry', 'Milkman', 'Tuition', 'Other'];

export interface Vendor {
    id: string;
    name: string;
    phone: string;
    service_type: ServiceType;
    ward_number: number | null;
    rating: number;
    created_at: string;
    // Future ready fields (not implemented yet)
    // subscription_status?: 'active' | 'expired' | 'none';
    // plan_type?: 'free' | 'basic' | 'premium';
    // expiry_date?: string;
}

function toVendor(row: any): Vendor {
    return {
        id: String(row.id),
        name: String(row.name || ''),
        phone: String(row.phone || ''),
        service_type: (row.service_type || 'Other') as ServiceType,
        ward_number: row.ward_number ?? null,
        rating: Number(row.rating || 0),
        created_at: String(row.created_at || new Date().toISOString()),
    };
}

// ===== POST /vendor =====
export async function createVendor(params: {
    name: string;
    phone: string;
    service_type: ServiceType;
    ward_number?: number | null;
}): Promise<Vendor> {
    const payload = {
        name: params.name,
        phone: params.phone,
        service_type: params.service_type,
        ward_number: params.ward_number || null,
        rating: 0,
    };
    const { data, error } = await supabase.from('vendors').insert(payload).select('*').single();
    if (error) throw error;
    return toVendor(data);
}

// ===== GET /vendors =====
export async function getVendors(filter?: {
    service_type?: ServiceType | null;
    ward_number?: number | null;
}): Promise<Vendor[]> {
    let query = supabase.from('vendors').select('*').order('created_at', { ascending: false });
    if (filter?.service_type) query = query.eq('service_type', filter.service_type);
    if (filter?.ward_number) query = query.or(`ward_number.eq.${filter.ward_number},ward_number.is.null`);
    const { data, error } = await query;
    if (error) return [];
    return (data || []).map(toVendor);
}

// ===== DELETE /vendor/:id =====
export async function deleteVendor(vendorId: string): Promise<boolean> {
    const { error } = await supabase.from('vendors').delete().eq('id', vendorId);
    return !error;
}

// ===== UPDATE /vendor/:id =====
export async function updateVendor(vendorId: string, params: {
    name?: string;
    phone?: string;
    service_type?: ServiceType;
    ward_number?: number | null;
}): Promise<Vendor | null> {
    const { data, error } = await supabase
        .from('vendors')
        .update(params)
        .eq('id', vendorId)
        .select('*')
        .maybeSingle();
    if (error || !data) return null;
    return toVendor(data);
}

export function getServiceIcon(type: ServiceType): string {
    switch (type) {
        case 'Plumber': return 'plumbing';
        case 'Electrician': return 'electrical-services';
        case 'Laundry': return 'local-laundry-service';
        case 'Milkman': return 'local-drink';
        case 'Tuition': return 'school';
        case 'Other': return 'miscellaneous-services';
        default: return 'handyman';
    }
}

export function getServiceColor(type: ServiceType): string {
    switch (type) {
        case 'Plumber': return '#0277BD';
        case 'Electrician': return '#F9A825';
        case 'Laundry': return '#00838F';
        case 'Milkman': return '#2E7D32';
        case 'Tuition': return '#5E35B1';
        case 'Other': return '#546E7A';
        default: return '#888';
    }
}

export function getServiceBg(type: ServiceType): string {
    switch (type) {
        case 'Plumber': return '#E1F5FE';
        case 'Electrician': return '#FFFDE7';
        case 'Laundry': return '#E0F7FA';
        case 'Milkman': return '#E8F5E9';
        case 'Tuition': return '#EDE7F6';
        case 'Other': return '#ECEFF1';
        default: return '#F5F5F5';
    }
}

