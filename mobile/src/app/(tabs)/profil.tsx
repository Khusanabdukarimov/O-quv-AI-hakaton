import { useContext } from 'react';
import { BottomTabBarHeightContext } from 'expo-router/tabs';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';

import { useAuth } from '@/auth';
import { LoginForm } from '@/components/login-form';
import { ProfileView } from '@/components/profile-view';
import { Loading } from '@/components/ui';

export default function ProfilScreen() {
  const tabH = useContext(BottomTabBarHeightContext) ?? 0;
  const { user, ready } = useAuth();
  if (!ready) return <Loading />;
  if (user) return <ProfileView username={user.username} own />;
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: tabH + 16 }} keyboardShouldPersistTaps="handled">
        <LoginForm />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
