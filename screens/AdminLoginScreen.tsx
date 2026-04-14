import React, { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    KeyboardAvoidingView,
    Platform,
    ActivityIndicator,
    Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { COLORS, SHADOWS } from '../lib/theme';
import { adminLogin } from '../lib/storage';
import type { AdminUser } from '../lib/storage';

interface Props {
    onLogin: (admin: AdminUser) => void;
    onSwitchToUser: () => void;
}

export default function AdminLoginScreen({ onLogin, onSwitchToUser }: Props) {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleLogin = async () => {
        if (!username.trim()) {
            Alert.alert('Missing Field', 'Please enter your username.');
            return;
        }
        if (!password.trim()) {
            Alert.alert('Missing Field', 'Please enter your password.');
            return;
        }
        setLoading(true);
        try {
            const admin = await adminLogin(username.trim().toLowerCase(), password);
            if (admin) {
                onLogin(admin);
            } else {
                Alert.alert('Login Failed', 'Invalid username or password.');
            }
        } catch (e) {
            Alert.alert('Error', 'Something went wrong. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.keyboardView}
            >
                <View style={styles.content}>
                    {/* Header */}
                    <View style={styles.headerSection}>
                        <View style={styles.iconCircle}>
                            <MaterialIcons name="admin-panel-settings" size={48} color={COLORS.white} />
                        </View>
                        <Text style={styles.appTitle}>Admin Panel</Text>
                        <Text style={styles.appSubtitle}>Town Complaint Management System</Text>
                    </View>

                    {/* Login Card */}
                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>Admin Login</Text>
                        <Text style={styles.cardSubtitle}>Sign in with your admin credentials</Text>

                        {/* Username */}
                        <View style={styles.inputContainer}>
                            <Ionicons name="person-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
                            <TextInput
                                style={styles.input}
                                placeholder="Username"
                                placeholderTextColor={COLORS.textLight}
                                autoCapitalize="none"
                                autoCorrect={false}
                                value={username}
                                onChangeText={setUsername}
                                returnKeyType="next"
                            />
                        </View>

                        {/* Password */}
                        <View style={styles.inputContainer}>
                            <Ionicons name="lock-closed-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
                            <TextInput
                                style={styles.input}
                                placeholder="Password"
                                placeholderTextColor={COLORS.textLight}
                                secureTextEntry={!showPassword}
                                value={password}
                                onChangeText={setPassword}
                                returnKeyType="done"
                                onSubmitEditing={handleLogin}
                            />
                            <TouchableOpacity
                                onPress={() => setShowPassword(!showPassword)}
                                style={styles.eyeBtn}
                            >
                                <Ionicons
                                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                                    size={20}
                                    color={COLORS.textSecondary}
                                />
                            </TouchableOpacity>
                        </View>

                        {/* Login Button */}
                        <TouchableOpacity
                            style={[
                                styles.button,
                                (!username.trim() || !password.trim()) && styles.buttonDisabled,
                            ]}
                            onPress={handleLogin}
                            disabled={loading}
                            activeOpacity={0.8}
                        >
                            {loading ? (
                                <ActivityIndicator color={COLORS.white} />
                            ) : (
                                <>
                                    <Text style={styles.buttonText}>Sign In</Text>
                                    <Ionicons name="arrow-forward" size={20} color={COLORS.white} />
                                </>
                            )}
                        </TouchableOpacity>

                        {/* Demo Credentials */}
                        <View style={styles.demoBox}>
                            <Text style={styles.demoTitle}>💡 Demo Credentials</Text>
                            <Text style={styles.demoText}>Ward Member: ward1 / ward123</Text>
                            <Text style={styles.demoText}>Chairman: chairman / chair123</Text>
                        </View>

                        {/* Switch to User */}
                        <TouchableOpacity style={styles.switchLink} onPress={onSwitchToUser}>
                            <Ionicons name="phone-portrait-outline" size={16} color={COLORS.primary} />
                            <Text style={styles.switchText}>Switch to Citizen App</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#1A237E',
    },
    keyboardView: {
        flex: 1,
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        paddingHorizontal: 24,
    },
    headerSection: {
        alignItems: 'center',
        marginBottom: 32,
    },
    iconCircle: {
        width: 88,
        height: 88,
        borderRadius: 44,
        backgroundColor: 'rgba(255,255,255,0.15)',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
    },
    appTitle: {
        fontSize: 28,
        fontWeight: '800',
        color: COLORS.white,
        letterSpacing: 0.5,
    },
    appSubtitle: {
        fontSize: 14,
        color: 'rgba(255,255,255,0.7)',
        marginTop: 6,
    },
    card: {
        backgroundColor: COLORS.white,
        borderRadius: 20,
        padding: 28,
        ...SHADOWS.large,
    },
    cardTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: COLORS.text,
        marginBottom: 4,
    },
    cardSubtitle: {
        fontSize: 14,
        color: COLORS.textSecondary,
        marginBottom: 24,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1.5,
        borderColor: COLORS.border,
        borderRadius: 12,
        marginBottom: 14,
        paddingHorizontal: 14,
    },
    inputIcon: {
        marginRight: 10,
    },
    input: {
        flex: 1,
        paddingVertical: 14,
        fontSize: 15,
        color: COLORS.text,
    },
    eyeBtn: {
        padding: 4,
    },
    button: {
        backgroundColor: '#1A237E',
        borderRadius: 12,
        paddingVertical: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        marginTop: 6,
    },
    buttonDisabled: {
        opacity: 0.5,
    },
    buttonText: {
        color: COLORS.white,
        fontSize: 16,
        fontWeight: '700',
    },
    demoBox: {
        backgroundColor: '#F5F5FF',
        borderRadius: 10,
        padding: 14,
        marginTop: 20,
        borderWidth: 1,
        borderColor: '#E8E8FF',
    },
    demoTitle: {
        fontSize: 13,
        fontWeight: '700',
        color: '#1A237E',
        marginBottom: 6,
    },
    demoText: {
        fontSize: 12,
        color: COLORS.textSecondary,
        lineHeight: 18,
        fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
    },
    switchLink: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 18,
        gap: 6,
    },
    switchText: {
        color: COLORS.primary,
        fontSize: 14,
        fontWeight: '600',
    },
});
