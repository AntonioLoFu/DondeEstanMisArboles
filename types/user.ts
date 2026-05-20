export type UserRole = 'citizen' | 'moderator' | 'admin';

export interface Profile {
  id: string;
  username: string;
  avatar_url: string | null;
  bio: string | null;
  role: UserRole;
  points: number;
  created_at: string;
}
