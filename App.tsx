import React, { useState, useEffect, useRef } from 'react';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import FontAwesome from '@expo/vector-icons/FontAwesome';

import LoginScreen from './screens/LoginScreen';
import HomeScreen from './screens/HomeScreen';
import ReportIssueScreen from './screens/ReportIssueScreen';
import MyComplaintsScreen from './screens/MyComplaintsScreen';
import NotificationsScreen from './screens/NotificationsScreen';
import PublicFeedScreen from './screens/PublicFeedScreen';
import ServicesScreen from './screens/ServicesScreen';
import AskAIScreen from './screens/AskAIScreen';
import AdminLoginScreen from './screens/AdminLoginScreen';
import AdminDashboardScreen from './screens/AdminDashboardScreen';
import AdminComplaintDetailScreen from './screens/AdminComplaintDetailScreen';
import AdminAnalyticsScreen from './screens/AdminAnalyticsScreen';
import AdminVendorsScreen from './screens/AdminVendorsScreen';
import AdminRulebookScreen from './screens/AdminRulebookScreen';
import { getCurrentSession, logout, getAdminSession, adminLogout } from './lib/storage';
import { runEscalationCheck } from './lib/notification';
import { COLORS } from './lib/theme';
import type { User, AdminUser, Complaint } from './lib/storage';

const Stack = createNativeStackNavigator();
type AppMode = 'loading' | 'user_login' | 'admin_login' | 'user_app' | 'admin_app';

function AppContent() {
    const [mode, setMode] = useState<AppMode>('loading');
    const [user, setUser] = useState<User | null>(null);
    const [admin, setAdmin] = useState<AdminUser | null>(null);
    const escalationRef = useRef<ReturnType<typeof setInterval> | null>(null);

    useEffect(() => {
        checkSessions();
        escalationRef.current = setInterval(() => {
            runEscalationCheck().then(c => { if (c > 0) console.log(`[Escalation] ${c} complaints escalated`); });
        }, 30000);
        runEscalationCheck();
        return () => { if (escalationRef.current) clearInterval(escalationRef.current); };
    }, []);

    const checkSessions = async () => {
        try {
            const as = await getAdminSession();
            if (as) { setAdmin(as); setMode('admin_app'); return; }
            const us = await getCurrentSession();
            if (us) { setUser(us); setMode('user_app'); return; }
            setMode('user_login');
        } catch { setMode('user_login'); }
    };

    const handleUserLogin = (u: User) => { setUser(u); setMode('user_app'); };
    const handleUserLogout = async () => { await logout(); setUser(null); setMode('user_login'); };
    const handleAdminLogin = (a: AdminUser) => { setAdmin(a); setMode('admin_app'); };
    const handleAdminLogout = async () => { await adminLogout(); setAdmin(null); setMode('admin_login'); };

    if (mode === 'loading') return <View style={st.ls}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
    if (mode === 'user_login') return <LoginScreen onLogin={handleUserLogin} onSwitchToAdmin={() => setMode('admin_login')} />;
    if (mode === 'admin_login') return <AdminLoginScreen onLogin={handleAdminLogin} onSwitchToUser={() => setMode('user_login')} />;

    if (mode === 'admin_app' && admin) {
        return (
            <NavigationContainer>
                <Stack.Navigator screenOptions={{ headerShown: false }}>
                    <Stack.Screen name="AdminDashboard">
                        {(p) => <AdminDashboardScreen {...p} admin={admin} onLogout={handleAdminLogout}
                            onViewComplaint={(c: Complaint) => p.navigation.navigate('AdminComplaintDetail' as never, { complaintId: c.id } as never)}
                            onNavigateVendors={() => p.navigation.navigate('AdminVendors' as never)}
                            onNavigateRulebook={() => p.navigation.navigate('AdminRulebook' as never)}
                            onNavigateAnalytics={() => p.navigation.navigate('AdminAnalytics' as never)} />}
                    </Stack.Screen>
                    <Stack.Screen name="AdminComplaintDetail">
                        {(p) => <AdminComplaintDetailScreen {...p} complaintId={(p.route.params as any)?.complaintId || ''} admin={admin} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="AdminAnalytics">
                        {(p) => <AdminAnalyticsScreen {...p} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="AdminVendors">
                        {(p) => <AdminVendorsScreen {...p} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="AdminRulebook">
                        {(p) => <AdminRulebookScreen {...p} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                </Stack.Navigator>
            </NavigationContainer>
        );
    }

    if (mode === 'user_app' && user) {
        return (
            <NavigationContainer>
                <Stack.Navigator screenOptions={{ headerShown: false }}>
                    <Stack.Screen name="Home">
                        {(p) => <HomeScreen {...p} user={user} onNavigate={(sc: string) => p.navigation.navigate(sc as never)} onLogout={handleUserLogout} />}
                    </Stack.Screen>
                    <Stack.Screen name="ReportIssue">
                        {(p) => <ReportIssueScreen {...p} user={user} onBack={() => p.navigation.goBack()} onSuccess={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="MyComplaints">
                        {(p) => <MyComplaintsScreen {...p} user={user} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="Notifications">
                        {(p) => <NotificationsScreen {...p} userId={user.id} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="PublicFeed">
                        {(p) => <PublicFeedScreen {...p} userId={user.id} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="Services">
                        {(p) => <ServicesScreen {...p} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="AskAI">
                        {(p) => <AskAIScreen {...p} userId={user.id} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                </Stack.Navigator>
            </NavigationContainer>
        );
    }

    return <View style={st.ls}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
}

export default function App() {
    const [fontsLoaded] = useFonts({ ...Ionicons.font, ...MaterialIcons.font, ...FontAwesome.font });
    if (!fontsLoaded) return <View style={st.ls}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
    return <SafeAreaProvider><AppContent /></SafeAreaProvider>;
}

const st = StyleSheet.create({
    ls: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.background },
});
import React, { useState, useEffect, useRef } from 'react';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import FontAwesome from '@expo/vector-icons/FontAwesome';

import LoginScreen from './screens/LoginScreen';
import HomeScreen from './screens/HomeScreen';
import ReportIssueScreen from './screens/ReportIssueScreen';
import MyComplaintsScreen from './screens/MyComplaintsScreen';
import NotificationsScreen from './screens/NotificationsScreen';
import PublicFeedScreen from './screens/PublicFeedScreen';
import ServicesScreen from './screens/ServicesScreen';
import AskAIScreen from './screens/AskAIScreen';
import AdminLoginScreen from './screens/AdminLoginScreen';
import AdminDashboardScreen from './screens/AdminDashboardScreen';
import AdminComplaintDetailScreen from './screens/AdminComplaintDetailScreen';
import AdminAnalyticsScreen from './screens/AdminAnalyticsScreen';
import AdminVendorsScreen from './screens/AdminVendorsScreen';
import AdminRulebookScreen from './screens/AdminRulebookScreen';
import { getCurrentSession, logout, getAdminSession, adminLogout } from './lib/storage';
import { runEscalationCheck } from './lib/notification';
import { COLORS } from './lib/theme';
import type { User, AdminUser, Complaint } from './lib/storage';

const Stack = createNativeStackNavigator();
type AppMode = 'loading' | 'user_login' | 'admin_login' | 'user_app' | 'admin_app';

function AppContent() {
    const [mode, setMode] = useState<AppMode>('loading');
    const [user, setUser] = useState<User | null>(null);
    const [admin, setAdmin] = useState<AdminUser | null>(null);
    const escalationRef = useRef<ReturnType<typeof setInterval> | null>(null);

    useEffect(() => {
        checkSessions();
        escalationRef.current = setInterval(() => {
            runEscalationCheck().then(c => { if (c > 0) console.log(`[Escalation] ${c} complaints escalated`); });
        }, 30000);
        runEscalationCheck();
        return () => { if (escalationRef.current) clearInterval(escalationRef.current); };
    }, []);

    const checkSessions = async () => {
        try {
            const as = await getAdminSession();
            if (as) { setAdmin(as); setMode('admin_app'); return; }
            const us = await getCurrentSession();
            if (us) { setUser(us); setMode('user_app'); return; }
            setMode('user_login');
        } catch { setMode('user_login'); }
    };

    const handleUserLogin = (u: User) => { setUser(u); setMode('user_app'); };
    const handleUserLogout = async () => { await logout(); setUser(null); setMode('user_login'); };
    const handleAdminLogin = (a: AdminUser) => { setAdmin(a); setMode('admin_app'); };
    const handleAdminLogout = async () => { await adminLogout(); setAdmin(null); setMode('admin_login'); };

    if (mode === 'loading') return <View style={st.ls}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
    if (mode === 'user_login') return <LoginScreen onLogin={handleUserLogin} onSwitchToAdmin={() => setMode('admin_login')} />;
    if (mode === 'admin_login') return <AdminLoginScreen onLogin={handleAdminLogin} onSwitchToUser={() => setMode('user_login')} />;

    if (mode === 'admin_app' && admin) {
        return (
            <NavigationContainer>
                <Stack.Navigator screenOptions={{ headerShown: false }}>
                    <Stack.Screen name="AdminDashboard">
                        {(p) => <AdminDashboardScreen {...p} admin={admin} onLogout={handleAdminLogout}
                            onViewComplaint={(c: Complaint) => p.navigation.navigate('AdminComplaintDetail' as never, { complaintId: c.id } as never)}
                            onNavigateVendors={() => p.navigation.navigate('AdminVendors' as never)}
                            onNavigateRulebook={() => p.navigation.navigate('AdminRulebook' as never)}
                            onNavigateAnalytics={() => p.navigation.navigate('AdminAnalytics' as never)} />}
                    </Stack.Screen>
                    <Stack.Screen name="AdminComplaintDetail">
                        {(p) => <AdminComplaintDetailScreen {...p} complaintId={(p.route.params as any)?.complaintId || ''} admin={admin} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="AdminAnalytics">
                        {(p) => <AdminAnalyticsScreen {...p} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="AdminVendors">
                        {(p) => <AdminVendorsScreen {...p} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="AdminRulebook">
                        {(p) => <AdminRulebookScreen {...p} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                </Stack.Navigator>
            </NavigationContainer>
        );
    }

    if (mode === 'user_app' && user) {
        return (
            <NavigationContainer>
                <Stack.Navigator screenOptions={{ headerShown: false }}>
                    <Stack.Screen name="Home">
                        {(p) => <HomeScreen {...p} user={user} onNavigate={(sc: string) => p.navigation.navigate(sc as never)} onLogout={handleUserLogout} />}
                    </Stack.Screen>
                    <Stack.Screen name="ReportIssue">
                        {(p) => <ReportIssueScreen {...p} user={user} onBack={() => p.navigation.goBack()} onSuccess={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="MyComplaints">
                        {(p) => <MyComplaintsScreen {...p} user={user} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="Notifications">
                        {(p) => <NotificationsScreen {...p} userId={user.id} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="PublicFeed">
                        {(p) => <PublicFeedScreen {...p} userId={user.id} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="Services">
                        {(p) => <ServicesScreen {...p} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="AskAI">
                        {(p) => <AskAIScreen {...p} userId={user.id} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                </Stack.Navigator>
            </NavigationContainer>
        );
    }

    return <View style={st.ls}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
}

export default function App() {
    const [fontsLoaded] = useFonts({ ...Ionicons.font, ...MaterialIcons.font, ...FontAwesome.font });
    if (!fontsLoaded) return <View style={st.ls}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
    return <SafeAreaProvider><AppContent /></SafeAreaProvider>;
}

const st = StyleSheet.create({
    ls: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.background },
});
import React, { useState, useEffect, useRef } from 'react';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import FontAwesome from '@expo/vector-icons/FontAwesome';

import LoginScreen from './screens/LoginScreen';
import HomeScreen from './screens/HomeScreen';
import ReportIssueScreen from './screens/ReportIssueScreen';
import MyComplaintsScreen from './screens/MyComplaintsScreen';
import NotificationsScreen from './screens/NotificationsScreen';
import PublicFeedScreen from './screens/PublicFeedScreen';
import ServicesScreen from './screens/ServicesScreen';
import AskAIScreen from './screens/AskAIScreen';
import AdminLoginScreen from './screens/AdminLoginScreen';
import AdminDashboardScreen from './screens/AdminDashboardScreen';
import AdminComplaintDetailScreen from './screens/AdminComplaintDetailScreen';
import AdminAnalyticsScreen from './screens/AdminAnalyticsScreen';
import AdminVendorsScreen from './screens/AdminVendorsScreen';
import AdminRulebookScreen from './screens/AdminRulebookScreen';
import { getCurrentSession, logout, getAdminSession, adminLogout } from './lib/storage';
import { runEscalationCheck } from './lib/notification';
import { COLORS } from './lib/theme';
import type { User, AdminUser, Complaint } from './lib/storage';

const Stack = createNativeStackNavigator();
type AppMode = 'loading' | 'user_login' | 'admin_login' | 'user_app' | 'admin_app';

function AppContent() {
    const [mode, setMode] = useState<AppMode>('loading');
    const [user, setUser] = useState<User | null>(null);
    const [admin, setAdmin] = useState<AdminUser | null>(null);
    const escalationRef = useRef<ReturnType<typeof setInterval> | null>(null);

    useEffect(() => {
        checkSessions();
        escalationRef.current = setInterval(() => {
            runEscalationCheck().then(c => { if (c > 0) console.log(`[Escalation] ${c} complaints escalated`); });
        }, 30000);
        runEscalationCheck();
        return () => { if (escalationRef.current) clearInterval(escalationRef.current); };
    }, []);

    const checkSessions = async () => {
        try {
            const as = await getAdminSession();
            if (as) { setAdmin(as); setMode('admin_app'); return; }
            const us = await getCurrentSession();
            if (us) { setUser(us); setMode('user_app'); return; }
            setMode('user_login');
        } catch { setMode('user_login'); }
    };

    const handleUserLogin = (u: User) => { setUser(u); setMode('user_app'); };
    const handleUserLogout = async () => { await logout(); setUser(null); setMode('user_login'); };
    const handleAdminLogin = (a: AdminUser) => { setAdmin(a); setMode('admin_app'); };
    const handleAdminLogout = async () => { await adminLogout(); setAdmin(null); setMode('admin_login'); };

    if (mode === 'loading') return <View style={st.ls}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
    if (mode === 'user_login') return <LoginScreen onLogin={handleUserLogin} onSwitchToAdmin={() => setMode('admin_login')} />;
    if (mode === 'admin_login') return <AdminLoginScreen onLogin={handleAdminLogin} onSwitchToUser={() => setMode('user_login')} />;

    if (mode === 'admin_app' && admin) {
        return (
            <NavigationContainer>
                <Stack.Navigator screenOptions={{ headerShown: false }}>
                    <Stack.Screen name="AdminDashboard">
                        {(p) => <AdminDashboardScreen {...p} admin={admin} onLogout={handleAdminLogout}
                            onViewComplaint={(c: Complaint) => p.navigation.navigate('AdminComplaintDetail' as never, { complaintId: c.id } as never)}
                            onNavigateVendors={() => p.navigation.navigate('AdminVendors' as never)}
                            onNavigateRulebook={() => p.navigation.navigate('AdminRulebook' as never)}
                            onNavigateAnalytics={() => p.navigation.navigate('AdminAnalytics' as never)} />}
                    </Stack.Screen>
                    <Stack.Screen name="AdminComplaintDetail">
                        {(p) => <AdminComplaintDetailScreen {...p} complaintId={(p.route.params as any)?.complaintId || ''} admin={admin} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="AdminAnalytics">
                        {(p) => <AdminAnalyticsScreen {...p} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="AdminVendors">
                        {(p) => <AdminVendorsScreen {...p} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="AdminRulebook">
                        {(p) => <AdminRulebookScreen {...p} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                </Stack.Navigator>
            </NavigationContainer>
        );
    }

    if (mode === 'user_app' && user) {
        return (
            <NavigationContainer>
                <Stack.Navigator screenOptions={{ headerShown: false }}>
                    <Stack.Screen name="Home">
                        {(p) => <HomeScreen {...p} user={user} onNavigate={(sc: string) => p.navigation.navigate(sc as never)} onLogout={handleUserLogout} />}
                    </Stack.Screen>
                    <Stack.Screen name="ReportIssue">
                        {(p) => <ReportIssueScreen {...p} user={user} onBack={() => p.navigation.goBack()} onSuccess={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="MyComplaints">
                        {(p) => <MyComplaintsScreen {...p} user={user} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="Notifications">
                        {(p) => <NotificationsScreen {...p} userId={user.id} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="PublicFeed">
                        {(p) => <PublicFeedScreen {...p} userId={user.id} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="Services">
                        {(p) => <ServicesScreen {...p} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="AskAI">
                        {(p) => <AskAIScreen {...p} userId={user.id} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                </Stack.Navigator>
            </NavigationContainer>
        );
    }

    return <View style={st.ls}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
}

export default function App() {
    const [fontsLoaded] = useFonts({ ...Ionicons.font, ...MaterialIcons.font, ...FontAwesome.font });
    if (!fontsLoaded) return <View style={st.ls}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
    return <SafeAreaProvider><AppContent /></SafeAreaProvider>;
}

const st = StyleSheet.create({
    ls: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.background },
});
import React, { useState, useEffect, useRef } from 'react';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import FontAwesome from '@expo/vector-icons/FontAwesome';

import LoginScreen from './screens/LoginScreen';
import HomeScreen from './screens/HomeScreen';
import ReportIssueScreen from './screens/ReportIssueScreen';
import MyComplaintsScreen from './screens/MyComplaintsScreen';
import NotificationsScreen from './screens/NotificationsScreen';
import PublicFeedScreen from './screens/PublicFeedScreen';
import ServicesScreen from './screens/ServicesScreen';
import AskAIScreen from './screens/AskAIScreen';
import AdminLoginScreen from './screens/AdminLoginScreen';
import AdminDashboardScreen from './screens/AdminDashboardScreen';
import AdminComplaintDetailScreen from './screens/AdminComplaintDetailScreen';
import AdminAnalyticsScreen from './screens/AdminAnalyticsScreen';
import AdminVendorsScreen from './screens/AdminVendorsScreen';
import AdminRulebookScreen from './screens/AdminRulebookScreen';
import { getCurrentSession, logout, getAdminSession, adminLogout } from './lib/storage';
import { runEscalationCheck } from './lib/notification';
import { COLORS } from './lib/theme';
import type { User, AdminUser, Complaint } from './lib/storage';

const Stack = createNativeStackNavigator();
type AppMode = 'loading' | 'user_login' | 'admin_login' | 'user_app' | 'admin_app';

function AppContent() {
    const [mode, setMode] = useState<AppMode>('loading');
    const [user, setUser] = useState<User | null>(null);
    const [admin, setAdmin] = useState<AdminUser | null>(null);
    const escalationRef = useRef<ReturnType<typeof setInterval> | null>(null);

    useEffect(() => {
        checkSessions();
        escalationRef.current = setInterval(() => {
            runEscalationCheck().then(c => { if (c > 0) console.log(`[Escalation] ${c} complaints escalated`); });
        }, 30000);
        runEscalationCheck();
        return () => { if (escalationRef.current) clearInterval(escalationRef.current); };
    }, []);

    const checkSessions = async () => {
        try {
            const as = await getAdminSession();
            if (as) { setAdmin(as); setMode('admin_app'); return; }
            const us = await getCurrentSession();
            if (us) { setUser(us); setMode('user_app'); return; }
            setMode('user_login');
        } catch { setMode('user_login'); }
    };

    const handleUserLogin = (u: User) => { setUser(u); setMode('user_app'); };
    const handleUserLogout = async () => { await logout(); setUser(null); setMode('user_login'); };
    const handleAdminLogin = (a: AdminUser) => { setAdmin(a); setMode('admin_app'); };
    const handleAdminLogout = async () => { await adminLogout(); setAdmin(null); setMode('admin_login'); };

    if (mode === 'loading') return <View style={st.ls}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
    if (mode === 'user_login') return <LoginScreen onLogin={handleUserLogin} onSwitchToAdmin={() => setMode('admin_login')} />;
    if (mode === 'admin_login') return <AdminLoginScreen onLogin={handleAdminLogin} onSwitchToUser={() => setMode('user_login')} />;

    if (mode === 'admin_app' && admin) {
        return (
            <NavigationContainer>
                <Stack.Navigator screenOptions={{ headerShown: false }}>
                    <Stack.Screen name="AdminDashboard">
                        {(p) => <AdminDashboardScreen {...p} admin={admin} onLogout={handleAdminLogout}
                            onViewComplaint={(c: Complaint) => p.navigation.navigate('AdminComplaintDetail' as never, { complaintId: c.id } as never)}
                            onNavigateVendors={() => p.navigation.navigate('AdminVendors' as never)}
                            onNavigateRulebook={() => p.navigation.navigate('AdminRulebook' as never)}
                            onNavigateAnalytics={() => p.navigation.navigate('AdminAnalytics' as never)} />}
                    </Stack.Screen>
                    <Stack.Screen name="AdminComplaintDetail">
                        {(p) => <AdminComplaintDetailScreen {...p} complaintId={(p.route.params as any)?.complaintId || ''} admin={admin} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="AdminAnalytics">
                        {(p) => <AdminAnalyticsScreen {...p} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="AdminVendors">
                        {(p) => <AdminVendorsScreen {...p} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="AdminRulebook">
                        {(p) => <AdminRulebookScreen {...p} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                </Stack.Navigator>
            </NavigationContainer>
        );
    }

    if (mode === 'user_app' && user) {
        return (
            <NavigationContainer>
                <Stack.Navigator screenOptions={{ headerShown: false }}>
                    <Stack.Screen name="Home">
                        {(p) => <HomeScreen {...p} user={user} onNavigate={(sc: string) => p.navigation.navigate(sc as never)} onLogout={handleUserLogout} />}
                    </Stack.Screen>
                    <Stack.Screen name="ReportIssue">
                        {(p) => <ReportIssueScreen {...p} user={user} onBack={() => p.navigation.goBack()} onSuccess={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="MyComplaints">
                        {(p) => <MyComplaintsScreen {...p} user={user} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="Notifications">
                        {(p) => <NotificationsScreen {...p} userId={user.id} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="PublicFeed">
                        {(p) => <PublicFeedScreen {...p} userId={user.id} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="Services">
                        {(p) => <ServicesScreen {...p} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="AskAI">
                        {(p) => <AskAIScreen {...p} userId={user.id} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                </Stack.Navigator>
            </NavigationContainer>
        );
    }

    return <View style={st.ls}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
}

export default function App() {
    const [fontsLoaded] = useFonts({ ...Ionicons.font, ...MaterialIcons.font, ...FontAwesome.font });
    if (!fontsLoaded) return <View style={st.ls}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
    return <SafeAreaProvider><AppContent /></SafeAreaProvider>;
}

const st = StyleSheet.create({
    ls: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.background },
});
import React, { useState, useEffect, useRef } from 'react';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import FontAwesome from '@expo/vector-icons/FontAwesome';

import LoginScreen from './screens/LoginScreen';
import HomeScreen from './screens/HomeScreen';
import ReportIssueScreen from './screens/ReportIssueScreen';
import MyComplaintsScreen from './screens/MyComplaintsScreen';
import NotificationsScreen from './screens/NotificationsScreen';
import PublicFeedScreen from './screens/PublicFeedScreen';
import ServicesScreen from './screens/ServicesScreen';
import AskAIScreen from './screens/AskAIScreen';
import AdminLoginScreen from './screens/AdminLoginScreen';
import AdminDashboardScreen from './screens/AdminDashboardScreen';
import AdminComplaintDetailScreen from './screens/AdminComplaintDetailScreen';
import AdminAnalyticsScreen from './screens/AdminAnalyticsScreen';
import AdminVendorsScreen from './screens/AdminVendorsScreen';
import AdminRulebookScreen from './screens/AdminRulebookScreen';
import { getCurrentSession, logout, getAdminSession, adminLogout } from './lib/storage';
import { runEscalationCheck } from './lib/notification';
import { COLORS } from './lib/theme';
import type { User, AdminUser, Complaint } from './lib/storage';

const Stack = createNativeStackNavigator();
type AppMode = 'loading' | 'user_login' | 'admin_login' | 'user_app' | 'admin_app';

function AppContent() {
    const [mode, setMode] = useState<AppMode>('loading');
    const [user, setUser] = useState<User | null>(null);
    const [admin, setAdmin] = useState<AdminUser | null>(null);
    const escalationRef = useRef<ReturnType<typeof setInterval> | null>(null);

    useEffect(() => {
        checkSessions();
        escalationRef.current = setInterval(() => {
            runEscalationCheck().then(c => { if (c > 0) console.log(`[Escalation] ${c} complaints escalated`); });
        }, 30000);
        runEscalationCheck();
        return () => { if (escalationRef.current) clearInterval(escalationRef.current); };
    }, []);

    const checkSessions = async () => {
        try {
            const as = await getAdminSession();
            if (as) { setAdmin(as); setMode('admin_app'); return; }
            const us = await getCurrentSession();
            if (us) { setUser(us); setMode('user_app'); return; }
            setMode('user_login');
        } catch { setMode('user_login'); }
    };

    const handleUserLogin = (u: User) => { setUser(u); setMode('user_app'); };
    const handleUserLogout = async () => { await logout(); setUser(null); setMode('user_login'); };
    const handleAdminLogin = (a: AdminUser) => { setAdmin(a); setMode('admin_app'); };
    const handleAdminLogout = async () => { await adminLogout(); setAdmin(null); setMode('admin_login'); };

    if (mode === 'loading') return <View style={st.ls}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
    if (mode === 'user_login') return <LoginScreen onLogin={handleUserLogin} onSwitchToAdmin={() => setMode('admin_login')} />;
    if (mode === 'admin_login') return <AdminLoginScreen onLogin={handleAdminLogin} onSwitchToUser={() => setMode('user_login')} />;

    if (mode === 'admin_app' && admin) {
        return (
            <NavigationContainer>
                <Stack.Navigator screenOptions={{ headerShown: false }}>
                    <Stack.Screen name="AdminDashboard">
                        {(p) => <AdminDashboardScreen {...p} admin={admin} onLogout={handleAdminLogout}
                            onViewComplaint={(c: Complaint) => p.navigation.navigate('AdminComplaintDetail' as never, { complaintId: c.id } as never)}
                            onNavigateVendors={() => p.navigation.navigate('AdminVendors' as never)}
                            onNavigateRulebook={() => p.navigation.navigate('AdminRulebook' as never)}
                            onNavigateAnalytics={() => p.navigation.navigate('AdminAnalytics' as never)} />}
                    </Stack.Screen>
                    <Stack.Screen name="AdminComplaintDetail">
                        {(p) => <AdminComplaintDetailScreen {...p} complaintId={(p.route.params as any)?.complaintId || ''} admin={admin} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="AdminAnalytics">
                        {(p) => <AdminAnalyticsScreen {...p} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="AdminVendors">
                        {(p) => <AdminVendorsScreen {...p} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="AdminRulebook">
                        {(p) => <AdminRulebookScreen {...p} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                </Stack.Navigator>
            </NavigationContainer>
        );
    }

    if (mode === 'user_app' && user) {
        return (
            <NavigationContainer>
                <Stack.Navigator screenOptions={{ headerShown: false }}>
                    <Stack.Screen name="Home">
                        {(p) => <HomeScreen {...p} user={user} onNavigate={(sc: string) => p.navigation.navigate(sc as never)} onLogout={handleUserLogout} />}
                    </Stack.Screen>
                    <Stack.Screen name="ReportIssue">
                        {(p) => <ReportIssueScreen {...p} user={user} onBack={() => p.navigation.goBack()} onSuccess={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="MyComplaints">
                        {(p) => <MyComplaintsScreen {...p} user={user} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="Notifications">
                        {(p) => <NotificationsScreen {...p} userId={user.id} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="PublicFeed">
                        {(p) => <PublicFeedScreen {...p} userId={user.id} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="Services">
                        {(p) => <ServicesScreen {...p} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                    <Stack.Screen name="AskAI">
                        {(p) => <AskAIScreen {...p} userId={user.id} onBack={() => p.navigation.goBack()} />}
                    </Stack.Screen>
                </Stack.Navigator>
            </NavigationContainer>
        );
    }

    return <View style={st.ls}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
}

export default function App() {
    const [fontsLoaded] = useFonts({ ...Ionicons.font, ...MaterialIcons.font, ...FontAwesome.font });
    if (!fontsLoaded) return <View style={st.ls}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
    return <SafeAreaProvider><AppContent /></SafeAreaProvider>;
}

const st = StyleSheet.create({
    ls: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.background },
});
