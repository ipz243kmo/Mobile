import React, { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginScreen from './app/auth/login';
import RegisterScreen from './app/auth/register';
import ResetPasswordScreen from './app/auth/reset-password';
import ProfileScreen from './app/app_screens/profile';
function RootNavigator() {
  const { user, loading } = useAuth();
  const [authScreen, setAuthScreen] = useState('login');

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  if (user) {
    return <ProfileScreen />;
  }

  if (authScreen === 'register') {
    return <RegisterScreen onSwitchScreen={setAuthScreen} />;
  }
  if (authScreen === 'reset') {
    return <ResetPasswordScreen onSwitchScreen={setAuthScreen} />;
  }
  return <LoginScreen onSwitchScreen={setAuthScreen} />;
}

export default function App() {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}