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

  // Find onboarding tasks
  const tasks = await prisma.task.findMany({
    where: {
      routineId: routine.id
    },
    orderBy: { createdAt: 'asc' }
  })

  console.log('Found', tasks.length, 'onboarding tasks')

  // Delete existing instances and create new pending ones with today's date
  const today = startOfDay(new Date())

  for (const task of tasks) {
    // Delete existing instances
    const deleted = await prisma.taskInstance.deleteMany({
      where: { taskId: task.id }
    })
    console.log(`- ${task.name}: deleted ${deleted.count} instances`)

    // Create new pending instance with today's date
    await prisma.taskInstance.create({
      data: {
        taskId: task.id,
        dueDate: today,
        status: 'pending'
      }
    })
    console.log(`  Created new pending instance for today`)
  }

  console.log('\nOnboarding reset complete!')
}

main()
  .catch(console.error)
  .finally(() => {
    prisma.$disconnect()
    pool.end()
  })
