import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { AppLogo } from '../../components/AppLogo';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';

const ERROR_MESSAGES: Record<string, string> = {
  'Invalid login credentials': 'Email o contraseña incorrectos',
  'Email not confirmed': 'Confirma tu correo electrónico antes de entrar',
  'Too many requests': 'Demasiados intentos, espera un momento',
};

function localizeError(message: string): string {
  return ERROR_MESSAGES[message] ?? 'Ocurrió un error, inténtalo de nuevo';
}

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { setGuest } = useAuthStore();

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setError('Introduce tu correo y contraseña');
      return;
    }
    setLoading(true);
    setError(null);
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setLoading(false);
    if (authError) setError(localizeError(authError.message));
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      <View className="h-[52px] border-b border-separator flex-row items-center px-4">
        <Text className="font-body-semibold text-base text-text-primary">Iniciar sesión</Text>
      </View>

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={{ padding: 20, paddingBottom: 32 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View className="items-center mb-8">
            <View className="rounded-lg overflow-hidden mb-3">
              <AppLogo size={52} />
            </View>
            <Text className="font-display-bold text-2xl text-forest text-center italic"
              style={{ letterSpacing: -0.4, lineHeight: 28 }}>
              {'¿Dónde están\n'}
              <Text className="text-leaf" style={{ fontStyle: 'normal' }}>mis árboles?</Text>
            </Text>
            <Text className="font-body text-xs text-text-secondary mt-1">
              Arbolado urbano de Sevilla
            </Text>
          </View>

          {error && (
            <View className="bg-error-bg border border-error-border rounded-lg p-3 mb-4">
              <Text className="font-body text-sm text-error text-center">{error}</Text>
            </View>
          )}

          <View className="mb-3">
            <Text className="font-body-semibold text-xs text-text-secondary uppercase tracking-[0.7px] mb-1">
              Correo electrónico
            </Text>
            <TextInput
              value={email}
              onChangeText={(t) => { setEmail(t); setError(null); }}
              placeholder="tu@correo.es"
              placeholderTextColor="#c7c7c7"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              editable={!loading}
              className="h-[38px] bg-surface border border-border-input rounded-lg px-4 font-body text-sm text-text-primary"
            />
          </View>

          <View className="mb-1">
            <Text className="font-body-semibold text-xs text-text-secondary uppercase tracking-[0.7px] mb-1">
              Contraseña
            </Text>
            <TextInput
              value={password}
              onChangeText={(t) => { setPassword(t); setError(null); }}
              placeholder="Tu contraseña"
              placeholderTextColor="#c7c7c7"
              secureTextEntry
              autoComplete="current-password"
              editable={!loading}
              className="h-[38px] bg-surface border border-border-input rounded-lg px-4 font-body text-sm text-text-primary"
            />
          </View>

          <TouchableOpacity disabled={loading}>
            <Text className="font-body text-xs text-leaf text-right mt-1 mb-5">
              ¿Olvidaste tu contraseña?
            </Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={handleLogin} disabled={loading} activeOpacity={0.85}>
            <LinearGradient
              colors={['#5b8c3a', '#2d5a2d']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                height: 42,
                borderRadius: 12,
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: '#5b8c3a',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: loading ? 0.15 : 0.35,
                shadowRadius: 14,
                elevation: 6,
                opacity: loading ? 0.7 : 1,
              }}
            >
              {loading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text className="font-body-semibold text-sm text-white">Entrar</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>

          <View className="flex-row items-center my-5 gap-3">
            <View className="flex-1 h-px bg-separator" />
            <Text className="font-body text-xs text-text-tertiary">o</Text>
            <View className="flex-1 h-px bg-separator" />
          </View>

          <TouchableOpacity
            onPress={() => { setGuest(true); router.replace('/(tabs)/feed'); }}
            disabled={loading}
            activeOpacity={0.7}
            className="h-[42px] rounded-lg border border-border-light items-center justify-center"
          >
            <Text className="font-body-medium text-sm text-muted-green">Continuar como invitado</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.push('/(auth)/register')} disabled={loading}>
            <Text className="font-body text-sm text-text-secondary text-center mt-5">
              {'¿No tienes cuenta? '}
              <Text className="text-leaf font-body-semibold">Crear una cuenta</Text>
            </Text>
          </TouchableOpacity>

          <Text className="font-body text-xs text-text-tertiary text-center leading-[17px] mt-4">
            {'Al continuar aceptas los '}
            <Text className="text-text-secondary">términos de uso</Text>
            {' y la '}
            <Text className="text-text-secondary">política de privacidad</Text>
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
