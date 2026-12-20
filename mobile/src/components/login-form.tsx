import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { USING_MOCK } from '@/api';
import { useAuth } from '@/auth';
import { C, SUBJECTS } from '@/theme';

import { Button, Card, Chips, T } from './ui';

export function LoginForm({ onDone }: { onDone?: () => void }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [subject, setSubject] = useState(SUBJECTS[0]);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setErr(null);
    setBusy(true);
    try {
      if (mode === 'login') await login(username, password);
      else await register({ username, password, full_name: fullName, subject, role: 'teacher' });
      onDone?.();
    } catch (e: any) {
      setErr(e?.message ?? 'Xato');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ padding: 16, gap: 14 }}>
      <Text style={T.h1}>{mode === 'login' ? 'OquvAI ga kirish' : "Ro'yxatdan o'tish"}</Text>
      <Text style={T.mut}>O'qituvchilar hamjamiyati: fikrlar, shorts va to'liq videolar.</Text>
      {mode === 'register' ? (
        <TextInput style={s.input} placeholder="Ism familiya" placeholderTextColor={C.mut} value={fullName} onChangeText={setFullName} />
      ) : null}
      <TextInput style={s.input} placeholder="Username" placeholderTextColor={C.mut} autoCapitalize="none" autoCorrect={false} value={username} onChangeText={setUsername} />
      <TextInput style={s.input} placeholder="Parol" placeholderTextColor={C.mut} secureTextEntry value={password} onChangeText={setPassword} onSubmitEditing={submit} />
      {mode === 'register' ? (
        <View>
          <Text style={[T.mut, { marginBottom: -4 }]}>Faningiz</Text>
          <Chips items={SUBJECTS} value={subject} onChange={setSubject} style={{ paddingHorizontal: 0 }} />
        </View>
      ) : null}
      {err ? <Text style={{ color: C.danger }}>{err}</Text> : null}
      <Button title={mode === 'login' ? 'Kirish' : "Ro'yxatdan o'tish"} onPress={submit} disabled={busy || !username || !password} />
      <Pressable onPress={() => setMode(mode === 'login' ? 'register' : 'login')}>
        <Text style={{ color: C.pri, textAlign: 'center', fontWeight: '600' }}>
          {mode === 'login' ? "Hisobingiz yo'qmi? Ro'yxatdan o'ting" : 'Hisobingiz bormi? Kiring'}
        </Text>
      </Pressable>
      <Card style={{ padding: 12, gap: 4 }}>
        <Text style={T.name}>Namuna hisoblar{USING_MOCK ? ' (demo rejim)' : ''}</Text>
        <Text style={T.mut}>dilnoza, bekzod, madina, sardor — parol: parol123</Text>
        <Button small ghost title="Dilnoza sifatida kirish" style={{ marginTop: 6, alignSelf: 'flex-start' }} onPress={() => { setMode('login'); setUsername('dilnoza'); setPassword('parol123'); }} />
      </Card>
    </View>
  );
}

const s = StyleSheet.create({
  input: { borderWidth: 1, borderColor: C.line, backgroundColor: C.card, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: C.ink },
});
