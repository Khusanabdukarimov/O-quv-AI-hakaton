import { router } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';

import { LoginForm } from '@/components/login-form';

export default function LoginScreen() {
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled">
        <LoginForm onDone={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
