import { useInfiniteQuery, useMutation, useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { queryClient } from '../lib/queryClient';
import { useAuthStore } from '../store/authStore';
import {
  CreateIncidentPayload,
  IncidentWithDetails,
} from '../types/incident';

export const incidentKeys = {
  feed: ['incidents', 'feed'] as const,
  map:  ['incidents', 'map'] as const,
  mine: (userId: string) => ['incidents', 'mine', userId] as const,
  detail: (id: string) => ['incidents', id] as const,
};

const INCIDENT_SELECT = `
  id, title, description, status, lat, lng, address, created_at, updated_at, user_id,
  author:profiles!user_id(username, avatar_url),
  photos:incident_photos(id, storage_path, position),
  votes(user_id),
  comments(id)
` as const;

type RawRow = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  lat: number;
  lng: number;
  address: string | null;
  created_at: string;
  updated_at: string;
  user_id: string;
  author: { username: string; avatar_url: string | null } | null;
  photos: { id: string; storage_path: string; position: number }[];
  votes: { user_id: string }[];
  comments: { id: string }[];
};

function toDetails(row: RawRow, currentUserId: string | null): IncidentWithDetails {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status as IncidentWithDetails['status'],
    lat: row.lat,
    lng: row.lng,
    address: row.address,
    created_at: row.created_at,
    updated_at: row.updated_at,
    user_id: row.user_id,
    author: row.author ?? { username: '', avatar_url: null },
    photos: [...row.photos].sort((a, b) => a.position - b.position),
    vote_count: row.votes.length,
    has_voted: currentUserId
      ? row.votes.some((v) => v.user_id === currentUserId)
      : false,
    comment_count: row.comments.length,
  };
}

const PAGE_SIZE = 10;

export function useIncidents() {
  const session = useAuthStore((s) => s.session);
  const userId = session?.user.id ?? null;

  return useInfiniteQuery({
    queryKey: incidentKeys.feed,
    queryFn: async ({ pageParam }) => {
      const from = (pageParam as number) * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;

      const { data, error } = await supabase
        .from('incidents')
        .select(INCIDENT_SELECT)
        .in('status', ['validated', 'resolved'])
        .order('created_at', { ascending: false })
        .range(from, to);

      if (error) throw error;
      return (data as unknown as RawRow[]).map((row) => toDetails(row, userId));
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length === PAGE_SIZE ? allPages.length : undefined,
    enabled: session !== undefined,
    retry: 1,
    retryDelay: 500,
  });
}

export function useIncidentsMap() {
  const session = useAuthStore((s) => s.session);
  const userId = session?.user.id ?? null;

  return useQuery({
    queryKey: incidentKeys.map,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('incidents')
        .select(INCIDENT_SELECT)
        .in('status', ['validated', 'resolved'])
        .order('created_at', { ascending: false })
        .limit(500);

      if (error) throw error;
      return (data as unknown as RawRow[]).map((row) => toDetails(row, userId));
    },
    enabled: session !== undefined,
    retry: 1,
  });
}

export function useIncident(id: string) {
  const session = useAuthStore((s) => s.session);
  const userId = session?.user.id ?? null;

  return useQuery({
    queryKey: incidentKeys.detail(id),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('incidents')
        .select(INCIDENT_SELECT)
        .eq('id', id)
        .single();

      if (error) throw error;
      return toDetails(data as unknown as RawRow, userId);
    },
    enabled: !!id && session !== undefined,
    retry: 1,
  });
}

type CommentRow = {
  id: string;
  body: string;
  created_at: string;
  user_id: string;
  author: { username: string; avatar_url: string | null } | null;
};

export function useIncidentComments(incidentId: string) {
  const session = useAuthStore((s) => s.session);
  return useQuery({
    queryKey: ['incidents', incidentId, 'comments'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('comments')
        .select('id, body, created_at, user_id, author:profiles!user_id(username, avatar_url)')
        .eq('incident_id', incidentId)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as CommentRow[];
    },
    enabled: !!incidentId && session !== undefined,
    retry: 1,
  });
}

type HistoryRow = {
  id: string;
  from_status: string | null;
  to_status: string;
  note: string | null;
  created_at: string;
  moderator: { username: string } | null;
};

export function useIncidentStatusHistory(incidentId: string) {
  const session = useAuthStore((s) => s.session);
  return useQuery({
    queryKey: ['incidents', incidentId, 'history'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('incident_status_history')
        .select('id, from_status, to_status, note, created_at, moderator:profiles!changed_by(username)')
        .eq('incident_id', incidentId)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as HistoryRow[];
    },
    enabled: !!incidentId && !!session,
    retry: 1,
  });
}

export function useToggleVote(incidentId: string) {
  const session = useAuthStore((s) => s.session);
  return useMutation({
    mutationFn: async (currentlyVoted: boolean) => {
      const userId = session?.user.id;
      if (!userId) throw new Error('Not authenticated');
      if (currentlyVoted) {
        const { error } = await supabase
          .from('votes')
          .delete()
          .eq('incident_id', incidentId)
          .eq('user_id', userId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('votes')
          .insert({ incident_id: incidentId, user_id: userId });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: incidentKeys.detail(incidentId) });
      queryClient.invalidateQueries({ queryKey: incidentKeys.feed });
    },
  });
}

export function useAddComment(incidentId: string) {
  const session = useAuthStore((s) => s.session);
  return useMutation({
    mutationFn: async (body: string) => {
      const userId = session?.user.id;
      if (!userId) throw new Error('Not authenticated');
      const { error } = await supabase
        .from('comments')
        .insert({ incident_id: incidentId, user_id: userId, body: body.trim() });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incidents', incidentId, 'comments'] });
      queryClient.invalidateQueries({ queryKey: incidentKeys.detail(incidentId) });
    },
  });
}

export function useMyIncidents() {
  const session = useAuthStore((s) => s.session);
  const userId = session?.user.id;

  return useQuery({
    queryKey: incidentKeys.mine(userId ?? ''),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('incidents')
        .select(INCIDENT_SELECT)
        .eq('user_id', userId!)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data as unknown as RawRow[]).map((row) => toDetails(row, userId ?? null));
    },
    enabled: !!userId,
  });
}

export function useDeleteIncident() {
  const session = useAuthStore((s) => s.session);
  return useMutation({
    mutationFn: async (incidentId: string) => {
      const userId = session?.user.id;
      if (!userId) throw new Error('Not authenticated');
      const { error } = await supabase
        .from('incidents')
        .delete()
        .eq('id', incidentId)
        .eq('user_id', userId)
        .eq('status', 'pending');
      if (error) throw error;
    },
    onSuccess: () => {
      const userId = session?.user.id;
      if (userId) queryClient.invalidateQueries({ queryKey: incidentKeys.mine(userId) });
    },
  });
}

export function useUpdateIncident(incidentId: string) {
  const session = useAuthStore((s) => s.session);
  return useMutation({
    mutationFn: async (payload: { title: string; description: string | null }) => {
      const userId = session?.user.id;
      if (!userId) throw new Error('Not authenticated');
      const { error } = await supabase
        .from('incidents')
        .update({ title: payload.title, description: payload.description })
        .eq('id', incidentId)
        .eq('user_id', userId)
        .eq('status', 'pending');
      if (error) throw error;
    },
    onSuccess: () => {
      const userId = session?.user.id;
      if (userId) {
        queryClient.invalidateQueries({ queryKey: incidentKeys.mine(userId) });
        queryClient.invalidateQueries({ queryKey: incidentKeys.detail(incidentId) });
      }
    },
  });
}

export function useCreateIncident() {
  const session = useAuthStore((s) => s.session);

  return useMutation({
    mutationFn: async (payload: CreateIncidentPayload) => {
      const userId = session?.user.id;
      if (!userId) throw new Error('Not authenticated');

      const { data: incident, error: incidentError } = await supabase
        .from('incidents')
        .insert({
          user_id: userId,
          title: payload.title,
          description: payload.description ?? null,
          lat: payload.lat,
          lng: payload.lng,
          address: payload.address ?? null,
        })
        .select('id')
        .single();

      if (incidentError) throw incidentError;

      if (payload.photos.length > 0) {
        const { error: photosError } = await supabase
          .from('incident_photos')
          .insert(
            payload.photos.map((storage_path, position) => ({
              incident_id: incident.id,
              storage_path,
              position,
            }))
          );
        if (photosError) throw photosError;
      }

      return incident.id as string;
    },
    onSuccess: (_, __, _ctx) => {
      const userId = session?.user.id;
      if (userId) {
        queryClient.invalidateQueries({ queryKey: incidentKeys.mine(userId) });
      }
    },
  });
}
