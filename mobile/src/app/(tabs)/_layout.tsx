import { Tabs } from 'expo-router';
import { Text } from 'react-native';

import { C } from '@/theme';

const icon = (e: string) => ({ focused }: { focused: boolean }) => (
  <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.55 }}>{e}</Text>
);

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: C.pri,
        tabBarInactiveTintColor: C.mut,
        tabBarStyle: { borderTopColor: C.line },
        headerTitle: () => <Text style={{ color: C.pri, fontWeight: '800', fontSize: 20 }}>OquvAI</Text>,
        headerTitleAlign: 'left',
        headerShadowVisible: false,
        headerStyle: { backgroundColor: C.card, borderBottomWidth: 1, borderBottomColor: C.line },
        sceneStyle: { backgroundColor: C.bg },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Fikrlar', tabBarIcon: icon('💬') }} />
      <Tabs.Screen
        name="shorts"
        options={{ title: 'Shorts', tabBarIcon: icon('🎬'), headerShown: false, tabBarStyle: { backgroundColor: '#000', borderTopColor: '#222' }, tabBarActiveTintColor: '#fff' }}
      />
      <Tabs.Screen name="videolar" options={{ title: 'Videolar', tabBarIcon: icon('▶️') }} />
      <Tabs.Screen name="profil" options={{ title: 'Profil', tabBarIcon: icon('👤') }} />
    </Tabs>
  );
}
