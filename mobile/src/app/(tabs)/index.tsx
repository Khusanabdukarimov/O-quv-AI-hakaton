import { BottomTabBarHeightContext } from 'expo-router/tabs';
import { router } from 'expo-router';
import { useContext, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';

import { api, Post } from '@/api';
import { useAuth } from '@/auth';
import { PostCard } from '@/components/post-card';
import { Avatar, Button, Chips, Empty, ErrorBox, Icon, Loading, PressableScale, Segmented, T, tap } from '@/components/ui';
import { useLoad } from '@/lib/use-load';
import { C, SUBJECTS } from '@/theme';

const MAX = 400;
const FEEDS = [['all', 'Hammasi'], ['following', 'Obunalar']] as const;

export default function FikrlarScreen() {
  const tabH = useContext(BottomTabBarHeightContext) ?? 0;
  const { user } = useAuth();
  const [feed, setFeed] = useState<'all' | 'following'>('all');
  const [subject, setSubject] = useState('Barchasi');
  const { data, setData, error, loading, reload } = useLoad(
    () => api.posts({ feed, subject: subject === 'Barchasi' ? undefined : subject }),
    [feed, subject, user?.username],
  );
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (p: Post) => setData((d) => d && { ...d, items: d.items.map((x) => (x.id === p.id ? p : x)) });

  const publish = async () => {
    setBusy(true);
    try {
      const p = await api.createPost({ text });
      tap();
      setData((d) => ({ items: [p, ...(d?.items ?? [])], next_cursor: d?.next_cursor ?? '' }));
      setText('');
    } finally {
      setBusy(false);
    }
  };
  const left = MAX - text.length;

  const header = (
    <View style={{ paddingTop: 16 }}>
      <View style={{ paddingHorizontal: 16, gap: 4, marginBottom: 14 }}>
        <Text style={T.h1}>Fikrlar</Text>
        <PressableScale onPress={() => router.push('/ai')} accessibilityLabel="AI yordamchi" style={{ position: 'absolute', right: 16, top: 0, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, height: 32, borderRadius: 999, backgroundColor: C.accentSoft }}><Icon name="zap" size={14} color={C.accentText} /><Text style={{ color: C.accentText, fontWeight: '600', fontSize: 13 }}>AI</Text></PressableScale>
        <Text style={{ color: C.text2, fontSize: 14 }}>O'qituvchilar tajriba, metod va savollarini ulashadigan joy.</Text>
      </View>
      {user ? (
        <View style={s.compose}>
          <Avatar user={user} size={36} link={false} />
          <View style={{ flex: 1 }}>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Darsingizda nima yangilik?"
              placeholderTextColor={C.text3}
              multiline
              maxLength={MAX}
              style={s.input}
            />
            <View style={s.bar}>
              <Text style={[s.cnt, left < 40 && { color: C.warnText }]}>{left}</Text>
              <Button title="Ulashish" small onPress={publish} disabled={busy || !text.trim()} />
            </View>
          </View>
        </View>
      ) : (
        <PressableScale style={[s.compose, { alignItems: 'center' }]} onPress={() => router.push('/login')}>
          <Text style={{ color: C.text2, flex: 1, fontSize: 14 }}>Fikr ulashish, izoh va like uchun tizimga kiring</Text>
          <Icon name="arrow-right" color={C.text} />
        </PressableScale>
      )}
      <Segmented items={FEEDS} value={feed} onChange={(f) => (f === 'following' && !user ? router.push('/login') : setFeed(f))} style={{ marginHorizontal: 16, marginTop: 18, alignSelf: 'flex-start' }} />
      <Chips items={['Barchasi', ...SUBJECTS]} value={subject} onChange={setSubject} style={{ paddingTop: 12, paddingBottom: 4 }} />
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <FlatList
        contentContainerStyle={{ paddingBottom: tabH + 16 }}
        data={data?.items ?? []}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <PostCard post={item} onChange={update} />}
        ListHeaderComponent={header}
        ListEmptyComponent={loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={reload} /> : <Empty icon="message-circle" title="Hozircha fikr yo'q">{feed === 'following' ? "Ko'proq o'qituvchilarga obuna bo'ling." : "Birinchi bo'lib ulashing."}</Empty>}
        refreshControl={<RefreshControl refreshing={loading && !!data} onRefresh={reload} tintColor={C.text3} />}
        keyboardShouldPersistTaps="handled"
      />
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  compose: { flexDirection: 'row', gap: 12, padding: 14, marginHorizontal: 16, backgroundColor: C.surface, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, borderColor: C.hairlineStrong },
  input: { minHeight: 44, fontSize: 16, color: C.text, textAlignVertical: 'top', paddingTop: 6 },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 12, paddingTop: 10, marginTop: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.hairline },
  cnt: { color: C.text3, fontSize: 12, fontVariant: ['tabular-nums'] },
});
