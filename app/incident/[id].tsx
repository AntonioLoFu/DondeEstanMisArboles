import {
  View,
  Text,
  ScrollView,
  FlatList,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Dimensions,
  StatusBar,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  useIncident,
  useIncidentComments,
  useIncidentStatusHistory,
  useToggleVote,
  useAddComment,
} from '../../hooks/incidents';
import { useAuthStore } from '../../store/authStore';
import { getPhotoUrl } from '../../lib/supabase';

const { width: SW } = Dimensions.get('window');

const STATUS_CONFIG = {
  pending:   { label: 'Pendiente',  color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
  validated: { label: 'Validada',   color: '#5b8c3a', bg: 'rgba(91,140,58,0.12)'  },
  rejected:  { label: 'Rechazada',  color: '#dc2626', bg: 'rgba(220,38,38,0.12)'  },
  resolved:  { label: 'Resuelta',   color: '#2d6a9f', bg: 'rgba(45,106,159,0.12)' },
} as const;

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

function initial(name: string | undefined) {
  return (name || '?').charAt(0).toUpperCase();
}

export default function IncidentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, isGuest } = useAuthStore();
  const [commentText, setCommentText] = useState('');
  const [photoIndex, setPhotoIndex] = useState(0);

  const { data: incident, isLoading, isError } = useIncident(id);
  const { data: comments = [] } = useIncidentComments(id);
  const { data: history = [] } = useIncidentStatusHistory(id);
  const toggleVote = useToggleVote(id);
  const addComment = useAddComment(id);

  const handleSendComment = () => {
    if (!commentText.trim() || !session) return;
    addComment.mutate(commentText, { onSuccess: () => setCommentText('') });
  };

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-white" edges={['top']}>
        <TopBar />
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#5b8c3a" />
        </View>
      </SafeAreaView>
    );
  }

  if (isError || !incident) {
    return (
      <SafeAreaView className="flex-1 bg-white" edges={['top']}>
        <TopBar />
        <View className="flex-1 items-center justify-center p-8">
          <Text className="font-body text-sm text-text-secondary text-center">
            No se pudo cargar la incidencia.
          </Text>
          <TouchableOpacity onPress={() => router.back()} className="mt-4">
            <Text className="font-body-semibold text-sm text-leaf">Volver</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const statusCfg = STATUS_CONFIG[incident.status as keyof typeof STATUS_CONFIG] ?? STATUS_CONFIG.pending;
  const guestMode = isGuest && !session;

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'bottom']}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <TopBar title={incident.title} />

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={52}
      >
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

          {incident.photos.length > 0 ? (
            <View>
              <FlatList
                data={incident.photos}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                keyExtractor={(p) => p.id}
                scrollEnabled={incident.photos.length > 1}
                renderItem={({ item }) => (
                  <Image
                    source={{ uri: getPhotoUrl(item.storage_path) }}
                    style={{ width: SW, aspectRatio: 4 / 3 }}
                    resizeMode="cover"
                  />
                )}
                onMomentumScrollEnd={(e) => {
                  setPhotoIndex(Math.round(e.nativeEvent.contentOffset.x / SW));
                }}
              />
              {incident.photos.length > 1 && (
                <View className="flex-row justify-center gap-[5px] py-2">
                  {incident.photos.map((_, i) => (
                    <View
                      key={i}
                      className="rounded-full"
                      style={{
                        width: i === photoIndex ? 8 : 6,
                        height: i === photoIndex ? 8 : 6,
                        borderRadius: i === photoIndex ? 4 : 3,
                        backgroundColor: i === photoIndex ? '#5b8c3a' : '#d0d0d0',
                      }}
                    />
                  ))}
                </View>
              )}
            </View>
          ) : (
            <View className="bg-surface-card items-center justify-center" style={{ width: SW, aspectRatio: 4 / 3 }}>
              <Feather name="image" size={48} color="#d0d0d0" />
            </View>
          )}

          <View className="p-5">

            <View
              className="self-start px-[10px] py-1 rounded-full mb-[10px]"
              style={{ backgroundColor: statusCfg.bg }}
            >
              <Text className="font-body-semibold text-xs" style={{ color: statusCfg.color, letterSpacing: 0.2 }}>
                {statusCfg.label}
              </Text>
            </View>

            <Text className="font-display-semibold text-[24px] text-forest leading-[30px] mb-3">
              {incident.title}
            </Text>

            {incident.address ? (
              <View className="flex-row items-center gap-[6px] mb-[6px]">
                <Feather name="map-pin" size={12} color="#8e8e8e" />
                <Text className="font-body text-xs text-text-secondary flex-1" numberOfLines={2}>{incident.address}</Text>
              </View>
            ) : null}

            <View className="flex-row items-center gap-[6px] mb-[6px]">
              <View className="w-[22px] h-[22px] rounded-full bg-avatar-bg items-center justify-center">
                <Text className="font-body-semibold text-[9px] text-leaf">{initial(incident.author.username)}</Text>
              </View>
              <Text className="font-body text-xs text-text-secondary flex-1">
                {incident.author.username || 'Usuario'} · {timeAgo(incident.created_at)}
              </Text>
            </View>

            {incident.description ? (
              <Text className="font-body text-sm text-text-dark leading-[22px] mt-3">{incident.description}</Text>
            ) : null}

            <View className="h-px bg-separator my-4" />

            <View className="flex-row gap-[22px]">
              <TouchableOpacity
                className="flex-row items-center gap-[6px]"
                onPress={() => !guestMode && toggleVote.mutate(incident.has_voted)}
                disabled={guestMode || toggleVote.isPending}
                activeOpacity={guestMode ? 1 : 0.7}
              >
                <MaterialCommunityIcons
                  name={incident.has_voted ? 'tree' : 'tree-outline'}
                  size={22}
                  color={incident.has_voted ? '#5b8c3a' : guestMode ? '#c7c7c7' : '#262626'}
                />
                <Text className="font-body text-sm" style={{ color: guestMode ? '#c7c7c7' : '#262626' }}>
                  {incident.vote_count}
                </Text>
              </TouchableOpacity>

              <View className="flex-row items-center gap-[6px]">
                <Feather name="message-circle" size={22} color="#262626" />
                <Text className="font-body text-sm text-text-primary">{incident.comment_count}</Text>
              </View>
            </View>

            <View className="h-px bg-separator my-4" />

            {!!session && history.length > 0 && (
              <>
                <Text className="font-mono text-[10px] text-text-secondary mb-3" style={{ letterSpacing: 1 }}>
                  HISTORIAL DE ESTADO
                </Text>
                {history.map((entry) => {
                  const from = entry.from_status
                    ? STATUS_CONFIG[entry.from_status as keyof typeof STATUS_CONFIG]?.label ?? entry.from_status
                    : null;
                  const to = STATUS_CONFIG[entry.to_status as keyof typeof STATUS_CONFIG]?.label ?? entry.to_status;
                  return (
                    <View key={entry.id} className="flex-row items-start gap-[10px] mb-[10px]">
                      <View className="w-2 h-2 rounded-full bg-leaf mt-[5px]" />
                      <View className="flex-1">
                        <Text className="font-body text-sm text-text-primary leading-[18px]">
                          {from ? `${from} → ${to}` : to}
                          {entry.note ? `  ·  "${entry.note}"` : ''}
                        </Text>
                        <Text className="font-body text-xs text-text-secondary mt-[2px]">
                          {entry.moderator?.username ?? 'moderador'} · {timeAgo(entry.created_at)}
                        </Text>
                      </View>
                    </View>
                  );
                })}
                <View className="h-px bg-separator my-4" />
              </>
            )}

            <Text className="font-mono text-[10px] text-text-secondary mb-3" style={{ letterSpacing: 1 }}>
              {`COMENTARIOS${comments.length > 0 ? ` (${comments.length})` : ''}`}
            </Text>

            {comments.length === 0 ? (
              <Text className="font-body text-sm text-text-secondary mb-3">Sin comentarios todavía.</Text>
            ) : (
              comments.map((c) => (
                <View key={c.id} className="flex-row gap-[10px] mb-4">
                  <View className="w-[22px] h-[22px] rounded-full bg-avatar-bg items-center justify-center">
                    <Text className="font-body-semibold text-[9px] text-leaf">{initial(c.author?.username)}</Text>
                  </View>
                  <View className="flex-1">
                    <Text className="font-body-semibold text-xs text-text-primary">{c.author?.username ?? 'Usuario'}</Text>
                    <Text className="font-body text-sm text-text-dark leading-[18px] mt-[2px]">{c.body}</Text>
                    <Text className="font-body text-[10px] text-text-tertiary mt-[3px]">{timeAgo(c.created_at)}</Text>
                  </View>
                </View>
              ))
            )}

            {guestMode && (
              <TouchableOpacity
                onPress={() => router.push('/(auth)/register')}
                className="border border-border-light rounded-[10px] p-3 items-center mt-1"
              >
                <Text className="font-body-medium text-sm text-leaf">Únete para comentar y dar likes</Text>
              </TouchableOpacity>
            )}

            <View className="h-4" />
          </View>
        </ScrollView>

        {!!session && (
          <View className="flex-row items-end gap-[10px] px-4 py-[10px] border-t border-separator bg-white">
            <TextInput
              value={commentText}
              onChangeText={setCommentText}
              placeholder="Añadir un comentario..."
              placeholderTextColor="#c7c7c7"
              className="flex-1 bg-surface border border-border-input font-body text-sm text-text-primary px-[14px] py-2"
              style={{ minHeight: 36, maxHeight: 100, borderRadius: 18 }}
              multiline
              maxLength={500}
            />
            <TouchableOpacity
              onPress={handleSendComment}
              disabled={!commentText.trim() || addComment.isPending}
              className="w-9 h-9 items-center justify-center"
              style={{ opacity: commentText.trim() ? 1 : 0.35 }}
            >
              {addComment.isPending
                ? <ActivityIndicator size="small" color="#5b8c3a" />
                : <Feather name="send" size={18} color="#5b8c3a" />
              }
            </TouchableOpacity>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function TopBar({ title }: { title?: string }) {
  return (
    <View className="h-[52px] flex-row items-center border-b border-separator px-2">
      <TouchableOpacity onPress={() => router.back()} className="w-10 h-10 items-center justify-center rounded-full">
        <Feather name="chevron-left" size={24} color="#262626" />
      </TouchableOpacity>
      <Text className="flex-1 font-body-semibold text-base text-text-primary text-center mx-1" numberOfLines={1}>
        {title ?? 'Incidencia'}
      </Text>
      <View className="w-10" />
    </View>
  );
}
