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
import { Feather } from '@expo/vector-icons';
import { supabase } from '../../lib/supabase';

const ERROR_MESSAGES: Record<string, string> = {
  'User already registered': 'Ya existe una cuenta con este correo',
  'Password should be at least 6 characters': 'La contraseña debe tener al menos 6 caracteres',
  'Unable to validate email address: invalid format': 'El formato del correo no es válido',
};

function localizeError(message: string): string {
  return ERROR_MESSAGES[message] ?? 'Ocurrió un error, inténtalo de nuevo';
}

export default function RegisterScreen() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);

  const handleRegister = async () => {
    if (!username.trim() || !email.trim() || !password || !confirmPassword) {
      setError('Rellena todos los campos');
      return;
    }
    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden');
      return;
    }
    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres');
      return;
    }

    setLoading(true);
    setError(null);

    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { username: username.trim() } },
    });

    if (signUpError) {
      setLoading(false);
      setError(localizeError(signUpError.message));
      return;
    }

    if (data.user) {
      await supabase.from('profiles').insert({
        id: data.user.id,
        username: username.trim(),
      });
    }

    setLoading(false);

    if (!data.session) {
      setNeedsConfirmation(true);
    }
  };

  if (needsConfirmation) {
    return (
      <SafeAreaView className="flex-1 bg-white">
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <View className="flex-1 items-center justify-center px-8">
          <View className="w-[72px] h-[72px] rounded-full bg-avatar-green items-center justify-center mb-5">
            <Feather name="mail" size={32} color="#5b8c3a" />
          </View>
          <Text className="font-display-bold text-[24px] text-forest text-center mb-3">
            Confirma tu correo
          </Text>
          <Text className="font-body text-sm text-muted-green text-center leading-[22px] mb-8">
            {'Te hemos enviado un enlace de confirmación a '}
            <Text className="text-text-primary font-body-medium">{email}</Text>
            {'. Ábrelo para activar tu cuenta.'}
          </Text>
          <TouchableOpacity
            onPress={() => router.replace('/(auth)/login')}
            className="h-[42px] px-8 rounded-lg border border-border-light items-center justify-center"
          >
            <Text className="font-body-medium text-sm text-muted-green">Ir al inicio de sesión</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white">
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      <View className="h-[52px] border-b border-separator flex-row items-center px-4 gap-2">
        <TouchableOpacity
          onPress={() => router.back()}
          disabled={loading}
          className="w-10 h-10 rounded-full items-center justify-center"
        >
          <Feather name="chevron-left" size={24} color="#262626" />
        </TouchableOpacity>
        <Text className="font-body-semibold text-base text-text-primary">Crear cuenta</Text>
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
          <Text className="font-body text-sm text-muted-green mb-6 leading-5">
            Únete a la comunidad y empieza a reportar incidencias en el arbolado urbano de Sevilla.
          </Text>

          {error && (
            <View className="bg-error-bg border border-error-border rounded-lg p-3 mb-4">
              <Text className="font-body text-sm text-error text-center">{error}</Text>
            </View>
          )}

          <View className="mb-3">
            <Text className="font-body-semibold text-xs text-text-secondary uppercase tracking-[0.7px] mb-1">
              Nombre de usuario
            </Text>
            <TextInput
              value={username}
              onChangeText={(t) => { setUsername(t); setError(null); }}
              placeholder="tu_nombre"
              placeholderTextColor="#c7c7c7"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!loading}
              className="h-[38px] bg-surface border border-border-input rounded-lg px-4 font-body text-sm text-text-primary"
            />
          </View>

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

          <View className="mb-3">
            <Text className="font-body-semibold text-xs text-text-secondary uppercase tracking-[0.7px] mb-1">
              Contraseña
            </Text>
            <TextInput
              value={password}
              onChangeText={(t) => { setPassword(t); setError(null); }}
              placeholder="Mínimo 6 caracteres"
              placeholderTextColor="#c7c7c7"
              secureTextEntry
              editable={!loading}
              className="h-[38px] bg-surface border border-border-input rounded-lg px-4 font-body text-sm text-text-primary"
            />
          </View>

          <View className="mb-6">
            <Text className="font-body-semibold text-xs text-text-secondary uppercase tracking-[0.7px] mb-1">
              Confirmar contraseña
            </Text>
            <TextInput
              value={confirmPassword}
              onChangeText={(t) => { setConfirmPassword(t); setError(null); }}
              placeholder="Repite tu contraseña"
              placeholderTextColor="#c7c7c7"
              secureTextEntry
              editable={!loading}
              className="h-[38px] bg-surface border border-border-input rounded-lg px-4 font-body text-sm text-text-primary"
            />
          </View>

          <TouchableOpacity onPress={handleRegister} disabled={loading} activeOpacity={0.85}>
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
                <Text className="font-body-semibold text-sm text-white">Crear cuenta</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>

          <Text className="font-body text-xs text-text-tertiary text-center leading-[17px] mt-4">
            {'Al registrarte aceptas los '}
            <Text className="text-text-secondary">términos de uso</Text>
            {' y la '}
            <Text className="text-text-secondary">política de privacidad</Text>
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
