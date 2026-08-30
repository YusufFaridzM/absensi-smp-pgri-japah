import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(req: NextRequest) {
  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }
    const { identifier } = body;

    if (!identifier || !identifier.trim()) {
      return NextResponse.json({ error: 'Username atau email wajib diisi.' }, { status: 400 });
    }

    const cleanInput = identifier.trim();

    // 1. Jika input sudah berformat email, langsung kembalikan
    if (cleanInput.includes('@')) {
      return NextResponse.json({
        email: cleanInput.toLowerCase(),
      });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    const supabase = createClient(supabaseUrl, supabaseAnonKey);

    // 2. Cari di tabel profiles berdasarkan username atau full_name
    const { data: profile } = await supabase
      .from('profiles')
      .select('id, username, full_name')
      .or(`username.ilike.${cleanInput},full_name.ilike.${cleanInput}`)
      .limit(1)
      .maybeSingle();

    if (serviceRoleKey) {
      const adminClient = createClient(supabaseUrl, serviceRoleKey);

      // Jika profile ID ditemukan, ambil email dari auth.users
      if (profile?.id) {
        const { data: authUser, error: authError } = await (adminClient as any).auth.admin.getUserById(profile.id);
        if (!authError && authUser?.user?.email) {
          return NextResponse.json({
            email: authUser.user.email,
          });
        }
      }

      // Jika profil tidak berelasi langsung, cari di seluruh daftar user auth.users via metadata
      try {
        const { data: userData } = await (adminClient as any).auth.admin.listUsers();
        if (userData?.users) {
          const matchUser = userData.users.find(
            (u: any) =>
              u.email?.toLowerCase() === cleanInput.toLowerCase() ||
              u.user_metadata?.username?.toLowerCase() === cleanInput.toLowerCase() ||
              u.user_metadata?.full_name?.toLowerCase() === cleanInput.toLowerCase()
          );
          if (matchUser?.email) {
            return NextResponse.json({
              email: matchUser.email,
            });
          }
        }
      } catch (listErr) {
        console.warn('List users search error:', listErr);
      }
    }

    // 3. Fallback default tanpa spasi untuk legacy akun
    const safeDomainEmail = `${cleanInput.replace(/\s+/g, '').toLowerCase()}@gmail.com`;
    return NextResponse.json({
      email: safeDomainEmail,
    });
  } catch (error: any) {
    console.error('Error in resolve-identifier route:', error);
    return NextResponse.json({
      email: '',
    });
  }
}
