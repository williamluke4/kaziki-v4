import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'
import { startOfDay } from 'date-fns'
import * as dotenv from 'dotenv'

dotenv.config()

const connectionString = process.env.DATABASE_URL!
console.log('Connecting to database...')
const pool = new Pool({ connectionString })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

async function main() {
  // Find the user by email containing "janna"
  const user = await prisma.user.findFirst({
    where: {
      email: { contains: 'janna', mode: 'insensitive' }
    },
    include: {
      organisation: true
    }
  })

  if (!user) {
    console.log('User not found')
    return
  }

  console.log('Found user:', user.name, 'in org:', user.organisation.name)

  // Find onboarding routine
  const routine = await prisma.routine.findFirst({
    where: {
      organisationId: user.organisationId,
      name: 'Onboarding'
    }
  })

  if (!routine) {
    console.log('Onboarding routine not found')
    return
  }

  console.log('Found Onboarding routine:', routine.id)

  // Updated onboarding task definitions
  const onboardingTaskUpdates = [
    {
      oldName: 'Create your first department',
      name: 'Create your first department',
      description: 'Head to the Departments page and add your first department (e.g., Kitchen, Housekeeping, Maintenance).',
      sortOrder: 1,
    },
    {
      oldName: 'Create a routine',
      name: 'Create a routine',
      description: 'Go to Routines and create a routine to group related tasks together (e.g., Morning Prep, Weekly Clean).',
      sortOrder: 2,
    },
    {
      oldName: 'Invite a team member',
      name: 'Invite a team member',
      description: 'Visit the Team page and add a colleague so they can see their assigned tasks.',
      sortOrder: 3,
    },
    {
      oldName: 'Create your first task',
      name: 'Create a task',
      description: 'Head to Team Tasks and create your first task to assign to your team.',
      sortOrder: 4,
    },
  ]

  // Find onboarding tasks
  const tasks = await prisma.task.findMany({
    where: {
      routineId: routine.id
    }
  })

  console.log('Found', tasks.length, 'onboarding tasks')

  // Delete existing instances and create new pending ones
  const today = startOfDay(new Date())

  for (const task of tasks) {
    // Find the matching update by checking key words
    const taskNameLower = task.name.toLowerCase()
    const update = onboardingTaskUpdates.find(u => {
      if (taskNameLower.includes('department')) return u.oldName.includes('department')
      if (taskNameLower.includes('routine')) return u.oldName.includes('routine')
      if (taskNameLower.includes('team') || taskNameLower.includes('invite')) return u.oldName.includes('team')
      if (taskNameLower.includes('task')) return u.oldName.includes('task')
      return false
    })

    if (update) {
      // Update task with new description and sortOrder
      await prisma.task.update({
        where: { id: task.id },
        data: {
          name: update.name,
          description: update.description,
          link: null, // Remove link field
          recurrence: { type: 'once', sortOrder: update.sortOrder }
        }
      })
      console.log(`- Updated: ${update.name}`)
    }

    // Delete existing instances
    const deleted = await prisma.taskInstance.deleteMany({
      where: { taskId: task.id }
    })
    console.log(`  Deleted ${deleted.count} old instances`)

    // Create new pending instance
    await prisma.taskInstance.create({
      data: {
        taskId: task.id,
        dueDate: today,
        status: 'pending'
      }
    })
    console.log(`  Created new pending instance`)
  }

  console.log('\nOnboarding reset complete!')
}

main()
  .catch(console.error)
  .finally(() => {
    prisma.$disconnect()
    pool.end()
  })
