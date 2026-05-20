import { View, Text, TouchableOpacity, Image } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { IncidentWithDetails } from '../types/incident';
import { getPhotoUrl } from '../lib/supabase';

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'ahora';
  if (mins < 60) return `hace ${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `hace ${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `hace ${days}d`;
  return new Date(dateStr).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}

const STATUS_CONFIG = {
  validated: { label: 'Validada', color: '#5b8c3a', bg: 'rgba(91,140,58,0.13)' },
  resolved:  { label: 'Resuelta',  color: '#2d6a9f', bg: 'rgba(45,106,159,0.13)' },
} as const;

interface Props {
  item: IncidentWithDetails;
}

export function IncidentCard({ item }: Props) {
  const photoUrl = item.photos[0]
    ? getPhotoUrl(item.photos[0].storage_path)
    : null;

  const statusCfg = STATUS_CONFIG[item.status as keyof typeof STATUS_CONFIG];
  const initials = (item.author.username || '?').charAt(0).toUpperCase();

  return (
    <TouchableOpacity
      onPress={() => router.push(`/incident/${item.id}` as any)}
      activeOpacity={0.97}
    >
      <View className="flex-row items-center px-4 py-[10px] gap-[10px]">
        {item.author.avatar_url ? (
          <Image
            source={{ uri: item.author.avatar_url }}
            className="w-[34px] h-[34px] rounded-full bg-separator"
            resizeMode="cover"
          />
        ) : (
          <View className="w-[34px] h-[34px] rounded-full bg-avatar-bg items-center justify-center">
            <Text className="font-body-semibold text-sm text-leaf">{initials}</Text>
          </View>
        )}

        <View className="flex-1">
          <Text className="font-body-semibold text-sm text-text-primary">{item.author.username || 'Usuario'}</Text>
          <Text className="font-body text-xs text-text-secondary mt-[1px]">{timeAgo(item.created_at)}</Text>
        </View>

        {item.address ? (
          <View className="flex-row items-center gap-[3px] max-w-[130px]">
            <Feather name="map-pin" size={10} color="#8e8e8e" />
            <Text className="font-body text-[10px] text-text-secondary flex-1" numberOfLines={1}>
              {item.address}
            </Text>
          </View>
        ) : null}
      </View>

      <View className="w-full bg-surface-card" style={{ aspectRatio: 4 / 3 }}>
        {photoUrl ? (
          <Image source={{ uri: photoUrl }} className="w-full h-full" resizeMode="cover" />
        ) : (
          <View className="w-full h-full items-center justify-center">
            <Feather name="image" size={32} color="#d0d0d0" />
          </View>
        )}
        {statusCfg && (
          <View
            className="absolute top-[10px] left-[10px] px-[9px] py-1 rounded-full"
            style={{ backgroundColor: statusCfg.bg }}
          >
            <Text className="font-body-semibold text-[10px]" style={{ color: statusCfg.color }}>
              {statusCfg.label}
            </Text>
          </View>
        )}
      </View>

      <View className="px-4 pt-[10px] pb-[14px]">
        <View className="flex-row mb-2">
          <View className="flex-row items-center gap-[5px]">
            <MaterialCommunityIcons
              name={item.has_voted ? 'tree' : 'tree-outline'}
              size={19}
              color={item.has_voted ? '#5b8c3a' : '#262626'}
            />
            <Text className="font-body text-sm text-text-primary">{item.vote_count}</Text>
          </View>
          <View className="flex-row items-center gap-[5px] ml-[14px]">
            <Feather name="message-circle" size={19} color="#262626" />
            <Text className="font-body text-sm text-text-primary">{item.comment_count}</Text>
          </View>
        </View>
        <Text className="font-body-semibold text-sm text-text-primary leading-[18px]" numberOfLines={2}>
          {item.title}
        </Text>
        {item.description ? (
          <Text className="font-body text-xs text-text-secondary leading-[17px] mt-[3px]" numberOfLines={2}>
            {item.description}
          </Text>
        ) : null}
      </View>

      <View className="h-px bg-separator" />
    </TouchableOpacity>
  );
}
