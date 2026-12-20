import { useLocalSearchParams } from 'expo-router';

import { ProfileView } from '@/components/profile-view';

export default function UserScreen() {
  const { username } = useLocalSearchParams<{ username: string }>();
  return <ProfileView username={username} />;
}
