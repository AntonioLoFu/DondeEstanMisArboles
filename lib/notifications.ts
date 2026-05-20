import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { supabase } from './supabase';

export function setupNotificationHandler(): void {
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
  } catch {
    // not supported in Expo Go
  }
}

export function addNotificationListeners(
  onDeepLink: (incidentId: string) => void,
): () => void {
  let sub1: Notifications.EventSubscription | null = null;
  let sub2: Notifications.EventSubscription | null = null;
  try {
    sub1 = Notifications.addNotificationReceivedListener(() => {});
    sub2 = Notifications.addNotificationResponseReceivedListener((response) => {
      const incidentId = response.notification.request.content.data?.incidentId as string | undefined;
      if (incidentId) onDeepLink(incidentId);
    });
  } catch {
    // not supported in Expo Go
  }
  return () => {
    sub1?.remove();
    sub2?.remove();
  };
}

export async function registerForPushNotifications(userId: string): Promise<void> {
  if (!Device.isDevice) return;

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') return;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Árboles',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#5b8c3a',
    });
  }

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    (Constants as any).easConfig?.projectId;

  let token: string;
  try {
    token = projectId
      ? (await Notifications.getExpoPushTokenAsync({ projectId })).data
      : (await Notifications.getExpoPushTokenAsync()).data;
  } catch {
    return;
  }

  await supabase.from('profiles').update({ push_token: token }).eq('id', userId);
}

const STATUS_MESSAGES: Record<string, { title: string; body: string }> = {
  validated: {
    title: '¡Incidencia validada! ✅',
    body: 'Tu reporte ha sido validado y ya es visible en el mapa.',
  },
  rejected: {
    title: 'Incidencia no admitida',
    body: 'Tu reporte no ha sido admitido por los moderadores.',
  },
  resolved: {
    title: 'Incidencia resuelta 🌳',
    body: '¡Buenas noticias! Tu reporte ha sido marcado como resuelto.',
  },
};

export async function sendStatusChangeNotification(
  pushToken: string,
  newStatus: string,
): Promise<void> {
  const message = STATUS_MESSAGES[newStatus];
  if (!message || !pushToken.startsWith('ExponentPushToken')) return;

  await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Accept-Encoding': 'gzip, deflate',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      to: pushToken,
      sound: 'default',
      title: message.title,
      body: message.body,
    }),
  }).catch(() => {});
}
