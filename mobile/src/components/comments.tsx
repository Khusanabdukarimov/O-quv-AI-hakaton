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

  const ink = dark ? '#fff' : C.ink;
  return (
    <View style={{ gap: 14 }}>
      <View style={s.row}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={user ? 'Izoh yozing…' : 'Izoh yozish uchun kiring'}
          placeholderTextColor={C.mut}
          style={[s.input, { color: ink }]}
          maxLength={500}
          onSubmitEditing={() => text.trim() && send()}
          returnKeyType="send"
        />
        <Button title="Yuborish" small onPress={send} disabled={busy || (!!user && !text.trim())} />
      </View>
      {loading && !data ? <Text style={T.mut}>Yuklanmoqda…</Text> : null}
      {data && data.items.length === 0 ? <Empty>Hali izoh yo'q. Birinchi bo'ling!</Empty> : null}
      {data?.items.map((c) => (
        <View key={c.id} style={s.item}>
          <Avatar user={c.author} size={32} />
          <View style={{ flex: 1 }}>
            <Text style={[T.name, { fontSize: 14, color: ink }]}>
              {c.author.full_name} <Text style={T.mut}>· {ago(c.created_at)}</Text>
            </Text>
            <Text style={[T.body, { color: ink }]}>{c.text}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: { flex: 1, borderWidth: 1, borderColor: C.line, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15 },
  item: { flexDirection: 'row', gap: 10 },
});
