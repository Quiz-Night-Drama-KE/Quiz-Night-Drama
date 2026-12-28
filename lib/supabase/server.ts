import "server-only";
import { createServerClient } from '@supabase/ssr'
import type { Database } from '@/lib/database.types'
import { cookies } from 'next/headers'
import { SESSION_ONLY_COOKIE, withSessionLifetime } from './sessionLifetime'

// fact: Fluid compute shares globals between requests, so the client must be created per call.
export async function createClient({ sessionOnly }: { sessionOnly?: boolean } = {}) {
  const cookieStore = await cookies()
  const isSessionOnly = sessionOnly ?? cookieStore.has(SESSION_ONLY_COOKIE)

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, withSessionLifetime(options, isSessionOnly))
            )
          } catch {
            // fact: Next.js throws when a Server Component sets cookies; the proxy refreshes them instead.
          }
        },
      },
    }
  )
}
