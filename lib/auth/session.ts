import { User } from '@/types';
import { createClient } from '@/lib/supabase/client';

export async function getAuthSession(): Promise<User | null> {
  const supabase = createClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return null;

  // Ambil profil dari tabel profiles
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', session.user.id)
    .single();

  if (!profile) return null;

  return {
    id: profile.id,
    username: profile.username,
    nama: profile.full_name,
    role: profile.role,
    kelasWali: profile.homeroom_class,
    isAdmin: profile.role === 'ADMIN' || profile.role === 'DEVELOPER',
    createdAt: profile.created_at,
  };
}

export async function clearClientSession(): Promise<void> {
  const supabase = createClient();
  await supabase.auth.signOut();
}
