import { jwtVerify } from 'jose'
import { cookies } from 'next/headers'

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || 'default-secret-change-in-production')

export interface KazikiTokenPayload {
  userId: string
  organisationId: string
  role: string
  type: 'user' | 'superadmin'
}

/**
 * Verify the kaziki-token from Tasks app
 * Returns the decoded payload if valid, null otherwise
 */
export async function verifyKazikiToken(token: string): Promise<KazikiTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET)
    return payload as unknown as KazikiTokenPayload
  } catch {
    return null
  }
}

/**
 * Get the kaziki-token from cookies and verify it
 * Returns the decoded payload if valid, null otherwise
 */
export async function getKazikiSession(): Promise<KazikiTokenPayload | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get('kaziki-token')?.value

  if (!token) return null

  return verifyKazikiToken(token)
}

/**
 * Check if user is authenticated via Kaziki Tasks (admin only)
 */
export async function isKazikiAdmin(): Promise<boolean> {
  const session = await getKazikiSession()
  return session?.role === 'admin'
}

/**
 * Check if kaziki-token cookie exists (without verification)
 * Useful for debugging auth issues
 */
export async function hasKazikiToken(): Promise<boolean> {
  const cookieStore = await cookies()
  return cookieStore.has('kaziki-token')
}
