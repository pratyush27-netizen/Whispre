import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { AnimatedLaunchScreen } from '@/src/components/organisms/AnimatedLaunchScreen';
import { AuthScreen } from '@/src/screens/AuthScreen';
import { useAuthStore } from '@/src/store/useAuthStore';

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [isLaunchVisible, setIsLaunchVisible] = useState(true);
  const hideLaunchScreen = useCallback(() => setIsLaunchVisible(false), []);

  const { restoreSession, isAuthReady, token, isLoading } = useAuthStore();

  useEffect(() => {
    restoreSession();
  }, []);

  if (isLoading || !isAuthReady) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#008FB2" />
      </View>
    );
  }

  if (!token) {
    return (
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <AuthScreen />
        <StatusBar style="auto" />
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="recording"
          options={{
            headerShown: false,
            animation: 'fade_from_bottom',
            contentStyle: { backgroundColor: '#FFFDF8' },
          }}
        />
        <Stack.Screen
          name="search"
          options={{
            headerShown: false,
            animation: 'slide_from_bottom',
          }}
        />
        <Stack.Screen
          name="entry/[id]"
          options={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
      </Stack>
      {isLaunchVisible ? (
        <AnimatedLaunchScreen onFinished={hideLaunchScreen} />
      ) : null}
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFDF8',
  },
});
