import { useQuery, useMutation } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import { queryClient } from '../lib/queryClient';
import { incidentKeys } from './incidents';
import { sendStatusChangeNotification } from '../lib/notifications';

export type AdminIncident = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  address: string | null;
  created_at: string;
  user_id: string;
  author: { username: string; avatar_url: string | null } | null;
  photos: { id: string; storage_path: string; position: number }[];
};

export type AdminUser = {
  id: string;
  username: string;
  avatar_url: string | null;
  role: string;
  created_at: string;
};

export type AdminComment = {
  id: string;
  body: string;
  created_at: string;
  user_id: string;
  incident_id: string;
  author: { username: string; avatar_url: string | null } | null;
  incident: { title: string } | null;
};

const ADMIN_SELECT = `
  id, title, description, status, address, created_at, user_id,
  author:profiles!user_id(username, avatar_url),
  photos:incident_photos(id, storage_path, position)
` as const;

export function useAdminStats() {
  const session = useAuthStore((s) => s.session);
  return useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: async () => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const [pending, todayNew, validated, users] = await Promise.all([
        supabase.from('incidents').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
        supabase.from('incidents').select('*', { count: 'exact', head: true }).gte('created_at', today.toISOString()),
        supabase.from('incidents').select('*', { count: 'exact', head: true }).in('status', ['validated', 'resolved']),
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
      ]);

      return {
        pending:  pending.count  ?? 0,
        todayNew: todayNew.count ?? 0,
        validated: validated.count ?? 0,
        users:    users.count    ?? 0,
      };
    },
    enabled: !!session,
    staleTime: 60_000,
  });
}

export function useAdminPendingIncidents() {
  const session = useAuthStore((s) => s.session);
  return useQuery({
    queryKey: ['admin', 'pending'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('incidents')
        .select(ADMIN_SELECT)
        .eq('status', 'pending')
        .order('created_at', { ascending: true })
        .limit(50);
      if (error) throw error;
      return (data ?? []) as unknown as AdminIncident[];
    },
    enabled: !!session,
  });
}

export function useAdminAllIncidents(statusFilter: string | null) {
  const session = useAuthStore((s) => s.session);
  return useQuery({
    queryKey: ['admin', 'all', statusFilter],
    queryFn: async () => {
      let q = supabase
        .from('incidents')
        .select(ADMIN_SELECT)
        .order('created_at', { ascending: false })
        .limit(60);
      if (statusFilter) q = q.eq('status', statusFilter);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as unknown as AdminIncident[];
    },
    enabled: !!session,
  });
}

export function useChangeIncidentStatus() {
  const session = useAuthStore((s) => s.session);
  return useMutation({
    mutationFn: async ({
      incidentId,
      fromStatus,
      toStatus,
      note = null,
    }: {
      incidentId: string;
      fromStatus: string;
      toStatus: string;
      note?: string | null;
    }) => {
      const userId = session?.user.id;
      if (!userId) throw new Error('Not authenticated');

      const { data: ownerData } = await supabase
        .from('incidents')
        .select('user_id')
        .eq('id', incidentId)
        .single();

      const { error: upErr } = await supabase
        .from('incidents')
        .update({ status: toStatus })
        .eq('id', incidentId);
      if (upErr) throw upErr;

      const { error: histErr } = await supabase
        .from('incident_status_history')
        .insert({ incident_id: incidentId, changed_by: userId, from_status: fromStatus, to_status: toStatus, note });
      if (histErr) throw histErr;

      if (ownerData?.user_id) {
        supabase
          .from('profiles')
          .select('push_token')
          .eq('id', ownerData.user_id)
          .single()
          .then(({ data }) => {
            if (data?.push_token) {
              sendStatusChangeNotification(data.push_token, toStatus).catch(() => {});
            }
          });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      queryClient.invalidateQueries({ queryKey: incidentKeys.feed });
      queryClient.invalidateQueries({ queryKey: incidentKeys.map });
    },
  });
}

export function useAdminDeleteIncident() {
  return useMutation({
    mutationFn: async (incidentId: string) => {
      const { error } = await supabase.from('incidents').delete().eq('id', incidentId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      queryClient.invalidateQueries({ queryKey: incidentKeys.feed });
      queryClient.invalidateQueries({ queryKey: incidentKeys.map });
    },
  });
}

export function useAdminUsers() {
  const session = useAuthStore((s) => s.session);
  return useQuery({
    queryKey: ['admin', 'users'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, username, avatar_url, role, created_at')
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data ?? []) as AdminUser[];
    },
    enabled: !!session,
  });
}

export function useChangeUserRole() {
  return useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: string }) => {
      const { error } = await supabase
        .from('profiles')
        .update({ role })
        .eq('id', userId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
  });
}

export function useAdminComments() {
  const session = useAuthStore((s) => s.session);
  return useQuery({
    queryKey: ['admin', 'comments'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('comments')
        .select('id, body, created_at, user_id, incident_id, author:profiles!user_id(username, avatar_url), incident:incidents!incident_id(title)')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data ?? []) as unknown as AdminComment[];
    },
    enabled: !!session,
  });
}

export function useAdminDeleteComment() {
  return useMutation({
    mutationFn: async (commentId: string) => {
      const { error } = await supabase.from('comments').delete().eq('id', commentId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'comments'] });
    },
  });
}
