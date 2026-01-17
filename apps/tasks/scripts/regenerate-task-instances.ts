import 'dotenv/config'

async function main() {
  console.log('🔄 Regenerating task instances for all tasks without pending instances...\n')

  // Get the base URL from environment or use production
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://kaziki.app'

  // We need to authenticate as an admin user
  // For now, let's use a direct database approach
  const { PrismaClient } = await import('@prisma/client')
  const { PrismaPg } = await import('@prisma/adapter-pg')
  const { Pool } = await import('pg')
  const { calculateFirstDueDate, calculateDueDatesForOccurrence } = await import('../src/lib/recurrence')

  const connectionString = process.env.DATABASE_URL!
  const pool = new Pool({ connectionString })
  const adapter = new PrismaPg(pool)
  const prisma = new PrismaClient({ adapter })

  // Find all active tasks that have no pending instances
  const tasksWithoutPendingInstances = await prisma.task.findMany({
    where: {
      isActive: true,
      instances: {
        none: {
          status: 'pending'
        }
      }
    },
    include: {
      organisation: { select: { name: true } },
      routine: { select: { name: true } },
      instances: {
        orderBy: { dueDate: 'desc' },
        take: 1
      }
    }
  })

  console.log(`Found ${tasksWithoutPendingInstances.length} tasks without pending instances\n`)

  let generated = 0

  for (const task of tasksWithoutPendingInstances) {
    const recurrence = task.recurrence as any

    // Skip one-time tasks that are already completed
    if (recurrence.type === 'once' && task.instances.length > 0) {
      console.log(`⊘ Skipped: ${task.name} (one-time task already completed)`)
      continue
    }

    // Calculate first due date
    let dueDate: Date | null = null

    if (task.instances.length === 0) {
      dueDate = calculateFirstDueDate(recurrence)
    } else {
      dueDate = calculateFirstDueDate(recurrence)
    }

    if (!dueDate) {
      console.log(`⚠️  Could not calculate due date for: ${task.name}`)
      continue
    }

    // Generate instances for each scheduled time
    const dueDates = calculateDueDatesForOccurrence(dueDate, task.scheduledTimes || [])

    for (const due of dueDates) {
      try {
        await prisma.taskInstance.upsert({
          where: {
            taskId_dueDate: {
              taskId: task.id,
              dueDate: due
            }
          },
          create: {
            taskId: task.id,
            dueDate: due,
            status: 'pending'
          },
          update: {}
        })
        generated++
      } catch {
        // Ignore duplicates
      }
    }

    const timeInfo = task.scheduledTimes.length > 0
      ? ` (${dueDates.length} instance${dueDates.length > 1 ? 's' : ''} for scheduled times)`
      : ''
    console.log(`✓ ${task.name} - ${task.organisation.name}${timeInfo}`)
  }

  console.log()
  console.log(`✅ Generated ${generated} task instances for ${tasksWithoutPendingInstances.length} tasks\n`)

  await pool.end()
}

main().catch(console.error)
