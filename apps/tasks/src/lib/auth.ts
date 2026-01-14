import { SignJWT, jwtVerify } from 'jose'
import bcrypt from 'bcryptjs'
import { cookies } from 'next/headers'
import { prisma } from './prisma'

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || 'default-secret-change-in-production')

export interface JWTPayload {
  userId: string
  organisationId: string
  role: string
  type: 'user' | 'superadmin'
}

export async function hashPin(pin: string): Promise<string> {
  return bcrypt.hash(pin, 10)
}

export async function verifyPin(pin: string, hash: string): Promise<boolean> {
  return bcrypt.compare(pin, hash)
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10)
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

export async function createToken(payload: JWTPayload): Promise<string> {
  return new SignJWT(payload as unknown as Record<string, unknown>)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(JWT_SECRET)
}

export async function verifyToken(token: string): Promise<JWTPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET)
    return payload as unknown as JWTPayload
  } catch {
    return null
  }
}

export async function getSession(): Promise<JWTPayload | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get('kaziki-token')?.value

  if (!token) return null

  return verifyToken(token)
}

export async function getCurrentUser() {
  const session = await getSession()

  if (!session || session.type !== 'user') return null

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    include: {
      organisation: true,
      departments: {
        include: {
          department: true
        }
      }
    }
  })

  return user
}

export async function getSuperAdmin() {
  const session = await getSession()

  if (!session || session.type !== 'superadmin') return null

  const superAdmin = await prisma.superAdmin.findUnique({
    where: { id: session.userId }
  })

  return superAdmin
}

export const DEFAULT_PERMISSIONS = {
  admin: {
    canManageTasks: true,
    canToggleRoutines: true,
    canManageRoutines: true,
    canManageCalendar: true,
    canManageUsers: true,
    canManageDepartments: true,
    canManageFeeds: true,
    canManageBilling: true,
    canViewLogs: true
  },
  manager: {
    canManageTasks: true,
    canToggleRoutines: true,
    canManageRoutines: false,
    canManageCalendar: true,
    canManageUsers: false,
    canManageDepartments: false,
    canManageFeeds: false,
    canManageBilling: false,
    canViewLogs: true
  },
  user: {
    canManageTasks: false,
    canToggleRoutines: false,
    canManageRoutines: false,
    canManageCalendar: false,
    canManageUsers: false,
    canManageDepartments: false,
    canManageFeeds: false,
    canManageBilling: false,
    canViewLogs: false
  }
}

export type Permissions = typeof DEFAULT_PERMISSIONS.admin

// Cookie configuration for cross-subdomain auth (tasks.kaziki.app, social.kaziki.app)
export const AUTH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  maxAge: 60 * 60 * 24 * 7, // 7 days
  path: '/',
  // Set domain to .kaziki.app in production for cross-subdomain auth
  domain: process.env.NODE_ENV === 'production' ? '.kaziki.app' : undefined,
}

export const AUTH_COOKIE_NAME = 'kaziki-token'
