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

  // Helper agar cookie session tetap tersalin saat melakukan redirect
  const createRedirectResponse = (targetUrl: URL | string) => {
    const url = typeof targetUrl === 'string' ? new URL(targetUrl, request.url) : targetUrl;
    const redirectResponse = NextResponse.redirect(url);
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie.name, cookie.value, cookie);
    });
    return redirectResponse;
  };

  // Protect routes based on authentication
  const isAuthPage = path.startsWith('/login') || path.startsWith('/register')
  if (!user && !isAuthPage && path !== '/') {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return createRedirectResponse(url)
  }

  if (user && isAuthPage) {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return createRedirectResponse(url)
  }

  if (user) {
    const role = user.user_metadata?.role as string;

    // Rute /cetak-qr dan /pengaturan HANYA UNTUK ROLE ADMIN
    if ((path.startsWith('/cetak-qr') || path.startsWith('/pengaturan')) && role !== 'admin') {
      return createRedirectResponse(new URL('/dashboard', request.url));
    }

    // Guru tidak memiliki akses ke Data Murid dan QR Guru Admin
    if (role === 'guru') {
      if (
        path.startsWith('/siswa') ||
        path.startsWith('/qr-guru')
      ) {
        return createRedirectResponse(new URL('/dashboard', request.url));
      }
    }

    // Wali kelas tidak memiliki akses ke QR Layar Admin
    if (role === 'wali_kelas') {
      if (path.startsWith('/qr-guru')) {
        return createRedirectResponse(new URL('/dashboard', request.url));
      }
    }
  }

  return supabaseResponse
}
