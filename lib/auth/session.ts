import { User } from '@/types';
import { createClient } from '@/lib/supabase/client';

export async function getAuthSession(): Promise<User | null> {
  try {
    const supabase = createClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) return null;

    // Ambil profil dari tabel profiles
    let profile: any = null;
    try {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .maybeSingle();
      profile = data;
    } catch {
      profile = null;
    }

    const metadata = session.user.user_metadata || {};
    const role = profile?.role || metadata.role || 'guru';

    return {
      id: session.user.id,
      username:
        profile?.username ||
        metadata.username ||
        session.user.email?.split('@')[0] ||
        'user',
      nama: profile?.full_name || metadata.full_name || 'Pengguna',
      role: role,
      mapel: profile?.subject || metadata.subject,
      noHp: profile?.phone || metadata.phone || '',
      kelasWali: profile?.homeroom_class || metadata.homeroom_class,
      isAdmin: role === 'admin',
      fotoUrl: profile?.avatar_url || metadata.avatar_url || undefined,
      createdAt: profile?.created_at || session.user.created_at,
    };
  } catch (e) {
    console.warn('Error fetching auth session:', e);
    return null;
  }
}

export async function clearClientSession(): Promise<void> {
  const supabase = createClient();
  await supabase.auth.signOut();
}
