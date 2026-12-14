import { Redirect, Stack } from 'expo-router';
import { useAuth } from '../../context/AuthContext';

export default function AuthLayout() {
  const { user, loading } = useAuth();

  if (loading) return null;
  if (user) {
    return <Redirect href="/(app)/profile" />;
  }

  return (
    <Stack>
      <Stack.Screen name="login" options={{ title: 'Вхід' }} />
      <Stack.Screen name="register" options={{ title: 'Реєстрація' }} />
      <Stack.Screen name="reset-password" options={{ title: 'Відновлення пароля' }} />
    </Stack>
  );
}