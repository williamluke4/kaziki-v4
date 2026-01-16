import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'

async function main() {
  const connectionString = process.env.DATABASE_URL!
  const pool = new Pool({ connectionString })
  const adapter = new PrismaPg(pool)
  const prisma = new PrismaClient({ adapter })

  console.log('=== CURRENT DATABASE STATE ===\n')

  // List all organisations
  const organisations = await prisma.organisation.findMany({
    include: {
      _count: {
        select: {
          users: true,
          tasks: true,
          routines: true,
          departments: true
        }
      }
    }
  })

  console.log('📊 ORGANISATIONS:')
  console.log(`Total: ${organisations.length}\n`)
  for (const org of organisations) {
    console.log(`  ID: ${org.id}`)
    console.log(`  Name: ${org.name}`)
    console.log(`  Timezone: ${org.timezone}`)
    console.log(`  Billing: ${org.billingStatus}`)
    console.log(`  Counts: ${org._count.users} users, ${org._count.tasks} tasks, ${org._count.routines} routines, ${org._count.departments} departments`)
    console.log()
  }

  // List all users
  const users = await prisma.user.findMany({
    include: {
      organisation: true,
      _count: {
        select: {
          assignedTasks: true,
          completedInstances: true
        }
      }
    }
  })

  console.log('👥 USERS:')
  console.log(`Total: ${users.length}\n`)
  for (const user of users) {
    console.log(`  ID: ${user.id}`)
    console.log(`  Name: ${user.name}`)
    console.log(`  Email: ${user.email || 'N/A'}`)
    console.log(`  Role: ${user.role}`)
    console.log(`  Organisation: ${user.organisation.name}`)
    console.log(`  Linked Social User ID: ${user.linkedSocialUserId || 'None'}`)
    console.log(`  Assigned Tasks: ${user._count.assignedTasks}`)
    console.log(`  Completed Instances: ${user._count.completedInstances}`)
    console.log()
  }

  // List all routines
  const routines = await prisma.routine.findMany({
    include: {
      organisation: true,
      _count: {
        select: {
          tasks: true
        }
      }
    }
  })

  console.log('📋 ROUTINES:')
  console.log(`Total: ${routines.length}\n`)
  for (const routine of routines) {
    console.log(`  ID: ${routine.id}`)
    console.log(`  Name: ${routine.name}`)
    console.log(`  Organisation: ${routine.organisation.name}`)
    console.log(`  Active: ${routine.isActive}`)
    console.log(`  System Locked: ${routine.isSystemLocked}`)
    console.log(`  Tasks: ${routine._count.tasks}`)
    console.log()
  }

  // List all tasks
  const tasks = await prisma.task.findMany({
    include: {
      organisation: true,
      routine: true,
      assignedUser: true,
      assignedDepartment: true,
      label: true,
      _count: {
        select: {
          instances: true
        }
      }
    }
  })

  console.log('✅ TASKS:')
  console.log(`Total: ${tasks.length}\n`)
  for (const task of tasks) {
    console.log(`  ID: ${task.id}`)
    console.log(`  Name: ${task.name}`)
    console.log(`  Description: ${task.description || 'N/A'}`)
    console.log(`  Organisation: ${task.organisation.name}`)
    console.log(`  Routine: ${task.routine.name}`)
    console.log(`  Assigned To: ${task.assignedToType} - ${task.assignedUser?.name || task.assignedDepartment?.name || 'N/A'}`)
    console.log(`  Label: ${task.label?.name || 'N/A'}`)
    console.log(`  Recurrence: ${JSON.stringify(task.recurrence)}`)
    console.log(`  Scheduled Times: ${task.scheduledTimes.join(', ')}`)
    console.log(`  Active: ${task.isActive}`)
    console.log(`  Instances: ${task._count.instances}`)
    console.log()
  }

  // List departments
  const departments = await prisma.department.findMany({
    include: {
      organisation: true,
      _count: {
        select: {
          users: true,
          tasks: true,
          labels: true
        }
      }
    }
  })

  console.log('🏢 DEPARTMENTS:')
  console.log(`Total: ${departments.length}\n`)
  for (const dept of departments) {
    console.log(`  ID: ${dept.id}`)
    console.log(`  Name: ${dept.name}`)
    console.log(`  Organisation: ${dept.organisation.name}`)
    console.log(`  System Locked: ${dept.isSystemLocked}`)
    console.log(`  Users: ${dept._count.users}`)
    console.log(`  Tasks: ${dept._count.tasks}`)
    console.log(`  Labels: ${dept._count.labels}`)
    console.log()
  }

  // List task instances
  const instances = await prisma.taskInstance.findMany({
    include: {
      task: true,
      completedByUser: true
    },
    orderBy: {
      dueDate: 'desc'
    },
    take: 20
  })

  console.log('📅 RECENT TASK INSTANCES (Latest 20):')
  console.log(`Total in DB: ${await prisma.taskInstance.count()}\n`)
  for (const instance of instances) {
    console.log(`  ID: ${instance.id}`)
    console.log(`  Task: ${instance.task.name}`)
    console.log(`  Due Date: ${instance.dueDate}`)
    console.log(`  Status: ${instance.status}`)
    console.log(`  Completed By: ${instance.completedByUser?.name || 'N/A'}`)
    console.log(`  Completed At: ${instance.completedAt || 'N/A'}`)
    console.log()
  }

  await pool.end()
}

main().catch(console.error)
