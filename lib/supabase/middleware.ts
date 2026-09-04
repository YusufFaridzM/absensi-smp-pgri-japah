import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const path = request.nextUrl.pathname;

  // 1. Lewatkan aset publik PWA, ikon, service worker, manifest, dan favicon tanpa auth redirect
  const isPublicAsset =
    path.startsWith('/_next') ||
    path.startsWith('/icons') ||
    path.startsWith('/api') ||
    path === '/manifest.json' ||
    path === '/manifest.webmanifest' ||
    path === '/sw.js' ||
    path === '/service-worker.js' ||
    path === '/favicon.ico' ||
    path === '/robots.txt' ||
    path === '/sitemap.xml' ||
    /\.(png|jpg|jpeg|svg|webp|ico|json|js|css)$/.test(path);

  if (isPublicAsset) {
    return supabaseResponse;
  }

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
  const isAuthPage = path.startsWith('/login') || path.startsWith('/register')
  if (!user && !isAuthPage && path !== '/') {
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

    // Rute /cetak-qr dan /pengaturan HANYA UNTUK ROLE ADMIN
    if ((path.startsWith('/cetak-qr') || path.startsWith('/pengaturan')) && role !== 'admin') {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }

    // Admin mengelola data & cetak kartu serta menampilkan Barcode QR Guru (/qr-guru)
    if (role === 'admin') {
      if (
        path.startsWith('/scan') ||
        path.startsWith('/scan-guru')
      ) {
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }
    }

    // Guru tidak memiliki akses ke Data Murid dan QR Guru Admin
    if (role === 'guru') {
      if (
        path.startsWith('/siswa') ||
        path.startsWith('/qr-guru')
      ) {
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }
    }

    // Wali kelas tidak memiliki akses ke QR Layar Admin
    if (role === 'wali_kelas') {
      if (path.startsWith('/qr-guru')) {
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }
    }

    // Kepala Sekolah menggunakan kamera untuk absen (/scan-guru), tidak memiliki akses ke QR Layar Admin (/qr-guru)
    if (role === 'kepala_sekolah') {
      if (path.startsWith('/qr-guru')) {
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }
    }
  }

  return supabaseResponse
}
