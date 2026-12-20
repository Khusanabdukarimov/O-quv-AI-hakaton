import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { AuthProvider } from '@/auth';
import { C } from '@/theme';

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerTintColor: C.pri,
          headerTitleStyle: { color: C.ink, fontWeight: '700' },
          contentStyle: { backgroundColor: C.bg },
          headerBackTitle: 'Orqaga',
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="user/[username]" options={{ title: 'Profil' }} />
        <Stack.Screen name="post/[id]" options={{ title: 'Fikr' }} />
        <Stack.Screen name="video/[id]" options={{ title: 'Video' }} />
        <Stack.Screen name="login" options={{ title: 'Kirish', presentation: 'modal' }} />
      </Stack>
    </AuthProvider>
  );
}
