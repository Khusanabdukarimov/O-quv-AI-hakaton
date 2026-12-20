import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AuthProvider } from '@/auth';
import { C } from '@/theme';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerTintColor: C.text,
            headerTitleStyle: { color: C.text, fontWeight: '600', fontSize: 16 },
            headerStyle: { backgroundColor: C.bg },
            headerShadowVisible: false,
            contentStyle: { backgroundColor: C.bg },
            headerBackTitle: 'Orqaga',
          }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="user/[username]" options={{ title: 'Profil' }} />
          <Stack.Screen name="post/[id]" options={{ title: 'Fikr' }} />
          <Stack.Screen name="video/[id]" options={{ title: '' }} />
          <Stack.Screen name="ai" options={{ title: 'AI' }} />
          <Stack.Screen name="ai-video" options={{ title: 'AI video dars' }} />
          <Stack.Screen name="login" options={{ title: 'Kirish', presentation: 'formSheet', sheetGrabberVisible: true, sheetAllowedDetents: [0.9] }} />
        </Stack>
      </AuthProvider>
    </GestureHandlerRootView>
  );
}
