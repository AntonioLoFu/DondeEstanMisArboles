import {
  View,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  ActivityIndicator,
  StyleSheet,
  Animated,
  Image,
  Dimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useRef, useState, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { useIncidentsMap } from '../../hooks/incidents';
import { IncidentWithDetails } from '../../types/incident';
import { getPhotoUrl } from '../../lib/supabase';

const SEVILLA = {
  latitude: 37.3861,
  longitude: -5.9925,
  latitudeDelta: 0.09,
  longitudeDelta: 0.09,
};

const MARKER_COLORS: Record<string, string> = {
  validated: '#5b8c3a',
  resolved:  '#2d6a9f',
};

const STATUS_LABELS: Record<string, string> = {
  validated: 'Validada',
  resolved:  'Resuelta',
};

const SHEET_HEIGHT = 130;

export default function MapScreen() {
  const insets = useSafeAreaInsets();
  const { data: incidents = [], isLoading, refetch } = useIncidentsMap();
  const [selected, setSelected] = useState<IncidentWithDetails | null>(null);

  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch])
  );

  const sheetY = useRef(new Animated.Value(SHEET_HEIGHT + 20)).current;

  const openSheet = (inc: IncidentWithDetails) => {
    setSelected(inc);
    Animated.spring(sheetY, {
      toValue: 0,
      useNativeDriver: true,
      tension: 80,
      friction: 12,
    }).start();
  };

  const closeSheet = () => {
    Animated.timing(sheetY, {
      toValue: SHEET_HEIGHT + 20,
      duration: 180,
      useNativeDriver: true,
    }).start(() => setSelected(null));
  };

  const bottomOffset = insets.bottom + 16;

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>

      <View
        className="h-[52px] border-b border-separator flex-row items-center px-5"
        style={{ backgroundColor: 'rgba(255,255,255,0.97)' }}
      >
        <Text className="font-display-bold text-2xl text-forest italic" style={{ letterSpacing: -0.4 }}>
          {'¿Dónde están '}
          <Text className="text-leaf" style={{ fontStyle: 'normal' }}>mis árboles?</Text>
        </Text>
      </View>

      <View className="flex-1">

        <MapView
          style={StyleSheet.absoluteFillObject}
          provider={PROVIDER_DEFAULT}
          initialRegion={SEVILLA}
          onPress={closeSheet}
          showsUserLocation
          showsMyLocationButton={false}
        >
          {incidents.map((inc) => (
            <Marker
              key={inc.id}
              coordinate={{ latitude: inc.lat, longitude: inc.lng }}
              onPress={() => openSheet(inc)}
              pinColor={MARKER_COLORS[inc.status] ?? '#888888'}
            />
          ))}
        </MapView>

        {isLoading && (
          <View
            className="absolute inset-0 items-center justify-end pb-6"
            pointerEvents="none"
          >
            <View
              className="bg-white rounded-full px-4 py-2"
              style={{ shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 8, elevation: 4 }}
            >
              <ActivityIndicator color="#5b8c3a" size="small" />
            </View>
          </View>
        )}

        <View
          className="absolute right-3 top-3 rounded-[10px] px-[10px] py-2"
          style={{ backgroundColor: 'rgba(255,255,255,0.95)', shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 6, elevation: 3 }}
        >
          <View className="flex-row items-center gap-[6px]">
            <View className="w-2 h-2 rounded-full bg-leaf" />
            <Text className="font-body text-xs text-text-primary">Validada</Text>
          </View>
          <View className="flex-row items-center gap-[6px] mt-1">
            <View className="w-2 h-2 rounded-full bg-resolved" />
            <Text className="font-body text-xs text-text-primary">Resuelta</Text>
          </View>
        </View>

        {selected && (
          <TouchableWithoutFeedback onPress={closeSheet}>
            <View style={[StyleSheet.absoluteFillObject, { bottom: SHEET_HEIGHT + bottomOffset }]} />
          </TouchableWithoutFeedback>
        )}

        <Animated.View
          className="absolute left-4 right-4"
          style={{ bottom: bottomOffset, transform: [{ translateY: sheetY }] }}
        >
          {selected && <PreviewCard incident={selected} onClose={closeSheet} />}
        </Animated.View>

      </View>
    </SafeAreaView>
  );
}

function PreviewCard({ incident, onClose }: { incident: IncidentWithDetails; onClose: () => void }) {
  const photoUrl = incident.photos[0] ? getPhotoUrl(incident.photos[0].storage_path) : null;
  const color = MARKER_COLORS[incident.status] ?? '#888';
  const label = STATUS_LABELS[incident.status] ?? incident.status;

  return (
    <View
      className="bg-white rounded-[14px] flex-row items-center p-3 gap-3"
      style={{
        shadowColor: '#000',
        shadowOpacity: 0.12,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 6,
        height: SHEET_HEIGHT,
      }}
    >
      {photoUrl ? (
        <Image source={{ uri: photoUrl }} className="w-20 h-20 rounded-[10px] bg-surface-card" resizeMode="cover" />
      ) : (
        <View className="w-20 h-20 rounded-[10px] bg-surface-card items-center justify-center">
          <Feather name="image" size={20} color="#d0d0d0" />
        </View>
      )}

      <View className="flex-1 gap-1">
        <View
          className="self-start px-[7px] py-[2px] rounded-full"
          style={{ backgroundColor: `${color}20` }}
        >
          <Text className="font-body-semibold text-[9px]" style={{ color, letterSpacing: 0.2 }}>{label}</Text>
        </View>
        <Text className="font-body-semibold text-sm text-text-primary leading-[17px]" numberOfLines={2}>
          {incident.title}
        </Text>
        {incident.address ? (
          <View className="flex-row items-center gap-[3px]">
            <Feather name="map-pin" size={10} color="#8e8e8e" />
            <Text className="font-body text-[10px] text-text-secondary flex-1" numberOfLines={1}>
              {incident.address}
            </Text>
          </View>
        ) : null}
      </View>

      <View className="gap-2 items-center">
        <TouchableOpacity onPress={onClose} className="w-[30px] h-[30px] rounded-full bg-surface-card items-center justify-center">
          <Feather name="x" size={16} color="#8e8e8e" />
        </TouchableOpacity>
        <TouchableOpacity
          className="w-[30px] h-[30px] rounded-full bg-avatar-bg items-center justify-center"
          onPress={() => {
            onClose();
            router.push(`/incident/${incident.id}` as any);
          }}
        >
          <Feather name="arrow-right" size={16} color="#5b8c3a" />
        </TouchableOpacity>
      </View>
    </View>
  );
}
