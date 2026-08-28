import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Protect routes based on authentication
  const isAuthPage = request.nextUrl.pathname.startsWith('/login') || request.nextUrl.pathname.startsWith('/register')
  if (
    !user &&
    !isAuthPage &&
    !request.nextUrl.pathname.startsWith('/_next') &&
    request.nextUrl.pathname !== '/'
  ) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  if (user && isAuthPage) {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  }

  if (user) {
    const role = user.user_metadata?.role as string;
    const path = request.nextUrl.pathname;

    // Rute /guru khusus untuk role admin
    if (path.startsWith('/guru') && role !== 'admin') {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }

    // Guru tidak memiliki akses ke Data Murid, Cetak QR, dan QR Guru
    if (role === 'guru') {
      if (path.startsWith('/siswa') || path.startsWith('/cetak-qr') || path.startsWith('/qr-guru')) {
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }
    }

    // Wali kelas tidak memiliki akses ke QR Guru
    if (role === 'wali_kelas') {
      if (path.startsWith('/qr-guru')) {
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }
    }

    // Kepala Sekolah tidak bisa cetak QR dan diarahkan ke qr-guru jika buka scan-guru
    if (role === 'kepala_sekolah') {
      if (path.startsWith('/cetak-qr')) {
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }
      if (path.startsWith('/scan-guru')) {
        return NextResponse.redirect(new URL('/qr-guru', request.url));
      }
    }
  }

  return supabaseResponse
}
