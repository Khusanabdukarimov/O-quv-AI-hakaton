import { useLocalSearchParams } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';

import { api } from '@/api';
import { Comments } from '@/components/comments';
import { PostCard } from '@/components/post-card';
import { ErrorBox, Loading } from '@/components/ui';
import { useLoad } from '@/lib/use-load';

export default function PostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, setData, error, reload } = useLoad(() => api.post(id), [id]);
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Loading />;
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <ScrollView keyboardShouldPersistTaps="handled">
        <PostCard post={data} onChange={setData} detail />
        <View style={{ padding: 16 }}>
          <Comments target="post" id={id} onAdded={() => setData((p) => p && { ...p, comment_count: p.comment_count + 1 })} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
