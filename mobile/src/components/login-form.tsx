import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { USING_MOCK } from '@/api';
import { useAuth } from '@/auth';
import { C, SUBJECTS } from '@/theme';

import { LinearGradient } from 'expo-linear-gradient';
import { Button, Chips, Segmented, T } from './ui';

const MODES = [['login', 'Kirish'], ['register', "Ro'yxatdan o'tish"]] as const;

export function LoginForm({ onDone }: { onDone?: () => void }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [subject, setSubject] = useState(SUBJECTS[0]);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [focus, setFocus] = useState<string | null>(null);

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

  const field = (key: string, label: string, props: React.ComponentProps<typeof TextInput>) => (
    <View style={{ gap: 6 }}>
      <Text style={T.label}>{label}</Text>
      <TextInput {...props} placeholderTextColor={C.text3} onFocus={() => setFocus(key)} onBlur={() => setFocus(null)} style={[s.input, focus === key && s.inputFocus]} />
    </View>
  );

  return (
    <View style={{ padding: 20, gap: 16 }}>
      <LinearGradient colors={['#4D6FE8', '#2F4FC7']} style={s.mark}><Text style={{ color: '#fff', fontWeight: '700', fontSize: 18 }}>O</Text></LinearGradient>
      <View style={{ gap: 6 }}>
        <Text style={T.h1}>{mode === 'login' ? 'Qaytganingizdan xursandmiz' : "OquvAI'ga qo'shiling"}</Text>
        <Text style={{ color: C.text2, fontSize: 14 }}>O'qituvchilar hamjamiyati: fikrlar, shorts va to'liq video darslar.</Text>
      </View>
      <Segmented items={MODES} value={mode} onChange={(m) => { setMode(m); setErr(null); }} />
      {mode === 'register' ? field('name', "To'liq ism", { placeholder: 'Ism Familiya', value: fullName, onChangeText: setFullName }) : null}
      {field('user', 'Username', { placeholder: 'masalan: dilnoza', autoCapitalize: 'none', autoCorrect: false, value: username, onChangeText: setUsername })}
      {field('pass', 'Parol', { placeholder: 'Kamida 6 belgi', secureTextEntry: true, value: password, onChangeText: setPassword, onSubmitEditing: submit })}
      {mode === 'register' ? (
        <View style={{ gap: 6 }}>
          <Text style={T.label}>Faningiz</Text>
          <Chips items={SUBJECTS} value={subject} onChange={setSubject} style={{ paddingHorizontal: 0, paddingVertical: 0 }} />
        </View>
      ) : null}
      {err ? <Text style={s.err}>{err}</Text> : null}
      <Button title={busy ? 'Kuting…' : mode === 'login' ? 'Kirish' : "Ro'yxatdan o'tish"} onPress={submit} disabled={busy || !username || !password} />
      <Pressable style={s.hint} onPress={() => { setMode('login'); setUsername('dilnoza'); setPassword('parol123'); }}>
        <Text style={{ color: C.text2, fontSize: 13 }}>
          Sinab ko'rish: <Text style={{ color: C.accentText, fontWeight: '600' }}>dilnoza / parol123</Text>{USING_MOCK ? ' · demo rejim' : ''}
        </Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  mark: { width: 44, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  input: { backgroundColor: C.surface, borderRadius: 12, paddingHorizontal: 14, height: 46, fontSize: 16, color: C.text, borderWidth: 1, borderColor: C.hairlineStrong },
  inputFocus: { borderColor: C.accent },
  err: { color: C.danger, backgroundColor: 'rgba(220,62,66,0.08)', padding: 10, borderRadius: 10, overflow: 'hidden', fontSize: 13 },
  hint: { backgroundColor: C.surface2, padding: 12, borderRadius: 12 },
});
