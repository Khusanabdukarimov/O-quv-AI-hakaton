import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';

import { api, Post } from '@/api';
import { useAuth } from '@/auth';
import { PostCard } from '@/components/post-card';
import { Avatar, Button, Chips, Empty, ErrorBox, Loading } from '@/components/ui';
import { useLoad } from '@/lib/use-load';
import { C, SUBJECTS } from '@/theme';

const MAX = 400;

export default function FikrlarScreen() {
  const { user } = useAuth();
  const [feed, setFeed] = useState<'all' | 'following'>('all');
  const [subject, setSubject] = useState('Hammasi');
  const { data, setData, error, loading, reload } = useLoad(
    () => api.posts({ feed, subject: subject === 'Hammasi' ? undefined : subject }),
    [feed, subject, user?.username],
  );
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (p: Post) => setData((d) => d && { ...d, items: d.items.map((x) => (x.id === p.id ? p : x)) });

  const publish = async () => {
    setBusy(true);
    try {
      const p = await api.createPost({ text });
      setData((d) => ({ items: [p, ...(d?.items ?? [])], next_cursor: d?.next_cursor ?? '' }));
      setText('');
    } finally {
      setBusy(false);
    }
  };

  const header = (
    <View>
      {user ? (
        <View style={s.compose}>
          <Avatar user={user} />
          <View style={{ flex: 1, gap: 8 }}>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Hamkasblarga qanday metod yoki fikr ulashmoqchisiz?"
              placeholderTextColor={C.mut}
              multiline
              maxLength={MAX}
              style={s.input}
            />
            <View style={s.row}>
              <Text style={[s.cnt, text.length > MAX - 40 && { color: C.danger }]}>{text.length}/{MAX}</Text>
              <Button title="Ulashish" small onPress={publish} disabled={busy || !text.trim()} />
            </View>
          </View>
        </View>
      ) : (
        <Pressable style={s.compose} onPress={() => router.push('/login')}>
          <Text style={{ color: C.mut, flex: 1 }}>Fikr ulashish uchun tizimga kiring →</Text>
        </Pressable>
      )}
      <View style={s.tabs}>
        {(['all', 'following'] as const).map((f) => (
          <Pressable key={f} style={[s.tab, feed === f && s.tabOn]} onPress={() => (f === 'following' && !user ? router.push('/login') : setFeed(f))}>
            <Text style={[s.tabText, feed === f && { color: C.ink, fontWeight: '700' }]}>{f === 'all' ? 'Lenta' : 'Obunalar'}</Text>
          </Pressable>
        ))}
      </View>
      <Chips items={['Hammasi', ...SUBJECTS]} value={subject} onChange={setSubject} />
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <FlatList
        data={data?.items ?? []}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <PostCard post={item} onChange={update} />}
        ListHeaderComponent={header}
        ListEmptyComponent={loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> : <Empty>Bu yerda hali fikr yo'q.</Empty>}
        refreshControl={<RefreshControl refreshing={loading && !!data} onRefresh={reload} tintColor={C.pri} />}
        keyboardShouldPersistTaps="handled"
      />
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  compose: { flexDirection: 'row', gap: 12, padding: 16, backgroundColor: C.card, borderBottomWidth: 1, borderBottomColor: C.line },
  input: { minHeight: 60, fontSize: 16, color: C.ink, textAlignVertical: 'top' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 12 },
  cnt: { color: C.mut, fontSize: 13 },
  tabs: { flexDirection: 'row', backgroundColor: C.card, borderBottomWidth: 1, borderBottomColor: C.line },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 12, borderBottomWidth: 3, borderBottomColor: 'transparent' },
  tabOn: { borderBottomColor: C.pri },
  tabText: { color: C.mut, fontSize: 15 },
});
