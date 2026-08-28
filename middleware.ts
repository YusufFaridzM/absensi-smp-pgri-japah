import { updateSession } from '@/lib/supabase/middleware'
import { type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  return await updateSession(request)
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico
     * - sw.js (service worker)
     * - manifest.json / manifest.webmanifest (PWA manifest)
     * - icons / public assets
     */
    '/((?!_next/static|_next/image|favicon.ico|sw.js|service-worker.js|manifest.json|manifest.webmanifest|icons/.*|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|json|js)$).*)',
  ],
}
