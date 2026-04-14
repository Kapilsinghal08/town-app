export const COLORS = {
    primary: '#1B5E20',
    primaryLight: '#2E7D32',
    primaryDark: '#0D3B12',
    accent: '#FF8F00',
    accentLight: '#FFA726',
    background: '#F5F7F5',
    surface: '#FFFFFF',
    surfaceAlt: '#F0F4F0',
    text: '#1A1A1A',
    textSecondary: '#5A6B5A',
    textLight: '#8A9A8A',
    border: '#D4DDD4',
    borderLight: '#E8EDE8',
    success: '#2E7D32',
    warning: '#F57C00',
    error: '#C62828',
    pending: '#FF8F00',
    resolved: '#2E7D32',
    inProgress: '#1565C0',
    white: '#FFFFFF',
    shadow: '#000000',
};

export const FONTS = {
    regular: { fontSize: 14, color: COLORS.text },
    medium: { fontSize: 16, color: COLORS.text, fontWeight: '500' as const },
    bold: { fontSize: 16, color: COLORS.text, fontWeight: '700' as const },
    title: { fontSize: 22, color: COLORS.text, fontWeight: '700' as const },
    subtitle: { fontSize: 18, color: COLORS.text, fontWeight: '600' as const },
    caption: { fontSize: 12, color: COLORS.textSecondary },
};

export const SHADOWS = {
    small: {
        shadowColor: COLORS.shadow,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
        elevation: 2,
    },
    medium: {
        shadowColor: COLORS.shadow,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.12,
        shadowRadius: 8,
        elevation: 4,
    },
    large: {
        shadowColor: COLORS.shadow,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
        elevation: 6,
    },
};
