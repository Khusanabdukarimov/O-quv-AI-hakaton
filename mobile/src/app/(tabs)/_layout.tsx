import { Tabs } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { USING_MOCK } from '@/api';
import { GlassTabBar } from '@/components/tab-bar';
import { Wordmark } from '@/components/ui';
import { C } from '@/theme';

const Header = () => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
    <Wordmark size={20} />
    {USING_MOCK ? <Text style={s.demo}>Demo</Text> : null}
  </View>
);

/** B (jamoadosh) sarlavhasi va sokin sirtlari + A ning suzuvchi Liquid Glass tab bari. */
export default function TabsLayout() {
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Tabs
        tabBar={(props) => <GlassTabBar {...props} />}
        screenOptions={{
          headerTitle: () => <Header />,
          headerTitleAlign: 'left',
          headerShadowVisible: false,
          headerStyle: { backgroundColor: C.bg, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.hairline },
          sceneStyle: { backgroundColor: C.bg },
        }}>
        <Tabs.Screen name="index" options={{ title: 'Fikrlar' }} />
        <Tabs.Screen name="shorts" options={{ title: 'Shorts', headerShown: false }} />
        <Tabs.Screen name="videolar" options={{ title: 'Videolar' }} />
        <Tabs.Screen name="profil" options={{ title: 'Profil' }} />
      </Tabs>
    </View>
  );
}

const s = StyleSheet.create({
  demo: { fontSize: 11, fontWeight: '600', color: C.warnText, backgroundColor: C.warnBg, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999, overflow: 'hidden' },
});
