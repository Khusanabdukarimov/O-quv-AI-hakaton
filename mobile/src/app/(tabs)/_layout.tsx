import { Feather } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { USING_MOCK } from '@/api';
import { Logo, tick } from '@/components/ui';
import { C } from '@/theme';
import { Text } from 'react-native';

type Name = React.ComponentProps<typeof Feather>['name'];
const icon = (n: Name) => ({ color }: { color: unknown }) => <Feather name={n} size={22} color={color as string} />;

const Header = () => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
    <Logo />
    {USING_MOCK ? <Text style={s.demo}>Demo</Text> : null}
  </View>
);

export default function TabsLayout() {
  return (
    <Tabs
      screenListeners={{ tabPress: () => tick() }}
      screenOptions={{
        tabBarActiveTintColor: C.text,
        tabBarInactiveTintColor: C.text3,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '500' },
        tabBarStyle: { backgroundColor: 'rgba(250,250,249,0.96)', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.hairlineStrong, elevation: 0 },
        headerTitle: () => <Header />,
        headerTitleAlign: 'left',
        headerShadowVisible: false,
        headerStyle: { backgroundColor: C.bg, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.hairline },
        sceneStyle: { backgroundColor: C.bg },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Fikrlar', tabBarIcon: icon('align-left') }} />
      <Tabs.Screen
        name="shorts"
        options={{
          title: 'Shorts', tabBarIcon: icon('smartphone'), headerShown: false,
          tabBarStyle: { backgroundColor: '#000', borderTopColor: 'rgba(255,255,255,0.08)', borderTopWidth: StyleSheet.hairlineWidth },
          tabBarActiveTintColor: '#fff', tabBarInactiveTintColor: 'rgba(255,255,255,0.5)',
        }}
      />
      <Tabs.Screen name="videolar" options={{ title: 'Videolar', tabBarIcon: icon('youtube') }} />
      <Tabs.Screen name="profil" options={{ title: 'Profil', tabBarIcon: icon('user') }} />
    </Tabs>
  );
}

const s = StyleSheet.create({
  demo: { fontSize: 11, fontWeight: '600', color: C.warnText, backgroundColor: C.warnBg, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999, overflow: 'hidden' },
});
