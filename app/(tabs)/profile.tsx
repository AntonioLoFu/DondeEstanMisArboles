import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { useAuthStore } from '../../store/authStore';
import { useMyIncidents, useDeleteIncident } from '../../hooks/incidents';
import { useProfile } from '../../hooks/profile';
import { getPhotoUrl } from '../../lib/supabase';
import { IncidentWithDetails } from '../../types/incident';

type Tab = 'incidents' | 'settings';

const STATUS_CONFIG = {
  pending:   { label: 'Pendiente',  color: '#e67e22', bg: '#fff8f0', border: '#fde8c8' },
  validated: { label: 'Validada',   color: '#5b8c3a', bg: '#f0f7ea', border: '#c8e6b0' },
  resolved:  { label: 'Resuelta',   color: '#2d6a9f', bg: '#e8f3f8', border: '#b8d8f0' },
  rejected:  { label: 'Rechazada',  color: '#c0392b', bg: '#fef0f0', border: '#f5c0ba' },
} as const;

function formatMemberSince(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return 'hoy';
  if (days === 1) return 'ayer';
  if (days < 30) return `hace ${days}d`;
  return new Date(dateStr).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}

export default function ProfileScreen() {
  const { session, signOut, role } = useAuthStore();
  const [activeTab, setActiveTab] = useState<Tab>('incidents');

  const { data: profile, isLoading: profileLoading } = useProfile();
  const { data: myIncidents = [], isLoading: incidentsLoading } = useMyIncidents();
  const deleteIncident = useDeleteIncident();

  const isLoading = profileLoading || incidentsLoading;

  const stats = {
    total:     myIncidents.length,
    validated: myIncidents.filter((i) => i.status === 'validated' || i.status === 'resolved').length,
    pending:   myIncidents.filter((i) => i.status === 'pending').length,
    likes:     myIncidents.reduce((sum, i) => sum + i.vote_count, 0),
  };

  const sections = [
    { key: 'pending',   ...STATUS_CONFIG.pending,   canEdit: true,  data: myIncidents.filter((i) => i.status === 'pending') },
    { key: 'validated', ...STATUS_CONFIG.validated,  canEdit: false, data: myIncidents.filter((i) => i.status === 'validated') },
    { key: 'resolved',  ...STATUS_CONFIG.resolved,   canEdit: false, data: myIncidents.filter((i) => i.status === 'resolved') },
    { key: 'rejected',  ...STATUS_CONFIG.rejected,   canEdit: false, data: myIncidents.filter((i) => i.status === 'rejected') },
  ].filter((s) => s.data.length > 0);

  const handleDelete = (incident: IncidentWithDetails) => {
    Alert.alert(
      'Eliminar incidencia',
      `¿Eliminar "${incident.title}"? Esta acción no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: () => deleteIncident.mutate(incident.id) },
      ]
    );
  };

  const handleSignOut = () => {
    Alert.alert(
      'Cerrar sesión',
      '¿Seguro que quieres cerrar sesión?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Salir', style: 'destructive', onPress: () => { signOut(); router.replace('/(auth)/login'); } },
      ]
    );
  };

  const initials = (profile?.username || session?.user.email || '?').charAt(0).toUpperCase();

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>

      <View
        className="h-[52px] border-b border-separator px-5 justify-center"
        style={{ backgroundColor: 'rgba(255,255,255,0.97)' }}
      >
        <Text className="font-body-semibold text-base text-text-primary" numberOfLines={1}>
          {profile?.username ?? 'Perfil'}
        </Text>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#5b8c3a" />
        </View>
      ) : (
        <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>

          <View className="bg-white pt-7 pb-5 px-5 items-center border-b border-separator">
            <LinearGradient
              colors={['#5b8c3a', '#9cc040', '#5b8c3a']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ width: 90, height: 90, borderRadius: 45, padding: 3, marginBottom: 14, alignItems: 'center', justifyContent: 'center' }}
            >
              <View className="w-[84px] h-[84px] rounded-full bg-leaf items-center justify-center border-[3px] border-white overflow-hidden">
                {profile?.avatar_url ? (
                  <Image source={{ uri: profile.avatar_url }} style={{ width: '100%', height: '100%', borderRadius: 42 }} />
                ) : (
                  <Text className="font-display-bold text-white" style={{ fontSize: 34, lineHeight: 38 }}>{initials}</Text>
                )}
              </View>
            </LinearGradient>

            <Text className="font-body-semibold text-lg text-text-primary mb-[3px]">
              {profile?.username ?? '—'}
            </Text>
            <Text className="font-body text-sm text-text-secondary mb-[3px]">
              {profile?.email ?? session?.user.email ?? ''}
            </Text>
            {profile?.created_at && (
              <Text className="font-mono text-[10px] text-text-tertiary">
                Miembro desde {formatMemberSince(profile.created_at)}
              </Text>
            )}

            {profile?.role && profile.role !== 'citizen' && (
              <View className="flex-row items-center gap-1 mt-[10px] px-[10px] py-1 rounded-full bg-avatar-green border border-validated-border">
                <Feather
                  name={profile.role === 'admin' ? 'shield' : 'eye'}
                  size={11}
                  color={profile.role === 'admin' ? '#5b8c3a' : '#2d6a9f'}
                />
                <Text
                  className="font-body-semibold text-xs"
                  style={{ color: profile.role === 'admin' ? '#5b8c3a' : '#2d6a9f' }}
                >
                  {profile.role === 'admin' ? 'Administrador' : 'Moderador'}
                </Text>
              </View>
            )}
          </View>

          <View className="flex-row bg-white border-b border-separator">
            {[
              { value: stats.total,     label: 'Reportes',    color: '#5b8c3a' },
              { value: stats.validated, label: 'Validadas',   color: null },
              { value: stats.pending,   label: 'Pendientes',  color: '#e67e22' },
              { value: stats.likes,     label: 'Likes recib.', color: null },
            ].map((stat, idx) => (
              <View
                key={idx}
                className="flex-1 py-[14px] items-center"
                style={idx < 3 ? { borderRightWidth: 1, borderRightColor: '#f0f0f0' } : undefined}
              >
                <Text
                  className="font-body-semibold text-[22px] leading-[26px] text-text-primary"
                  style={stat.color ? { color: stat.color } : undefined}
                >
                  {stat.value}
                </Text>
                <Text className="font-body text-[10px] text-text-secondary mt-[2px] text-center">
                  {stat.label}
                </Text>
              </View>
            ))}
          </View>

          <View className="flex-row bg-white border-b border-separator">
            {(['incidents', 'settings'] as Tab[]).map((tab) => (
              <TouchableOpacity
                key={tab}
                onPress={() => setActiveTab(tab)}
                className="flex-1 py-[13px] items-center border-b-2"
                style={{ borderBottomColor: activeTab === tab ? '#262626' : 'transparent' }}
              >
                <Text
                  className={activeTab === tab ? 'font-body-semibold text-sm text-text-primary' : 'font-body text-sm text-text-secondary'}
                >
                  {tab === 'incidents' ? 'Mis reportes' : 'Ajustes'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {activeTab === 'incidents' && (
            <View>
              {sections.length === 0 ? (
                <View className="items-center pt-[60px] px-10">
                  <Text style={{ fontSize: 40, opacity: 0.35, marginBottom: 12 }}>🌱</Text>
                  <Text className="font-display-semibold text-xl text-forest mb-2 text-center">Sin incidencias aún</Text>
                  <Text className="font-body text-sm text-text-secondary text-center leading-5 mb-6">
                    Cuando reportes tu primera incidencia aparecerá aquí.
                  </Text>
                  <TouchableOpacity
                    onPress={() => router.navigate('/(tabs)/report')}
                    className="bg-leaf px-6 py-[11px] rounded-lg"
                  >
                    <Text className="font-body-semibold text-sm text-white">Reportar ahora</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                sections.map((section) => (
                  <View key={section.key}>
                    <View
                      className="px-5 py-2 border-b"
                      style={{ backgroundColor: section.bg, borderBottomColor: section.border }}
                    >
                      <Text className="font-mono-bold text-[10px] uppercase tracking-[0.8px]" style={{ color: section.color }}>
                        {section.data.length} {section.label.toLowerCase()}{section.data.length !== 1 ? 's' : ''}
                      </Text>
                    </View>

                    {section.data.map((incident) => (
                      <IncidentRow
                        key={incident.id}
                        incident={incident}
                        canEdit={section.canEdit}
                        statusColor={section.color}
                        statusBg={section.bg}
                        statusLabel={section.label}
                        onDelete={() => handleDelete(incident)}
                        onEdit={() => router.push(`/edit-incident/${incident.id}` as any)}
                      />
                    ))}
                  </View>
                ))
              )}
              <View className="h-8" />
            </View>
          )}

          {activeTab === 'settings' && (
            <View>
              {role === 'admin' && (
                <>
                  <View className="h-4" />
                  <Text className="font-mono text-[10px] text-text-secondary uppercase tracking-[0.8px] px-5 pb-1">
                    Administración
                  </Text>
                  <SettingsRow icon="shield" label="Panel de administración" onPress={() => router.push('/admin' as any)} />
                </>
              )}

              <View className="h-4" />
              <Text className="font-mono text-[10px] text-text-secondary uppercase tracking-[0.8px] px-5 pb-1">Cuenta</Text>
              <SettingsRow icon="user" label="Editar perfil" onPress={() => {}} />
              <SettingsRow icon="lock" label="Cambiar contraseña" onPress={() => {}} />
              <SettingsRow icon="bell" label="Notificaciones" onPress={() => {}} />

              <View className="h-4" />
              <Text className="font-mono text-[10px] text-text-secondary uppercase tracking-[0.8px] px-5 pb-1">Aplicación</Text>
              <SettingsRow icon="info" label="Acerca de la app" onPress={() => {}} />

              <View className="h-4" />
              <SettingsRow icon="log-out" label="Cerrar sesión" onPress={handleSignOut} danger />
              <View className="h-12" />
            </View>
          )}

        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function IncidentRow({
  incident, canEdit, statusColor, statusBg, statusLabel,
  onDelete, onEdit,
}: {
  incident: IncidentWithDetails;
  canEdit: boolean;
  statusColor: string;
  statusBg: string;
  statusLabel: string;
  onDelete: () => void;
  onEdit: () => void;
}) {
  const photoUrl = incident.photos[0] ? getPhotoUrl(incident.photos[0].storage_path) : null;

  return (
    <TouchableOpacity
      className="flex-row items-center gap-3 px-4 py-3 bg-white border-b border-separator"
      onPress={() => router.push(`/incident/${incident.id}` as any)}
      activeOpacity={0.85}
    >
      <View className="w-[54px] h-[54px] rounded-[10px] overflow-hidden flex-shrink-0">
        {photoUrl ? (
          <Image source={{ uri: photoUrl }} style={{ width: 54, height: 54 }} resizeMode="cover" />
        ) : (
          <View className="w-[54px] h-[54px] items-center justify-center" style={{ backgroundColor: statusBg }}>
            <Feather name="image" size={18} color={statusColor} style={{ opacity: 0.5 }} />
          </View>
        )}
      </View>

      <View className="flex-1 min-w-0">
        <Text className="font-body-semibold text-sm text-text-primary mb-[2px]" numberOfLines={1}>
          {incident.title}
        </Text>
        <Text className="font-body text-xs text-text-secondary mb-[6px]">
          {timeAgo(incident.created_at)}
          {incident.vote_count > 0 ? `  ·  ❤️ ${incident.vote_count}` : ''}
          {incident.comment_count > 0 ? `  ·  💬 ${incident.comment_count}` : ''}
        </Text>
        <View className="flex-row items-center gap-2">
          <View className="px-[7px] py-[2px] rounded-full" style={{ backgroundColor: `${statusColor}22` }}>
            <Text className="font-body-semibold text-[9px]" style={{ color: statusColor, letterSpacing: 0.2 }}>
              {statusLabel}
            </Text>
          </View>
          {canEdit && (
            <View className="flex-row gap-[6px]">
              <TouchableOpacity
                onPress={onEdit}
                className="w-7 h-7 rounded-md border-[1.5px] border-border-light items-center justify-center bg-white"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Feather name="edit-2" size={13} color="#8e8e8e" />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={onDelete}
                className="w-7 h-7 rounded-md border-[1.5px] border-rejected-border items-center justify-center bg-danger-bg"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Feather name="trash-2" size={13} color="#c0392b" />
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>

      <Feather name="chevron-right" size={16} color="#c7c7c7" style={{ marginLeft: 4 }} />
    </TouchableOpacity>
  );
}

function SettingsRow({
  icon, label, onPress, danger = false,
}: {
  icon: React.ComponentProps<typeof Feather>['name'];
  label: string;
  onPress: () => void;
  danger?: boolean;
}) {
  return (
    <TouchableOpacity
      className="flex-row items-center gap-[14px] px-5 py-[14px] bg-white border-b border-separator"
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View
        className="w-[34px] h-[34px] rounded-[9px] items-center justify-center"
        style={{ backgroundColor: danger ? '#fef0f0' : '#f5f5f5' }}
      >
        <Feather name={icon} size={16} color={danger ? '#c0392b' : '#262626'} />
      </View>
      <Text
        className="flex-1 font-body text-sm"
        style={{ color: danger ? '#c0392b' : '#262626' }}
      >
        {label}
      </Text>
      <Feather name="chevron-right" size={16} color="#c7c7c7" />
    </TouchableOpacity>
  );
}
