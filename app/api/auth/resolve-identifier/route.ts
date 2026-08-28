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

    // 2. Cari di tabel profiles berdasarkan username
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('id, username')
      .ilike('username', cleanInput)
      .limit(1)
      .maybeSingle();

    if (profile?.id && serviceRoleKey) {
      const adminClient = createClient(supabaseUrl, serviceRoleKey);
      const { data: authUser, error: authError } = await (adminClient as any).auth.admin.getUserById(profile.id);
      if (!authError && authUser?.user?.email) {
        return NextResponse.json({
          email: authUser.user.email,
        });
      }
    }

    // 3. Fallback default jika username tanpa domain (@gmail.com untuk akun legacy)
    return NextResponse.json({
      email: `${cleanInput.toLowerCase()}@gmail.com`,
    });
  } catch (error: any) {
    console.error('Error in resolve-identifier route:', error);
    return NextResponse.json({
      email: `${identifier.trim().toLowerCase()}@gmail.com`,
    });
  }
}
