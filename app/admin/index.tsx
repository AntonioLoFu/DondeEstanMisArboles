import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Image,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuthStore } from '../../store/authStore';
import { getPhotoUrl } from '../../lib/supabase';
import {
  useAdminStats,
  useAdminPendingIncidents,
  useAdminAllIncidents,
  useChangeIncidentStatus,
  useAdminDeleteIncident,
  useAdminUsers,
  useChangeUserRole,
  useAdminComments,
  useAdminDeleteComment,
  AdminIncident,
  AdminUser,
  AdminComment,
} from '../../hooks/admin';

type Tab = 'pending' | 'all' | 'users' | 'comments';

const STATUS_FILTERS = [
  { key: null,        label: 'Todas' },
  { key: 'pending',   label: 'Pendiente' },
  { key: 'validated', label: 'Validada' },
  { key: 'rejected',  label: 'Rechazada' },
  { key: 'resolved',  label: 'Resuelta' },
] as const;

const STATUS_COLORS: Record<string, string> = {
  pending:   '#e67e22',
  validated: '#5b8c3a',
  rejected:  '#c0392b',
  resolved:  '#2d6a9f',
};

const ROLE_LABELS: Record<string, string> = {
  citizen:   'Ciudadano',
  moderator: 'Moderador',
  admin:     'Administrador',
};

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'ahora';
  if (mins < 60) return `hace ${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `hace ${hours}h`;
  const days = Math.floor(hours / 24);
  return `hace ${days}d`;
}

export default function AdminPanelScreen() {
  const { role } = useAuthStore();
  const [activeTab, setActiveTab] = useState<Tab>('pending');

  if (role !== 'admin') {
    return (
      <SafeAreaView className="flex-1 bg-white" edges={['top']}>
        <TopBar />
        <View className="flex-1 items-center justify-center p-8">
          <Feather name="shield-off" size={40} color="#c7c7c7" style={{ marginBottom: 16 }} />
          <Text className="font-body-semibold text-[16px] text-text-primary mb-2 text-center">
            Acceso restringido
          </Text>
          <Text className="font-body text-sm text-text-secondary text-center leading-5">
            Esta sección solo está disponible para administradores.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>

      <TopBar />
      <StatsBar />

      <View className="flex-row bg-white border-b border-separator">
        {([
          { key: 'pending',  label: 'Pendientes' },
          { key: 'all',      label: 'Todas' },
          { key: 'users',    label: 'Usuarios' },
          { key: 'comments', label: 'Comentarios' },
        ] as { key: Tab; label: string }[]).map((tab) => (
          <TouchableOpacity
            key={tab.key}
            onPress={() => setActiveTab(tab.key)}
            className="flex-1 py-[11px] items-center border-b-2"
            style={{ borderBottomColor: activeTab === tab.key ? '#262626' : 'transparent' }}
          >
            <Text className={activeTab === tab.key
              ? 'font-body-semibold text-xs text-text-primary'
              : 'font-body text-xs text-text-secondary'}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {activeTab === 'pending'  && <TabPendientes />}
      {activeTab === 'all'      && <TabTodas />}
      {activeTab === 'users'    && <TabUsuarios />}
      {activeTab === 'comments' && <TabComentarios />}

    </SafeAreaView>
  );
}

function TopBar() {
  return (
    <View
      className="h-[52px] flex-row items-center px-2 border-b border-separator"
      style={{ backgroundColor: 'rgba(255,255,255,0.97)' }}
    >
      <TouchableOpacity onPress={() => router.back()} className="w-10 h-10 items-center justify-center rounded-full">
        <Feather name="chevron-left" size={24} color="#262626" />
      </TouchableOpacity>
      <Text className="flex-1 font-body-semibold text-base text-text-primary text-center">
        Panel Admin
      </Text>
      <View className="w-10" />
    </View>
  );
}

function StatsBar() {
  const { data: stats } = useAdminStats();

  const cells = [
    { value: stats?.pending   ?? '–', label: 'Pendientes',         accent: '#e67e22' },
    { value: stats?.todayNew  ?? '–', label: 'Nuevas hoy',         accent: null },
    { value: stats?.validated ?? '–', label: 'Total validadas',    accent: '#5b8c3a' },
    { value: stats?.users     ?? '–', label: 'Usuarios',           accent: null },
  ];

  return (
    <View className="flex-row flex-wrap bg-white border-b border-separator">
      {cells.map((cell, idx) => (
        <View key={idx} className="w-1/2 p-[14px] border-r border-b border-separator">
          <Text
            className="font-body-semibold text-[26px] leading-[30px]"
            style={{ color: cell.accent ?? '#262626' }}
          >
            {cell.value}
          </Text>
          <Text className="font-body text-xs text-text-secondary mt-[2px]">{cell.label}</Text>
        </View>
      ))}
    </View>
  );
}

function TabPendientes() {
  const { data: incidents = [], isLoading, refetch, isRefetching } = useAdminPendingIncidents();
  const changeStatus = useChangeIncidentStatus();

  const handleValidate = (inc: AdminIncident) => {
    Alert.alert(
      'Validar incidencia',
      `¿Validar "${inc.title}"? Quedará visible en el feed público.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Validar', onPress: () => changeStatus.mutate({ incidentId: inc.id, fromStatus: 'pending', toStatus: 'validated' }) },
      ]
    );
  };

  const handleReject = (inc: AdminIncident) => {
    Alert.alert(
      'Rechazar incidencia',
      `¿Rechazar "${inc.title}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Rechazar',
          style: 'destructive',
          onPress: () => changeStatus.mutate({ incidentId: inc.id, fromStatus: 'pending', toStatus: 'rejected' }),
        },
      ]
    );
  };

  if (isLoading) {
    return <View className="flex-1 items-center justify-center pt-[60px]"><ActivityIndicator color="#5b8c3a" /></View>;
  }

  return (
    <ScrollView
      className="flex-1"
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#5b8c3a" />}
    >
      {incidents.length > 0 && (
        <View
          className="flex-row items-center gap-2 px-4 py-[10px]"
          style={{ backgroundColor: '#fff8f0', borderLeftWidth: 4, borderLeftColor: '#e67e22' }}
        >
          <Feather name="alert-triangle" size={14} color="#e67e22" />
          <Text className="font-mono text-xs text-pending">
            {incidents.length} incidencia{incidents.length !== 1 ? 's' : ''} esperan revisión
          </Text>
        </View>
      )}

      {incidents.length === 0 ? (
        <View className="items-center pt-[60px] px-[40px]">
          <Feather name="check-circle" size={40} color="#5b8c3a" style={{ opacity: 0.5, marginBottom: 12 }} />
          <Text className="font-body-semibold text-[16px] text-text-primary mb-2 text-center">Todo al día</Text>
          <Text className="font-body text-sm text-text-secondary text-center leading-5">
            No hay incidencias pendientes de revisión.
          </Text>
        </View>
      ) : (
        incidents.map((inc) => (
          <ReviewCard
            key={inc.id}
            incident={inc}
            onValidate={() => handleValidate(inc)}
            onReject={() => handleReject(inc)}
          />
        ))
      )}
      <View className="h-8" />
    </ScrollView>
  );
}

function TabTodas() {
  const [filter, setFilter] = useState<string | null>(null);
  const { data: incidents = [], isLoading, refetch, isRefetching } = useAdminAllIncidents(filter);
  const changeStatus = useChangeIncidentStatus();
  const deleteIncident = useAdminDeleteIncident();

  const handleChangeStatus = (inc: AdminIncident) => {
    const options = (['validated', 'rejected', 'resolved', 'pending'] as const)
      .filter((s) => s !== inc.status)
      .map((s) => ({
        text: `Cambiar a: ${ROLE_LABELS[s] ?? s}`,
        onPress: () => changeStatus.mutate({ incidentId: inc.id, fromStatus: inc.status, toStatus: s }),
      }));

    Alert.alert(inc.title, 'Cambiar estado o eliminar', [
      ...options,
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => Alert.alert('Confirmar', '¿Eliminar esta incidencia definitivamente?', [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Eliminar', style: 'destructive', onPress: () => deleteIncident.mutate(inc.id) },
        ]),
      },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  };

  return (
    <ScrollView
      className="flex-1"
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#5b8c3a" />}
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 10, gap: 8 }}
      >
        {STATUS_FILTERS.map((f) => (
          <TouchableOpacity
            key={String(f.key)}
            onPress={() => setFilter(f.key)}
            className="px-[14px] py-[6px] rounded-full"
            style={{
              borderWidth: 1.5,
              borderColor: filter === f.key ? '#262626' : '#e8e8e8',
              backgroundColor: filter === f.key ? '#262626' : '#fafafa',
            }}
          >
            <Text className={filter === f.key
              ? 'font-body-semibold text-[12px] text-white'
              : 'font-body text-[12px] text-text-secondary'}
            >
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {isLoading ? (
        <View className="flex-1 items-center justify-center pt-[60px]"><ActivityIndicator color="#5b8c3a" /></View>
      ) : incidents.length === 0 ? (
        <View className="items-center pt-[60px] px-[40px]">
          <Text className="font-body text-sm text-text-secondary text-center">No hay incidencias con este filtro.</Text>
        </View>
      ) : (
        incidents.map((inc) => (
          <IncidentAdminRow key={inc.id} incident={inc} onAction={() => handleChangeStatus(inc)} />
        ))
      )}
      <View className="h-8" />
    </ScrollView>
  );
}

function TabUsuarios() {
  const { data: users = [], isLoading, refetch, isRefetching } = useAdminUsers();
  const changeRole = useChangeUserRole();
  const { session } = useAuthStore();

  const handleChangeRole = (user: AdminUser) => {
    if (user.id === session?.user.id) {
      Alert.alert('No permitido', 'No puedes cambiar tu propio rol.');
      return;
    }
    Alert.alert(
      user.username,
      `Rol actual: ${ROLE_LABELS[user.role] ?? user.role}`,
      [
        { text: 'Hacer ciudadano',    onPress: () => changeRole.mutate({ userId: user.id, role: 'citizen' }) },
        { text: 'Hacer moderador',    onPress: () => changeRole.mutate({ userId: user.id, role: 'moderator' }) },
        { text: 'Hacer administrador', onPress: () => changeRole.mutate({ userId: user.id, role: 'admin' }) },
        { text: 'Cancelar', style: 'cancel' },
      ]
    );
  };

  if (isLoading) {
    return <View className="flex-1 items-center justify-center pt-[60px]"><ActivityIndicator color="#5b8c3a" /></View>;
  }

  return (
    <ScrollView
      className="flex-1"
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#5b8c3a" />}
    >
      <View className="px-5 py-2 bg-surface border-b border-separator">
        <Text className="font-mono-bold text-[10px] text-text-secondary uppercase" style={{ letterSpacing: 0.8 }}>
          {users.length} usuarios registrados
        </Text>
      </View>
      {users.map((user) => (
        <UserRow key={user.id} user={user} onAction={() => handleChangeRole(user)} isSelf={user.id === session?.user.id} />
      ))}
      <View className="h-8" />
    </ScrollView>
  );
}

function TabComentarios() {
  const { data: comments = [], isLoading, refetch, isRefetching } = useAdminComments();
  const deleteComment = useAdminDeleteComment();

  const handleDelete = (comment: AdminComment) => {
    Alert.alert(
      'Eliminar comentario',
      '¿Eliminar este comentario? Esta acción no se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: () => deleteComment.mutate(comment.id) },
      ]
    );
  };

  if (isLoading) {
    return <View className="flex-1 items-center justify-center pt-[60px]"><ActivityIndicator color="#5b8c3a" /></View>;
  }

  return (
    <ScrollView
      className="flex-1"
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#5b8c3a" />}
    >
      {comments.length === 0 ? (
        <View className="items-center pt-[60px] px-[40px]">
          <Text className="font-body text-sm text-text-secondary text-center">No hay comentarios recientes.</Text>
        </View>
      ) : (
        comments.map((comment) => (
          <CommentAdminRow key={comment.id} comment={comment} onDelete={() => handleDelete(comment)} />
        ))
      )}
      <View className="h-8" />
    </ScrollView>
  );
}

function ReviewCard({ incident, onValidate, onReject }: {
  incident: AdminIncident;
  onValidate: () => void;
  onReject: () => void;
}) {
  const sortedPhotos = [...incident.photos].sort((a, b) => a.position - b.position);
  const photoUrl = sortedPhotos[0] ? getPhotoUrl(sortedPhotos[0].storage_path) : null;
  const initials = (incident.author?.username || '?').charAt(0).toUpperCase();

  return (
    <View className="bg-white border-b border-separator">
      <View className="flex-row gap-3 px-4 pt-[14px] pb-2">
        <View className="w-16 h-16 rounded-[10px] overflow-hidden shrink-0">
          {photoUrl ? (
            <Image source={{ uri: photoUrl }} className="w-16 h-16" resizeMode="cover" />
          ) : (
            <View className="w-16 h-16 items-center justify-center" style={{ backgroundColor: '#fff8f0' }}>
              <Feather name="image" size={22} color="#e67e22" style={{ opacity: 0.4 }} />
            </View>
          )}
        </View>
        <View className="flex-1">
          <Text className="font-body-semibold text-sm text-text-primary leading-[18px] mb-1" numberOfLines={2}>
            {incident.title}
          </Text>
          <View className="flex-row items-center gap-[6px]">
            <View className="w-[18px] h-[18px] rounded-full bg-leaf items-center justify-center">
              <Text className="font-body-semibold text-[9px] text-white">{initials}</Text>
            </View>
            <Text className="font-mono text-[10px] text-text-secondary">
              {incident.author?.username ?? 'Usuario'} · {timeAgo(incident.created_at)}
            </Text>
          </View>
          {incident.address && (
            <View className="flex-row items-center gap-1 mt-[2px]">
              <Feather name="map-pin" size={10} color="#8e8e8e" />
              <Text className="font-body text-[10px] text-text-secondary flex-1" numberOfLines={1}>
                {incident.address}
              </Text>
            </View>
          )}
        </View>
      </View>

      {incident.description ? (
        <Text
          className="font-body text-[12px] leading-[18px] px-4 pb-[10px] border-b"
          style={{ color: '#6a6a6a', borderBottomColor: '#f5f5f5' }}
          numberOfLines={3}
        >
          {incident.description}
        </Text>
      ) : null}

      <View className="flex-row items-center gap-2 px-4 py-[10px]">
        <TouchableOpacity onPress={onValidate} className="flex-row items-center gap-[5px] bg-leaf px-[14px] py-2 rounded-md">
          <Feather name="check" size={14} color="#fff" />
          <Text className="font-body-semibold text-[12px] text-white">Validar</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={onReject} className="flex-row items-center gap-[5px] bg-rejected px-[14px] py-2 rounded-md">
          <Feather name="x" size={14} color="#fff" />
          <Text className="font-body-semibold text-[12px] text-white">Rechazar</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => router.push(`/incident/${incident.id}` as any)}
          className="ml-auto"
        >
          <Text className="font-mono text-[11px] text-text-secondary underline">Ver →</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function IncidentAdminRow({ incident, onAction }: { incident: AdminIncident; onAction: () => void }) {
  const sortedPhotos = [...incident.photos].sort((a, b) => a.position - b.position);
  const photoUrl = sortedPhotos[0] ? getPhotoUrl(sortedPhotos[0].storage_path) : null;
  const color = STATUS_COLORS[incident.status] ?? '#8e8e8e';

  return (
    <TouchableOpacity
      className="flex-row items-center gap-3 px-4 py-3 bg-white border-b border-separator"
      onPress={() => router.push(`/incident/${incident.id}` as any)}
      activeOpacity={0.85}
    >
      <View className="w-12 h-12 rounded-[10px] overflow-hidden shrink-0">
        {photoUrl ? (
          <Image source={{ uri: photoUrl }} className="w-12 h-12" resizeMode="cover" />
        ) : (
          <View className="w-12 h-12 items-center justify-center bg-surface-card">
            <Feather name="image" size={16} color="#c7c7c7" />
          </View>
        )}
      </View>
      <View className="flex-1 min-w-0">
        <Text className="font-body-semibold text-sm text-text-primary mb-[2px]" numberOfLines={1}>
          {incident.title}
        </Text>
        <Text className="font-mono text-[10px] text-text-secondary mb-1">
          {incident.author?.username ?? '—'} · {timeAgo(incident.created_at)}
        </Text>
        <View className="self-start px-[7px] py-[2px] rounded-full" style={{ backgroundColor: `${color}22` }}>
          <Text className="font-body-semibold text-[9px]" style={{ color, letterSpacing: 0.2 }}>
            {incident.status === 'pending' ? 'Pendiente' :
             incident.status === 'validated' ? 'Validada' :
             incident.status === 'rejected' ? 'Rechazada' : 'Resuelta'}
          </Text>
        </View>
      </View>
      <TouchableOpacity onPress={onAction} className="w-8 h-8 items-center justify-center" hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
        <Feather name="more-horizontal" size={18} color="#8e8e8e" />
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

function UserRow({ user, onAction, isSelf }: { user: AdminUser; onAction: () => void; isSelf: boolean }) {
  const initials = (user.username || '?').charAt(0).toUpperCase();
  const roleColor = user.role === 'admin' ? '#5b8c3a' : user.role === 'moderator' ? '#2d6a9f' : '#8e8e8e';

  return (
    <View className="flex-row items-center gap-3 px-4 py-3 bg-white border-b border-separator">
      <View className="w-11 h-11 rounded-full bg-leaf items-center justify-center overflow-hidden shrink-0">
        {user.avatar_url ? (
          <Image source={{ uri: user.avatar_url }} className="w-11 h-11 rounded-full" />
        ) : (
          <Text className="font-body-semibold text-[16px] text-white">{initials}</Text>
        )}
      </View>
      <View className="flex-1 min-w-0">
        <View className="flex-row items-center gap-[6px]">
          <Text className="font-body-semibold text-sm text-text-primary mb-[2px]" numberOfLines={1}>
            {user.username}
          </Text>
          {isSelf && <Text className="font-mono text-[9px] text-text-secondary">Tú</Text>}
        </View>
        <Text className="font-mono text-[10px]" style={{ color: roleColor }}>
          {ROLE_LABELS[user.role] ?? user.role}
        </Text>
      </View>
      {!isSelf && (
        <TouchableOpacity onPress={onAction} className="w-8 h-8 items-center justify-center" hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Feather name="more-horizontal" size={18} color="#8e8e8e" />
        </TouchableOpacity>
      )}
    </View>
  );
}

function CommentAdminRow({ comment, onDelete }: { comment: AdminComment; onDelete: () => void }) {
  const initials = (comment.author?.username || '?').charAt(0).toUpperCase();

  return (
    <View className="bg-white border-b border-separator px-4 py-3">
      <View className="flex-row items-center gap-2 mb-2">
        <View className="w-6 h-6 rounded-full bg-leaf items-center justify-center shrink-0">
          <Text className="font-body-semibold text-[10px] text-white">{initials}</Text>
        </View>
        <View className="flex-1">
          <Text className="font-body-semibold text-[12px] text-text-primary">
            {comment.author?.username ?? 'Usuario'}
          </Text>
          <Text className="font-body text-[10px] text-text-secondary" numberOfLines={1}>
            en: {comment.incident?.title ?? '—'}
          </Text>
        </View>
        <Text className="font-mono text-[10px] text-text-tertiary">{timeAgo(comment.created_at)}</Text>
      </View>
      <View
        className="bg-surface-card rounded-[10px] p-[10px] mb-2"
        style={{ borderLeftWidth: 3, borderLeftColor: '#e8e8e8' }}
      >
        <Text className="font-body text-sm text-text-primary leading-[19px]" numberOfLines={4}>
          {comment.body}
        </Text>
      </View>
      <TouchableOpacity
        onPress={onDelete}
        className="flex-row items-center gap-[5px] self-start px-[10px] py-[5px] rounded-md bg-danger-bg"
        style={{ borderWidth: 1.5, borderColor: '#f5c0ba' }}
      >
        <Feather name="trash-2" size={13} color="#c0392b" />
        <Text className="font-body-semibold text-[11px] text-rejected">Eliminar</Text>
      </TouchableOpacity>
    </View>
  );
}
