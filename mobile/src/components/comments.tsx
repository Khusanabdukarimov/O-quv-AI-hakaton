import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { api, Comment } from '@/api';
import { useAuth } from '@/auth';
import { ago } from '@/lib/format';
import { useLoad } from '@/lib/use-load';
import { C } from '@/theme';

import { Avatar, Button, Empty, T } from './ui';

/** Post yoki video izohlari + yozish maydoni. */
export function Comments({ target, id, onAdded, dark }: { target: 'post' | 'video'; id: string; onAdded?: () => void; dark?: boolean }) {
  const { user } = useAuth();
  const { data, setData, loading } = useLoad(() => (target === 'post' ? api.postComments(id) : api.videoComments(id)), [target, id]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  const send = async () => {
    if (!user) return router.push('/login');
    setBusy(true);
    try {
      const c: Comment = target === 'post' ? await api.addPostComment(id, text) : await api.addVideoComment(id, text);
      setData((d) => ({ items: [...(d?.items ?? []), c], next_cursor: d?.next_cursor ?? '' }));
      setText('');
      onAdded?.();
    } finally {
      setBusy(false);
    }
  };

  const ink = dark ? '#EDEDEC' : C.text;
  const mut = dark ? '#7C7A75' : C.text3;
  return (
    <View style={{ gap: 16 }}>
      {loading && !data ? <Text style={[T.mut, { color: mut }]}>Yuklanmoqda…</Text> : null}
      {data && data.items.length === 0 ? <Empty icon="message-circle" title="Hali izoh yo'q">Birinchi bo'lib fikr bildiring.</Empty> : null}
      {data?.items.map((c) => (
        <View key={c.id} style={s.item}>
          <Avatar user={c.author} size={30} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[T.name, { fontSize: 14, color: ink }]}>
              {c.author.full_name} <Text style={[T.mut, { color: mut }]}>· {ago(c.created_at)}</Text>
            </Text>
            <Text style={[T.body, { color: ink, fontSize: 14, lineHeight: 21 }]}>{c.text}</Text>
          </View>
        </View>
      ))}
      <View style={s.row}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={user ? 'Izoh yozing…' : 'Izoh yozish uchun kiring'}
          placeholderTextColor={mut}
          style={[s.input, { color: ink }, dark && { backgroundColor: '#262625' }]}
          maxLength={500}
          onSubmitEditing={() => text.trim() && send()}
          returnKeyType="send"
        />
        <Button title="Yuborish" small onPress={send} kind={dark ? 'accent' : 'primary'} disabled={busy || (!!user && !text.trim())} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: { flex: 1, backgroundColor: C.surface2, borderRadius: 10, paddingHorizontal: 12, height: 38, fontSize: 15 },
  item: { flexDirection: 'row', gap: 10 },
});
