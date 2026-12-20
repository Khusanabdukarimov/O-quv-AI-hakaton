import { BottomTabBarHeightContext } from 'expo-router/tabs';
import { useContext, useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';

import { api } from '@/api';
import { Chips, Empty, ErrorBox, Icon, Loading, T } from '@/components/ui';
import { VideoCard } from '@/components/video-row';
import { useLoad } from '@/lib/use-load';
import { C, VIDEO_CATS } from '@/theme';

export default function VideolarScreen() {
  const tabH = useContext(BottomTabBarHeightContext) ?? 0;
  const [cat, setCat] = useState('Hammasi');
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);

  const { data, error, loading, reload } = useLoad(
    () => api.videos({ kind: 'long', subject: cat === 'Hammasi' ? undefined : cat, q: debounced || undefined }),
    [cat, debounced],
  );

  return (
    <FlatList
        contentContainerStyle={{ paddingBottom: tabH + 16 }}
      data={data?.items ?? []}
      keyExtractor={(v) => v.id}
      renderItem={({ item }) => <VideoCard video={item} />}
      ListHeaderComponent={
        <View style={{ paddingTop: 16, marginBottom: 12 }}>
          <View style={{ paddingHorizontal: 16, gap: 4, marginBottom: 14 }}>
            <Text style={T.h1}>Videolar</Text>
            <Text style={{ color: C.text2, fontSize: 14 }}>O'qitish metodlari va dars namunalari — to'liq video darslar.</Text>
          </View>
          <View style={s.search}>
            <Icon name="search" size={16} color={C.text3} />
            <TextInput value={q} onChangeText={setQ} placeholder="Metod, mavzu yoki fan…" placeholderTextColor={C.text3} style={s.input} returnKeyType="search" />
          </View>
          <Chips items={['Hammasi', ...VIDEO_CATS]} value={cat} onChange={setCat} style={{ paddingTop: 12 }} />
        </View>
      }
      ListEmptyComponent={loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> : <Empty icon="video" title="Hech narsa topilmadi">Boshqa so'z yoki fan bilan urinib ko'ring.</Empty>}
      refreshControl={<RefreshControl refreshing={loading && !!data} onRefresh={reload} tintColor={C.text3} />}
      keyboardShouldPersistTaps="handled"
    />
  );
}

const s = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 16, height: 42, paddingHorizontal: 12, borderRadius: 12, backgroundColor: C.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: C.hairlineStrong },
  input: { flex: 1, fontSize: 15, color: C.text, height: 42 },
});
