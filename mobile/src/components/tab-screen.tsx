import { router } from 'expo-router';
import { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/auth';
import { C } from '@/theme';

import { Tap } from './motion';
import { Avatar, Backdrop, Wordmark } from './ui';

/** A light tab screen: pastel backdrop + wordmark bar, both inside the (opaque) scene. */
export function TabScreen({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Backdrop />
      <View style={{ paddingTop: insets.top + 6, paddingHorizontal: 18, paddingBottom: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Wordmark />
        {user ? (
          <Avatar user={user} size={32} />
        ) : (
          <Tap onPress={() => router.push('/login')} style={{ backgroundColor: C.pri, borderRadius: 999, paddingHorizontal: 16, height: 34, justifyContent: 'center' }}>
            <Text style={{ color: '#fff', fontWeight: '600', fontSize: 14 }}>Kirish</Text>
          </Tap>
        )}
      </View>
      <View style={{ flex: 1 }}>{children}</View>
    </View>
  );
}
