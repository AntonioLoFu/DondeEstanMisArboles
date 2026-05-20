import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { focusManager } from '@tanstack/react-query';
import { Stack, useRootNavigationState, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import {
  Cormorant_400Regular,
  Cormorant_400Regular_Italic,
  Cormorant_500Medium,
  Cormorant_600SemiBold,
  Cormorant_600SemiBold_Italic,
  Cormorant_700Bold,
} from '@expo-google-fonts/cormorant';
import {
  DMSans_300Light,
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
} from '@expo-google-fonts/dm-sans';
import {
  SpaceMono_400Regular,
  SpaceMono_700Bold,
} from '@expo-google-fonts/space-mono';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GluestackUIProvider } from '@gluestack-ui/themed';
import { config as gluestackConfig } from '../gluestack-ui.config';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '../lib/queryClient';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import { initSentry, Sentry } from '../lib/sentry';
import { setupNotificationHandler, registerForPushNotifications, addNotificationListeners } from '../lib/notifications';
import '../global.css';

initSentry();
setupNotificationHandler();
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (status) => {
      if (Platform.OS !== 'web') {
        focusManager.setFocused(status === 'active');
      }
    });
    return () => subscription.remove();
  }, []);

  const [fontsLoaded, fontError] = useFonts({
    Cormorant_400Regular,
    Cormorant_400Regular_Italic,
    Cormorant_500Medium,
    Cormorant_600SemiBold,
    Cormorant_600SemiBold_Italic,
    Cormorant_700Bold,
    DMSans_300Light,
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    SpaceMono_400Regular,
    SpaceMono_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <Sentry.ErrorBoundary>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <GluestackUIProvider config={gluestackConfig}>
            <QueryClientProvider client={queryClient}>
              <Stack screenOptions={{ headerShown: false }} />
              <AuthGate />
            </QueryClientProvider>
          </GluestackUIProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </Sentry.ErrorBoundary>
  );
}

function AuthGate() {
  const { session, isGuest, setSession, setRole } = useAuthStore();
  const segments = useSegments();
  const router = useRouter();
  const navigationState = useRootNavigationState();
  useEffect(() => {
    let initialized = false;
    // Safety fallback: if onAuthStateChange doesn't fire within 5s, treat as logged out
    const timeout = setTimeout(() => {
      if (!initialized) setSession(null);
    }, 5000);

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, newSession) => {
        initialized = true;
        clearTimeout(timeout);
        setSession(newSession);
        if (newSession?.user) {
          const { data } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', newSession.user.id)
            .single();
          setRole(data?.role ?? 'citizen');
          registerForPushNotifications(newSession.user.id).catch(() => {});
        } else {
          setRole(null);
        }
      }
    );
    return () => {
      clearTimeout(timeout);
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    return addNotificationListeners((incidentId) => {
      router.push(`/incident/${incidentId}` as any);
    });
  }, []);

  useEffect(() => {
    if (!navigationState?.key) return;
    if (session === undefined) return;

    const inAuthGroup = segments[0] === '(auth)';
    if (!session && !isGuest && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (session && inAuthGroup) {
      router.replace('/(tabs)/feed');
    }
  }, [navigationState?.key, session, isGuest, segments]);

  return null;
}
