import React, { useState, useRef } from 'react';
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
    Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { COLORS, SHADOWS } from '../lib/theme';
import { requestOtp, verifyOtpAndLogin } from '../lib/storage';
import type { User } from '../lib/storage';

const { width } = Dimensions.get('window');

interface Props {
    onLogin: (user: User) => void;
    onSwitchToAdmin: () => void;
}

export default function LoginScreen({ onLogin, onSwitchToAdmin }: Props) {
    const [phone, setPhone] = useState('');
    const [otp, setOtp] = useState('');
    const [step, setStep] = useState<'phone' | 'otp'>('phone');
    const [loading, setLoading] = useState(false);
    const otpRef = useRef<TextInput>(null);

    const handleSendOtp = async () => {
        if (phone.length < 10) {
            Alert.alert('Invalid Number', 'Please enter a valid 10-digit phone number.');
            return;
        }
        setLoading(true);
        try {
            await requestOtp(phone);
            setStep('otp');
            setTimeout(() => otpRef.current?.focus(), 300);
            Alert.alert('OTP Sent', `OTP sent to +91 ${phone}`);
        } catch (e: any) {
            Alert.alert('OTP Failed', e?.message || 'Failed to send OTP. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOtp = async () => {
        if (otp.length < 4) {
            Alert.alert('Invalid OTP', 'Please enter the 4-digit OTP.');
            return;
        }
        setLoading(true);
        try {
            const user = await verifyOtpAndLogin(phone, otp);
            onLogin(user);
        } catch (e) {
            Alert.alert('Error', 'OTP verification failed. Please try again.');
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
                    {/* Header Illustration */}
                    <View style={styles.headerSection}>
                        <View style={styles.iconCircle}>
                            <MaterialIcons name="location-city" size={48} color={COLORS.white} />
                        </View>
                        <Text style={styles.appTitle}>Town Complaints</Text>
                        <Text style={styles.appSubtitle}>Report issues in your town easily</Text>
                    </View>

                    {/* Form Card */}
                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>
                            {step === 'phone' ? 'Login with Phone' : 'Verify OTP'}
                        </Text>
                        <Text style={styles.cardSubtitle}>
                            {step === 'phone'
                                ? 'Enter your phone number to get started'
                                : `We sent a code to +91 ${phone}`}
                        </Text>

                        {step === 'phone' ? (
                            <View style={styles.inputContainer}>
                                <View style={styles.prefixBox}>
                                    <Text style={styles.prefixText}>+91</Text>
                                </View>
                                <TextInput
                                    style={styles.phoneInput}
                                    placeholder="Enter phone number"
                                    placeholderTextColor={COLORS.textLight}
                                    keyboardType="phone-pad"
                                    maxLength={10}
                                    value={phone}
                                    onChangeText={setPhone}
                                    returnKeyType="done"
                                    onSubmitEditing={handleSendOtp}
                                />
                            </View>
                        ) : (
                            <View style={styles.otpContainer}>
                                <Ionicons name="lock-closed-outline" size={20} color={COLORS.textSecondary} />
                                <TextInput
                                    ref={otpRef}
                                    style={styles.otpInput}
                                    placeholder="Enter 4-digit OTP"
                                    placeholderTextColor={COLORS.textLight}
                                    keyboardType="number-pad"
                                    maxLength={4}
                                    value={otp}
                                    onChangeText={setOtp}
                                    returnKeyType="done"
                                    onSubmitEditing={handleVerifyOtp}
                                />
                            </View>
                        )}

                        <TouchableOpacity
                            style={[
                                styles.button,
                                (step === 'phone' && phone.length < 10) ||
                                    (step === 'otp' && otp.length < 4)
                                    ? styles.buttonDisabled
                                    : null,
                            ]}
                            onPress={step === 'phone' ? handleSendOtp : handleVerifyOtp}
                            disabled={loading}
                            activeOpacity={0.8}
                        >
                            {loading ? (
                                <ActivityIndicator color={COLORS.white} />
                            ) : (
                                <>
                                    <Text style={styles.buttonText}>
                                        {step === 'phone' ? 'Send OTP' : 'Verify & Login'}
                                    </Text>
                                    <Ionicons name="arrow-forward" size={20} color={COLORS.white} />
                                </>
                            )}
                        </TouchableOpacity>

                        {step === 'otp' && (
                            <TouchableOpacity
                                style={styles.backLink}
                                onPress={() => {
                                    setStep('phone');
                                    setOtp('');
                                }}
                            >
                                <Ionicons name="arrow-back" size={16} color={COLORS.primary} />
                                <Text style={styles.backLinkText}>Change phone number</Text>
                            </TouchableOpacity>
                        )}

                        {/* Admin Switch */}
                        <TouchableOpacity style={styles.adminLink} onPress={onSwitchToAdmin}>
                            <MaterialIcons name="admin-panel-settings" size={16} color="#1A237E" />
                            <Text style={styles.adminLinkText}>Admin Login</Text>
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
        backgroundColor: COLORS.primary,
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
        fontSize: 15,
        color: 'rgba(255,255,255,0.75)',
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
        marginBottom: 6,
    },
    cardSubtitle: {
        fontSize: 14,
        color: COLORS.textSecondary,
        marginBottom: 24,
        lineHeight: 20,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1.5,
        borderColor: COLORS.border,
        borderRadius: 12,
        overflow: 'hidden',
        marginBottom: 20,
    },
    prefixBox: {
        paddingHorizontal: 16,
        paddingVertical: 14,
        backgroundColor: COLORS.surfaceAlt,
        borderRightWidth: 1,
        borderRightColor: COLORS.border,
    },
    prefixText: {
        fontSize: 16,
        fontWeight: '600',
        color: COLORS.text,
    },
    phoneInput: {
        flex: 1,
        paddingHorizontal: 16,
        paddingVertical: 14,
        fontSize: 16,
        color: COLORS.text,
        letterSpacing: 1,
    },
    otpContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1.5,
        borderColor: COLORS.border,
        borderRadius: 12,
        paddingHorizontal: 16,
        marginBottom: 20,
    },
    otpInput: {
        flex: 1,
        paddingVertical: 14,
        paddingHorizontal: 12,
        fontSize: 20,
        color: COLORS.text,
        letterSpacing: 8,
        fontWeight: '700',
    },
    button: {
        backgroundColor: COLORS.primary,
        borderRadius: 12,
        paddingVertical: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    buttonDisabled: {
        opacity: 0.5,
    },
    buttonText: {
        color: COLORS.white,
        fontSize: 16,
        fontWeight: '700',
    },
    backLink: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 16,
        gap: 6,
    },
    backLinkText: {
        color: COLORS.primary,
        fontSize: 14,
        fontWeight: '600',
    },
    dummyNote: {
        textAlign: 'center',
        fontSize: 12,
        color: COLORS.textLight,
        marginTop: 12,
        fontStyle: 'italic',
    },
    adminLink: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 20,
        paddingTop: 18,
        borderTopWidth: 1,
        borderTopColor: COLORS.borderLight,
        gap: 6,
    },
    adminLinkText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#1A237E',
    },
});
