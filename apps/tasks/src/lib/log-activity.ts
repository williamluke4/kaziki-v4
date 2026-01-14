import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'

export type ActivityAction =
  | 'task_completed'
  | 'task_created'
  | 'task_deleted'
  | 'routine_created'
  | 'routine_deleted'
  | 'routine_toggled'
  | 'user_invited'
  | 'user_joined'

export interface LogActivityParams {
  organisationId: string
  userId: string
  action: ActivityAction
  entityType: string
  entityId: string
  details?: Record<string, unknown>
}

export async function logActivity({
  organisationId,
  userId,
  action,
  entityType,
  entityId,
  details = {}
}: LogActivityParams) {
  try {
    await prisma.logEntry.create({
      data: {
        organisationId,
        userId,
        action,
        entityType,
        entityId,
        details: details as Prisma.InputJsonValue
      }
    })
  } catch (error) {
    // Log failures shouldn't break the main operation
    console.error('Failed to log activity:', error)
  }
}
