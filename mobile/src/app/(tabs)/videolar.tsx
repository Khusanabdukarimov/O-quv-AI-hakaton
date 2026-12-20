import { useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, TextInput, View } from 'react-native';

import { api } from '@/api';
import { Chips, Empty, ErrorBox, Loading } from '@/components/ui';
import { VideoCard } from '@/components/video-row';
import { useLoad } from '@/lib/use-load';
import { C, VIDEO_CATS } from '@/theme';

export default function VideolarScreen() {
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
      data={data?.items ?? []}
      keyExtractor={(v) => v.id}
      renderItem={({ item }) => <VideoCard video={item} />}
      ListHeaderComponent={
        <View style={{ backgroundColor: C.card, marginBottom: 12, borderBottomWidth: 1, borderBottomColor: C.line }}>
          <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
            <TextInput value={q} onChangeText={setQ} placeholder="🔍  Videolarni qidirish" placeholderTextColor={C.mut} style={s.search} returnKeyType="search" />
          </View>
          <Chips items={['Hammasi', ...VIDEO_CATS]} value={cat} onChange={setCat} />
        </View>
      }
      ListEmptyComponent={loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> : <Empty>Hech narsa topilmadi.</Empty>}
      refreshControl={<RefreshControl refreshing={loading && !!data} onRefresh={reload} tintColor={C.pri} />}
      keyboardShouldPersistTaps="handled"
    />
  );
}

const s = StyleSheet.create({
  search: { borderWidth: 1, borderColor: C.line, backgroundColor: C.bg, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10, fontSize: 15, color: C.ink },
});
