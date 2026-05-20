import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';

export type UserProfile = {
  id: string;
  username: string;
  avatar_url: string | null;
  role: 'citizen' | 'moderator' | 'admin';
  created_at: string;
  email: string | undefined;
};

export function useProfile() {
  const session = useAuthStore((s) => s.session);
  const userId = session?.user.id;
  const email = session?.user.email;

  return useQuery({
    queryKey: ['profile', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, username, avatar_url, role, created_at')
        .eq('id', userId!)
        .single();
      if (error) throw error;
      return { ...(data as Omit<UserProfile, 'email'>), email } as UserProfile;
    },
    enabled: !!userId,
    staleTime: 5 * 60 * 1000,
  });
}
