import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Animated,
  Dimensions,
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import MapView, { Region } from 'react-native-maps';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { Feather } from '@expo/vector-icons';
import { File as FSFile } from 'expo-file-system/next';
import { useAuthStore } from '../../store/authStore';
import { useCreateIncident } from '../../hooks/incidents';
import { supabase, PHOTOS_BUCKET } from '../../lib/supabase';

const { width: SCREEN_W } = Dimensions.get('window');
const SLOT_SIZE = (SCREEN_W - 40 - 20) / 3;

const SEVILLE_CENTER: Region = {
  latitude: 37.3891,
  longitude: -5.9845,
  latitudeDelta: 0.01,
  longitudeDelta: 0.01,
};

const CATEGORIES = [
  { id: 'missing_tree', label: 'Árbol desaparecido', emoji: '🌳' },
  { id: 'empty_pit',    label: 'Alcorque vacío',     emoji: '🪨' },
  { id: 'stump',        label: 'Tocón sin replantar', emoji: '🪵' },
  { id: 'other',        label: 'Otro',               emoji: '❓' },
] as const;
type CategoryId = typeof CATEGORIES[number]['id'];

function makeStorageName() {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function StepIndicator({ current }: { current: number }) {
  const steps = ['Ubicación', 'Fotos', 'Detalles'];
  return (
    <View className="flex-row items-center px-5 py-[14px] bg-white border-b border-separator">
      {steps.map((label, idx) => {
        const n = idx + 1;
        const done = n < current;
        const active = n === current;
        return (
          <React.Fragment key={n}>
            <View className="items-center">
              <View
                className="w-[26px] h-[26px] rounded-full items-center justify-center"
                style={{
                  backgroundColor: done || active ? '#5b8c3a' : '#f0f0f0',
                  borderWidth: active && !done ? 2 : 0,
                  borderColor: '#5b8c3a',
                }}
              >
                {done
                  ? <Feather name="check" size={14} color="#fff" />
                  : <Text
                      className="text-xs font-body-semibold"
                      style={{ color: active ? '#fff' : '#8e8e8e' }}
                    >{n}</Text>
                }
              </View>
              <Text
                className="text-[10px] mt-1"
                style={{
                  fontFamily: active || done ? 'DMSans_600SemiBold' : 'DMSans_400Regular',
                  color: active || done ? '#5b8c3a' : '#8e8e8e',
                }}
              >{label}</Text>
            </View>
            {idx < steps.length - 1 && (
              <View
                className="flex-1 h-[2px] mx-[6px] mb-4"
                style={{ backgroundColor: n < current ? '#5b8c3a' : '#f0f0f0' }}
              />
            )}
          </React.Fragment>
        );
      })}
    </View>
  );
}

export default function ReportScreen() {
  const { session, isGuest } = useAuthStore();
  const guestMode = isGuest && !session;
  const createIncident = useCreateIncident();

  const [step, setStep] = useState(1);
  const slideAnim = useRef(new Animated.Value(0)).current;
  const stepDirRef = useRef(1);

  const mapRef = useRef<MapView>(null);
  const [region, setRegion] = useState<Region>(SEVILLE_CENTER);
  const [address, setAddress] = useState<string | null>(null);
  const [loadingGps, setLoadingGps] = useState(false);

  const [photos, setPhotos] = useState<ImagePicker.ImagePickerAsset[]>([]);
  const [category, setCategory] = useState<CategoryId>('missing_tree');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const reverseGeocode = useCallback(async (lat: number, lng: number) => {
    try {
      const results = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
      if (results.length > 0) {
        const r = results[0];
        const parts = [r.name, r.street, r.district ?? r.city].filter(Boolean);
        setAddress(parts.join(', ') || null);
      }
    } catch { /* ignore */ }
  }, []);

  const handleRegionChangeComplete = useCallback((r: Region) => {
    setRegion(r);
    reverseGeocode(r.latitude, r.longitude);
  }, [reverseGeocode]);

  const handleGps = useCallback(async () => {
    setLoadingGps(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permisos de ubicación', 'Activa los permisos de ubicación en los ajustes del dispositivo.');
        return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const newRegion: Region = {
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        latitudeDelta: 0.004,
        longitudeDelta: 0.004,
      };
      mapRef.current?.animateToRegion(newRegion, 600);
      setRegion(newRegion);
      reverseGeocode(loc.coords.latitude, loc.coords.longitude);
    } catch {
      Alert.alert('Error', 'No se pudo obtener tu ubicación actual.');
    } finally {
      setLoadingGps(false);
    }
  }, [reverseGeocode]);

  const goToStep = useCallback((next: number) => {
    const forward = next > step;
    stepDirRef.current = forward ? 1 : -1;
    Animated.timing(slideAnim, { toValue: forward ? -SCREEN_W : SCREEN_W, duration: 180, useNativeDriver: true }).start(() => {
      setStep(next);
      slideAnim.setValue(forward ? SCREEN_W : -SCREEN_W);
      Animated.timing(slideAnim, { toValue: 0, duration: 200, useNativeDriver: true }).start();
    });
  }, [step, slideAnim]);

  const handleNext = useCallback(() => {
    if (step === 1) { goToStep(2); }
    else if (step === 2) {
      if (photos.length === 0) { Alert.alert('Fotos requeridas', 'Añade al menos una foto antes de continuar.'); return; }
      goToStep(3);
    }
  }, [step, photos.length, goToStep]);

  const handleBack = useCallback(() => { if (step > 1) goToStep(step - 1); }, [step, goToStep]);

  const pickPhoto = useCallback(async () => {
    if (photos.length >= 5) return;
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permisos de galería', 'Activa el acceso a la galería en los ajustes.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.75, allowsEditing: false });
    if (!result.canceled && result.assets.length > 0) {
      setPhotos((prev) => [...prev, result.assets[0]].slice(0, 5));
    }
  }, [photos.length]);

  const removePhoto = useCallback((idx: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  const handleSubmit = useCallback(async () => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) { Alert.alert('Título requerido', 'Añade un título para identificar la incidencia.'); return; }
    const userId = session?.user.id;
    if (!userId) return;

    setSubmitting(true);
    try {
      const storagePaths: string[] = [];
      for (const asset of photos) {
        const ext = asset.mimeType === 'image/png' ? 'png' : 'jpg';
        const path = `${userId}/${makeStorageName()}.${ext}`;
        const buffer = await new FSFile(asset.uri).arrayBuffer();
        const { error } = await supabase.storage.from(PHOTOS_BUCKET).upload(path, buffer, { contentType: asset.mimeType ?? 'image/jpeg', upsert: false });
        if (error) throw error;
        storagePaths.push(path);
      }
      await createIncident.mutateAsync({ title: trimmedTitle, description: description.trim() || null, lat: region.latitude, lng: region.longitude, address, photos: storagePaths });
      setSubmitted(true);
    } catch (err: unknown) {
      Alert.alert('Error', err instanceof Error ? err.message : 'No se pudo registrar la incidencia.');
    } finally {
      setSubmitting(false);
    }
  }, [title, description, region, address, photos, session, createIncident]);

  if (guestMode) {
    return (
      <SafeAreaView className="flex-1 bg-white" edges={['top']}>
        <View className="h-[52px] border-b border-separator flex-row items-center justify-between px-5" style={{ backgroundColor: 'rgba(255,255,255,0.97)' }}>
          <Text className="font-body-semibold text-base text-forest">Nueva incidencia</Text>
        </View>
        <View className="flex-1 items-center justify-center px-8">
          <Text style={{ fontSize: 48, opacity: 0.35, marginBottom: 16 }}>🌱</Text>
          <Text className="font-display-semibold text-[24px] text-forest text-center mb-[10px]">Únete a la comunidad</Text>
          <Text className="font-body text-sm text-muted-green text-center leading-5 mb-8">
            Crea una cuenta para reportar incidencias{'\n'}del arbolado urbano de Sevilla.
          </Text>
          <TouchableOpacity
            onPress={() => router.push('/(auth)/register')}
            className="bg-leaf py-[13px] px-6 rounded-lg items-center justify-center"
            style={{ shadowColor: '#5b8c3a', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 10, elevation: 4 }}
          >
            <Text className="font-body-semibold text-sm text-white">Crear cuenta gratis</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.replace('/(auth)/login')}>
            <Text className="font-body text-sm text-leaf mt-[14px]">Ya tengo cuenta</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (submitted) {
    return (
      <SafeAreaView className="flex-1 bg-white" edges={['top', 'bottom']}>
        <View className="flex-1 items-center justify-center px-8">
          <Text style={{ fontSize: 72, marginBottom: 24 }}>🎉</Text>
          <Text className="font-display-semibold text-[24px] text-forest text-center mb-2">¡Incidencia registrada!</Text>
          <View className="bg-pending-bg border border-pending-border rounded-full px-[14px] py-[5px] mb-5">
            <Text className="font-body-semibold text-xs text-pending" style={{ letterSpacing: 0.5 }}>PENDIENTE DE VALIDACIÓN</Text>
          </View>
          <Text className="font-body text-sm text-muted-green text-center leading-5 mb-10">
            Tu incidencia ha sido enviada correctamente y está pendiente de revisión por un administrador. Te notificaremos cuando sea validada.
          </Text>
          <TouchableOpacity
            onPress={() => { setSubmitted(false); setStep(1); setPhotos([]); setTitle(''); setDescription(''); router.replace('/(tabs)/feed'); }}
            className="bg-leaf py-[13px] px-6 rounded-lg w-full items-center"
            style={{ shadowColor: '#5b8c3a', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 10, elevation: 4 }}
          >
            <Text className="font-body-semibold text-sm text-white">Ver el feed</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => { setSubmitted(false); setStep(1); setPhotos([]); setTitle(''); setDescription(''); router.replace('/(tabs)/profile'); }}
            className="mt-[14px]"
          >
            <Text className="font-body text-sm text-leaf">Ver mis incidencias</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>

      <View className="h-[52px] border-b border-separator flex-row items-center justify-between px-5" style={{ backgroundColor: 'rgba(255,255,255,0.97)' }}>
        <Text className="font-body-semibold text-base text-forest">Nueva incidencia</Text>
        <TouchableOpacity onPress={() => router.back()} className="py-[6px] pl-3">
          <Text className="font-body text-sm text-leaf">Cancelar</Text>
        </TouchableOpacity>
      </View>

      <StepIndicator current={step} />

      <Animated.View className="flex-1" style={{ transform: [{ translateX: slideAnim }] }}>
        {step === 1 && <StepLocation mapRef={mapRef} region={region} address={address} loadingGps={loadingGps} onRegionChangeComplete={handleRegionChangeComplete} onGps={handleGps} />}
        {step === 2 && <StepPhotos photos={photos} onPick={pickPhoto} onRemove={removePhoto} />}
        {step === 3 && <StepDetails category={category} title={title} description={description} onCategoryChange={setCategory} onTitleChange={setTitle} onDescriptionChange={setDescription} />}
      </Animated.View>

      <View className="flex-row gap-[10px] px-5 pt-3 pb-4 border-t border-separator bg-white">
        {step > 1 && (
          <TouchableOpacity onPress={handleBack} className="flex-row items-center justify-center py-[13px] px-4 rounded-lg border-[1.5px] border-border-light gap-1">
            <Feather name="chevron-left" size={16} color="#5b8c3a" />
            <Text className="font-body-medium text-sm text-leaf">Atrás</Text>
          </TouchableOpacity>
        )}
        {step < 3 ? (
          <TouchableOpacity
            onPress={handleNext}
            className="flex-1 flex-row items-center justify-center bg-leaf py-[13px] px-6 rounded-lg"
            style={{ shadowColor: '#5b8c3a', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 10, elevation: 4 }}
          >
            <Text className="font-body-semibold text-sm text-white">Siguiente</Text>
            <Feather name="chevron-right" size={16} color="#fff" style={{ marginLeft: 4 }} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            onPress={handleSubmit}
            disabled={submitting}
            className="flex-1 flex-row items-center justify-center bg-forest py-[13px] px-6 rounded-lg"
            style={{ opacity: submitting ? 0.7 : 1 }}
          >
            {submitting
              ? <ActivityIndicator color="#fff" size="small" />
              : <>
                  <Text className="font-body-semibold text-sm text-white">Publicar incidencia</Text>
                  <Feather name="check" size={16} color="#fff" style={{ marginLeft: 6 }} />
                </>
            }
          </TouchableOpacity>
        )}
      </View>

    </SafeAreaView>
  );
}

function StepLocation({ mapRef, region, address, loadingGps, onRegionChangeComplete, onGps }: {
  mapRef: React.RefObject<MapView | null>;
  region: Region;
  address: string | null;
  loadingGps: boolean;
  onRegionChangeComplete: (r: Region) => void;
  onGps: () => void;
}) {
  return (
    <View className="flex-1">
      <View style={{ height: 260, position: 'relative' }}>
        <MapView
          ref={mapRef}
          style={{ flex: 1 }}
          initialRegion={region}
          onRegionChangeComplete={onRegionChangeComplete}
          showsUserLocation
          showsMyLocationButton={false}
        />
        <View className="absolute inset-0 items-center justify-center" pointerEvents="none">
          <Text style={{ fontSize: 32, lineHeight: 32, marginBottom: 32 }}>📍</Text>
        </View>
      </View>

      <View className="flex-row items-center gap-3 px-5 py-3 bg-white border-b border-separator">
        <View className="w-9 h-9 rounded-full bg-avatar-bg items-center justify-center">
          <Feather name="map-pin" size={18} color="#5b8c3a" />
        </View>
        <View className="flex-1">
          {address
            ? <Text className="font-body-semibold text-sm text-forest" numberOfLines={1}>{address}</Text>
            : <Text className="font-body-semibold text-sm text-text-secondary" numberOfLines={1}>Centrando en el mapa…</Text>
          }
          <Text className="font-mono text-[10px] text-text-secondary mt-[2px]">
            {region.latitude.toFixed(5)}°N, {Math.abs(region.longitude).toFixed(5)}°O
          </Text>
        </View>
      </View>

      <ScrollView className="flex-1" contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
        <TouchableOpacity onPress={onGps} disabled={loadingGps} className="flex-row items-center gap-2 py-[10px] mb-3">
          {loadingGps
            ? <ActivityIndicator size="small" color="#5b8c3a" />
            : <Feather name="navigation" size={16} color="#5b8c3a" />
          }
          <Text className="font-body-medium text-sm text-leaf">
            {loadingGps ? 'Obteniendo ubicación…' : 'Usar mi ubicación actual'}
          </Text>
        </TouchableOpacity>
        <Text className="font-mono text-xs text-text-secondary leading-[18px]">
          Mueve el mapa para ajustar el marcador exactamente sobre el alcorque vacío o el lugar donde falta el árbol.
        </Text>
      </ScrollView>
    </View>
  );
}

function StepPhotos({ photos, onPick, onRemove }: {
  photos: ImagePicker.ImagePickerAsset[];
  onPick: () => void;
  onRemove: (idx: number) => void;
}) {
  const slots = Array.from({ length: 5 });
  return (
    <ScrollView className="flex-1" contentContainerStyle={{ padding: 20 }}>
      <Text className="font-body-semibold text-xl text-text-primary mb-2">Añade fotografías</Text>
      <Text className="font-body text-sm text-text-secondary leading-5 mb-5">
        Las fotos ayudan a los administradores a validar la incidencia. Incluye al menos una imagen del alcorque o zona afectada.
      </Text>

      {photos.length === 0 && (
        <TouchableOpacity
          onPress={onPick}
          className="border-2 border-border-light rounded-[14px] py-7 items-center justify-center mb-4 bg-surface gap-2"
          style={{ borderStyle: 'dashed' }}
        >
          <Feather name="camera" size={32} color="#8e8e8e" />
          <Text className="font-body-semibold text-sm text-text-secondary">Toca para añadir fotos</Text>
          <Text className="font-body text-xs text-text-tertiary">JPG, PNG · Máx. 10 MB por foto · Hasta 5 fotos</Text>
        </TouchableOpacity>
      )}

      <View className="flex-row flex-wrap gap-[10px] mb-[14px]">
        {slots.map((_, idx) => {
          const photo = photos[idx];
          if (photo) {
            return (
              <View key={idx} className="rounded-lg overflow-hidden" style={{ width: SLOT_SIZE, aspectRatio: 1, position: 'relative' }}>
                <Image source={{ uri: photo.uri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                <TouchableOpacity
                  onPress={() => onRemove(idx)}
                  className="absolute top-[5px] right-[5px] w-[22px] h-[22px] rounded-full items-center justify-center"
                  style={{ backgroundColor: 'rgba(0,0,0,0.55)' }}
                >
                  <Feather name="x" size={12} color="#fff" />
                </TouchableOpacity>
              </View>
            );
          }
          if (idx === photos.length) {
            return (
              <TouchableOpacity
                key={idx}
                onPress={onPick}
                className="rounded-lg border-2 border-border-light bg-surface items-center justify-center gap-1"
                style={{ width: SLOT_SIZE, aspectRatio: 1, borderStyle: 'dashed' }}
              >
                <Feather name="plus" size={22} color="#8e8e8e" />
                <Text className="font-body text-xs text-text-secondary">Añadir</Text>
              </TouchableOpacity>
            );
          }
          return (
            <View
              key={idx}
              className="rounded-lg border-2 border-border-light bg-surface items-center justify-center"
              style={{ width: SLOT_SIZE, aspectRatio: 1, borderStyle: 'dashed', opacity: 0.35 }}
            >
              <Feather name="plus" size={22} color="#c7c7c7" />
            </View>
          );
        })}
      </View>

      <Text className="font-mono text-xs text-text-secondary leading-[18px]">
        {photos.length} de 5 fotos añadidas.{photos.length === 0 ? ' Añade al menos una para continuar.' : ' Puedes continuar o añadir más.'}
      </Text>
    </ScrollView>
  );
}

function StepDetails({ category, title, description, onCategoryChange, onTitleChange, onDescriptionChange }: {
  category: string;
  title: string;
  description: string;
  onCategoryChange: (id: any) => void;
  onTitleChange: (v: string) => void;
  onDescriptionChange: (v: string) => void;
}) {
  return (
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={120}>
      <ScrollView className="flex-1" contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
        <Text className="font-body-semibold text-xl text-text-primary mb-2">Describe la incidencia</Text>
        <Text className="font-body text-sm text-text-secondary leading-5 mb-5">
          Una descripción detallada facilita la validación y ayuda al Ayuntamiento a actuar.
        </Text>

        <Text className="font-body-semibold text-sm text-text-primary mb-2">
          Tipo de incidencia <Text className="text-leaf">*</Text>
        </Text>
        <View className="flex-row flex-wrap gap-[10px] mb-5">
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              onPress={() => onCategoryChange(cat.id)}
              className="py-4 px-3 rounded-lg border-2 items-center"
              style={{
                width: (SCREEN_W - 40 - 10) / 2,
                borderColor: category === cat.id ? '#5b8c3a' : '#e8e8e8',
                backgroundColor: category === cat.id ? '#f0f7ea' : '#fff',
              }}
            >
              <Text style={{ fontSize: 28, marginBottom: 6 }}>{cat.emoji}</Text>
              <Text
                className="font-body-semibold text-xs text-center"
                style={{ color: category === cat.id ? '#5b8c3a' : '#162416' }}
              >
                {cat.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text className="font-body-semibold text-sm text-text-primary mb-2">
          Título <Text className="text-leaf">*</Text>
        </Text>
        <TextInput
          className="border-[1.5px] border-border-light rounded-lg px-[14px] py-3 font-body text-sm text-text-primary bg-white"
          value={title}
          onChangeText={onTitleChange}
          placeholder="Ej: Árbol arrancado en la acera…"
          placeholderTextColor="#c7c7c7"
          maxLength={120}
          returnKeyType="next"
        />
        <Text className="font-body text-xs text-text-secondary mt-[6px]">
          Sé concreto: calle, número y tipo de árbol si es posible.
        </Text>

        <Text className="font-body-semibold text-sm text-text-primary mt-4 mb-2">Descripción</Text>
        <TextInput
          className="border-[1.5px] border-border-light rounded-lg px-[14px] font-body text-sm text-text-primary bg-white"
          style={{ height: 96, textAlignVertical: 'top', paddingTop: 12 }}
          value={description}
          onChangeText={onDescriptionChange}
          placeholder="Describe qué ocurrió, cuándo lo notaste y cualquier detalle relevante…"
          placeholderTextColor="#c7c7c7"
          multiline
          maxLength={600}
        />

        <View className="flex-row gap-3 bg-pending-bg border border-pending-border rounded-lg p-[14px] mt-4 items-start">
          <Feather name="info" size={18} color="#e67e22" style={{ marginTop: 1, flexShrink: 0 }} />
          <View className="flex-1">
            <Text className="font-body-semibold text-sm text-pending mb-1">Revisión previa</Text>
            <Text className="font-body text-xs text-text-primary leading-[18px]">
              Tu incidencia quedará en estado <Text className="font-body-semibold">pendiente de validación</Text> hasta que un administrador la revise.
            </Text>
          </View>
        </View>

        <View className="h-5" />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
