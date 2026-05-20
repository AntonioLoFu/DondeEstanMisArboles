import * as Sentry from '@sentry/react-native';

export function initSentry(): void {
  const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;
  if (!dsn || !dsn.startsWith('https://')) return;

  try {
    Sentry.init({
      dsn,
      tracesSampleRate: __DEV__ ? 0 : 0.2,
      environment: __DEV__ ? 'development' : 'production',
      enabled: true,
    });
  } catch {
    // silently ignore init errors in dev
  }
}

export { Sentry };
