import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useIncident, useUpdateIncident } from '../../hooks/incidents';

export default function EditIncidentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: incident, isLoading } = useIncident(id);
  const updateIncident = useUpdateIncident(id);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (incident) {
      setTitle(incident.title);
      setDescription(incident.description ?? '');
    }
  }, [incident]);

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Título requerido', 'El título no puede estar vacío.');
      return;
    }
    try {
      await updateIncident.mutateAsync({
        title: title.trim(),
        description: description.trim() || null,
      });
      router.back();
    } catch {
      Alert.alert('Error', 'No se pudo guardar los cambios. Inténtalo de nuevo.');
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>

      <View
        className="h-[52px] flex-row items-center px-2 border-b border-separator"
        style={{ backgroundColor: 'rgba(255,255,255,0.97)' }}
      >
        <TouchableOpacity onPress={() => router.back()} className="w-10 h-10 items-center justify-center rounded-full">
          <Feather name="chevron-left" size={24} color="#262626" />
        </TouchableOpacity>
        <Text className="flex-1 font-body-semibold text-base text-text-primary text-center">
          Editar incidencia
        </Text>
        <View className="w-10" />
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#5b8c3a" />
        </View>
      ) : !incident ? (
        <View className="flex-1 items-center justify-center p-8">
          <Text className="font-body text-sm text-text-secondary text-center">
            No se pudo cargar la incidencia.
          </Text>
        </View>
      ) : incident.status !== 'pending' ? (
        <View className="flex-1 items-center justify-center p-8">
          <Feather name="lock" size={32} color="#c7c7c7" style={{ marginBottom: 12 }} />
          <Text className="font-body-semibold text-base text-text-primary text-center mb-2">
            No editable
          </Text>
          <Text className="font-body text-sm text-text-secondary text-center">
            Solo puedes editar incidencias que estén en estado pendiente.
          </Text>
        </View>
      ) : (
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={100}
        >
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ padding: 20 }}
            keyboardShouldPersistTaps="handled"
          >
            <View
              className="flex-row gap-[10px] items-start rounded-xl p-3 mb-6 border"
              style={{ backgroundColor: '#fff8f0', borderColor: '#fde8c8' }}
            >
              <Feather name="info" size={16} color="#e67e22" style={{ flexShrink: 0 }} />
              <Text className="flex-1 font-body text-xs text-bark leading-[18px]">
                Solo puedes editar el título y la descripción mientras la incidencia esté pendiente de validación.
              </Text>
            </View>

            <Text className="font-body-semibold text-sm text-text-primary mb-2">
              Título <Text className="text-leaf">*</Text>
            </Text>
            <TextInput
              className="font-body text-sm text-text-primary bg-white"
              style={{ borderWidth: 1.5, borderColor: '#e8e8e8', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12 }}
              value={title}
              onChangeText={setTitle}
              placeholder="Título de la incidencia"
              placeholderTextColor="#c7c7c7"
              maxLength={120}
              returnKeyType="next"
            />

            <Text className="font-body-semibold text-sm text-text-primary mb-2 mt-[18px]">
              Descripción
            </Text>
            <TextInput
              className="font-body text-sm text-text-primary bg-white"
              style={{ borderWidth: 1.5, borderColor: '#e8e8e8', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, height: 100, textAlignVertical: 'top', paddingTop: 12 }}
              value={description}
              onChangeText={setDescription}
              placeholder="Descripción detallada…"
              placeholderTextColor="#c7c7c7"
              multiline
              maxLength={600}
            />

            <View className="h-5" />
          </ScrollView>

          <View className="flex-row gap-[10px] px-5 pt-3 pb-4 border-t border-separator bg-white">
            <TouchableOpacity
              onPress={() => router.back()}
              className="rounded-xl"
              style={{ borderWidth: 1.5, borderColor: '#e8e8e8', paddingVertical: 13, paddingHorizontal: 20 }}
            >
              <Text className="font-body-semibold text-sm text-text-secondary">Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleSave}
              disabled={updateIncident.isPending}
              className="flex-1 flex-row items-center justify-center gap-[6px] bg-leaf rounded-xl"
              style={{
                paddingVertical: 13,
                shadowColor: '#5b8c3a',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.25,
                shadowRadius: 10,
                elevation: 4,
                opacity: updateIncident.isPending ? 0.7 : 1,
              }}
            >
              {updateIncident.isPending
                ? <ActivityIndicator color="#fff" size="small" />
                : <>
                    <Feather name="check" size={15} color="#fff" />
                    <Text className="font-body-semibold text-sm text-white">Guardar cambios</Text>
                  </>
              }
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}
