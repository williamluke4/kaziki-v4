import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'

const migrationData = {
  "organization": {
    "name": "Fig House"
  },
  "users": [
    { "name": "Shani", "canManageCalendar": false },
    { "name": "Maggie", "canManageCalendar": false },
    { "name": "David Jomo", "canManageCalendar": true },
    { "name": "Baraka", "canManageCalendar": false },
    { "name": "Omar", "canManageCalendar": false },
    { "name": "Justice", "canManageCalendar": false },
    { "name": "Hillary", "canManageCalendar": false },
    { "name": "Oscar", "canManageCalendar": false },
    { "name": "Salim", "canManageCalendar": false },
    { "name": "Kelvin", "canManageCalendar": true },
    { "name": "David Katana", "canManageCalendar": false }
  ],
  "departments": [
    {
      "name": "Operations",
      "members": ["Baraka", "Hillary", "David Jomo"],
      "labels": []
    },
    {
      "name": "Housekeeping",
      "members": ["Shani", "Maggie"],
      "labels": [
        "Fig",
        "Baobab",
        "Tamarind",
        "Milkwood",
        "Acacia",
        "Mangrove",
        "General",
        "Upstairs central area",
        "Office",
        "Downstairs sitting area",
        "Downstairs eating area",
        "Pool",
        "Kitchen",
        "Facilities room"
      ]
    },
    {
      "name": "Security",
      "members": ["Omar", "Justice"],
      "labels": []
    },
    {
      "name": "Workshop",
      "members": ["Oscar", "Salim", "Kelvin"],
      "labels": []
    },
    {
      "name": "Figgito",
      "members": ["David Katana", "Shani", "Maggie"],
      "labels": ["Garden", "Housekeeping"]
    },
    {
      "name": "Garden",
      "members": ["David Katana"],
      "labels": []
    }
  ],
  "tasks": [
    {
      "department": "Housekeeping",
      "label": "General",
      "recurrence": "daily",
      "items": [
        "Clean steps to star bath & clean star bath",
        "Place inside cushions",
        "Check and clean sunbed cushions if necessary",
        "Maintain brass shine",
        "Check and clean shower by the pool",
        "Check sofa next to tank for bird poo",
        "Soap check in downstairs toilet",
        "Toilet paper in downstairs toilet"
      ]
    },
    {
      "department": "Housekeeping",
      "label": "General",
      "recurrence": "weekly",
      "items": [
        "Check cushion covers for mold/dirt and wash as needed",
        "Change sheets & towels",
        "Deep clean bathrooms",
        "Wax wood",
        "Clean windows",
        "Remove dead leaves inside (clean dudus from leaves)"
      ]
    },
    {
      "department": "Housekeeping",
      "label": "Baobab",
      "recurrence": "daily",
      "items": [
        "General Cleaning",
        "Check Soap",
        "Check Toilet Paper",
        "Fill Water Jugs",
        "Test Taps & Flush Toilet"
      ]
    },
    {
      "department": "Housekeeping",
      "label": "Baobab",
      "recurrence": "weekly",
      "items": ["Clean the shower heads"]
    },
    {
      "department": "Housekeeping",
      "label": "Mangrove",
      "recurrence": "daily",
      "items": [
        "General Cleaning",
        "Check Soap",
        "Check Toilet Paper",
        "Fill Water Jugs",
        "Test Taps & Flush Toilet"
      ]
    },
    {
      "department": "Housekeeping",
      "label": "Mangrove",
      "recurrence": "weekly",
      "items": ["Clean the shower heads"]
    },
    {
      "department": "Housekeeping",
      "label": "Acacia",
      "recurrence": "daily",
      "items": [
        "General Cleaning",
        "Check Soap",
        "Check Toilet Paper",
        "Fill Water Jugs",
        "Test Taps & Flush Toilet"
      ]
    },
    {
      "department": "Housekeeping",
      "label": "Acacia",
      "recurrence": "weekly",
      "items": ["Clean the shower heads"]
    },
    {
      "department": "Housekeeping",
      "label": "Fig",
      "recurrence": "daily",
      "items": [
        "General Cleaning",
        "Check Soap",
        "Check Toilet Paper",
        "Fill Water Jugs",
        "Test Taps & Flush Toilet"
      ]
    },
    {
      "department": "Housekeeping",
      "label": "Fig",
      "recurrence": "weekly",
      "items": ["Clean the shower heads"]
    },
    {
      "department": "Housekeeping",
      "label": "Milkwood",
      "recurrence": "daily",
      "items": [
        "General Cleaning",
        "Check Soap",
        "Check Toilet Paper",
        "Fill Water Jugs",
        "Test Taps & Flush Toilet"
      ]
    },
    {
      "department": "Housekeeping",
      "label": "Milkwood",
      "recurrence": "weekly",
      "items": ["Clean the shower heads"]
    },
    {
      "department": "Housekeeping",
      "label": "Tamarind",
      "recurrence": "daily",
      "items": [
        "General Cleaning",
        "Check Soap",
        "Check Toilet Paper",
        "Fill Water Jugs",
        "Test Taps & Flush Toilet"
      ]
    },
    {
      "department": "Housekeeping",
      "label": "Tamarind",
      "recurrence": "weekly",
      "items": ["Clean the shower heads"]
    },
    {
      "department": "Operations",
      "label": null,
      "recurrence": "daily",
      "items": [
        { "time": "07:00", "name": "Switch off all outdoor lights" },
        { "time": "07:00", "name": "Prepare guest tea coffee" },
        { "time": "07:00", "name": "Feed fish" },
        { "time": "07:00", "name": "Clean pool leaves" },
        { "time": "07:00", "name": "Check pool for colour and chemical balance" },
        { "time": "07:00", "name": "Replace water in foot washing area" },
        { "time": "09:00", "name": "Sweep outside" },
        { "time": "09:00", "name": "Sweep tunnel & seaside sitting area" },
        { "time": "09:00", "name": "Move sun loungers outside" },
        { "time": "10:00", "name": "Check & Fill Ice Cube Trays" },
        { "time": "10:00", "name": "Check & Fill drinking water" },
        { "time": "10:00", "name": "Check & Fill cold water bottles inside fridge" },
        { "time": "10:00", "name": "Refill fridge with guest drinks" },
        { "time": "11:00", "name": "Clean pool leaves" },
        { "time": "14:00", "name": "Sweep tunnel & seaside sitting area" },
        { "time": "14:00", "name": "Check & Fill Ice Cube Trays" },
        { "time": "14:00", "name": "Check & Fill cold water bottles inside fridge" },
        { "time": "14:00", "name": "Refill fridge with guest drinks" },
        { "time": "15:00", "name": "Clean pool leaves" },
        { "time": "15:00", "name": "Place cushions when seats are in shade" },
        { "time": "15:00", "name": "Polish tables and chairs to maintain shine" },
        { "time": "16:00", "name": "Prepare afternoon tea" },
        { "time": "17:30", "name": "Prepare rooms for night" },
        { "time": "18:00", "name": "Move sun loungers inside" },
        { "time": "18:30", "name": "Turn on downstairs lights" },
        { "time": "dinner", "name": "Ask guests for morning coffee/tea & breakfast times" }
      ]
    },
    {
      "department": "Security",
      "label": null,
      "recurrence": "daily",
      "items": [
        { "time": "07:00", "name": "Sweeping" },
        { "time": "07:00", "name": "Check Tank Level and inform staff if low" },
        { "time": "08:00", "name": "Collect Plastic Takataka" },
        { "time": "15:00", "name": "Check Tank Level and inform staff if low" },
        { "time": "16:00", "name": "Feed Dogs" },
        { "time": "18:00", "name": "Close Beach Gate" }
      ]
    },
    {
      "department": "Figgito",
      "label": null,
      "recurrence": "daily",
      "items": [
        { "time": "11:00", "name": "Empty Takataka buckets Figgito House" },
        { "time": "11:00", "name": "Check & Fill Figgito Water" }
      ]
    }
  ]
}

async function main() {
  const connectionString = process.env.DATABASE_URL!
  const pool = new Pool({ connectionString })
  const adapter = new PrismaPg(pool)
  const prisma = new PrismaClient({ adapter })

  console.log('🚀 Starting Fig House data migration...\n')

  // Step 1: Find the Fig House organisation
  const organisation = await prisma.organisation.findFirst({
    where: { name: { contains: 'Fig House', mode: 'insensitive' } }
  })

  if (!organisation) {
    console.error('❌ Fig House organisation not found!')
    await pool.end()
    return
  }

  console.log(`✅ Found organisation: ${organisation.name} (${organisation.id})\n`)

  // Step 2: Find Janna Deeble admin user
  const jannaUser = await prisma.user.findFirst({
    where: {
      organisationId: organisation.id,
      email: 'janna.deeble@gmail.com'
    }
  })

  if (!jannaUser) {
    console.error('❌ Janna Deeble admin user not found!')
    await pool.end()
    return
  }

  console.log(`✅ Found admin user: ${jannaUser.name} (${jannaUser.email})\n`)

  // Step 3: Delete existing non-admin users
  console.log('🗑️  Deleting existing non-admin users...')
  const deletedUsers = await prisma.user.deleteMany({
    where: {
      organisationId: organisation.id,
      id: { not: jannaUser.id }
    }
  })
  console.log(`   Deleted ${deletedUsers.count} users\n`)

  // Step 4: Delete existing task instances
  console.log('🗑️  Deleting existing task instances...')
  const deletedInstances = await prisma.taskInstance.deleteMany({
    where: {
      task: {
        organisationId: organisation.id
      }
    }
  })
  console.log(`   Deleted ${deletedInstances.count} task instances\n`)

  // Step 5: Delete existing tasks (keep system routines)
  console.log('🗑️  Deleting existing tasks...')
  const deletedTasks = await prisma.task.deleteMany({
    where: {
      organisationId: organisation.id
    }
  })
  console.log(`   Deleted ${deletedTasks.count} tasks\n`)

  // Step 6: Delete existing labels
  console.log('🗑️  Deleting existing labels...')
  const deletedLabels = await prisma.label.deleteMany({
    where: {
      department: {
        organisationId: organisation.id
      }
    }
  })
  console.log(`   Deleted ${deletedLabels.count} labels\n`)

  // Step 7: Delete existing non-system departments
  console.log('🗑️  Deleting existing non-system departments...')
  const deletedDepts = await prisma.department.deleteMany({
    where: {
      organisationId: organisation.id,
      isSystemLocked: false
    }
  })
  console.log(`   Deleted ${deletedDepts.count} departments\n`)

  // Step 8: Create new users
  console.log('👥 Creating new users...')
  const userMap = new Map<string, string>() // name -> userId

  for (const userData of migrationData.users) {
    const permissions = {
      canManageCalendar: userData.canManageCalendar
    }

    const user = await prisma.user.create({
      data: {
        organisationId: organisation.id,
        name: userData.name,
        role: 'user',
        permissions: permissions
      }
    })

    userMap.set(userData.name, user.id)
    console.log(`   ✓ Created user: ${user.name} (canManageCalendar: ${userData.canManageCalendar})`)
  }
  console.log()

  // Step 9: Create departments with members and labels
  console.log('🏢 Creating departments...')
  const departmentMap = new Map<string, { id: string, labelMap: Map<string, string> }>()

  for (const deptData of migrationData.departments) {
    // Create department
    const department = await prisma.department.create({
      data: {
        organisationId: organisation.id,
        name: deptData.name,
        isSystemLocked: false
      }
    })

    console.log(`   ✓ Created department: ${department.name}`)

    // Create labels for this department
    const labelMap = new Map<string, string>()
    for (const labelName of deptData.labels) {
      const label = await prisma.label.create({
        data: {
          departmentId: department.id,
          name: labelName
        }
      })
      labelMap.set(labelName, label.id)
      console.log(`     - Label: ${labelName}`)
    }

    // Add members to department
    for (const memberName of deptData.members) {
      const userId = userMap.get(memberName)
      if (userId) {
        await prisma.userDepartment.create({
          data: {
            userId: userId,
            departmentId: department.id
          }
        })
        console.log(`     - Member: ${memberName}`)
      }
    }

    departmentMap.set(deptData.name, { id: department.id, labelMap })
    console.log()
  }

  // Step 10: Get or create Core routine
  console.log('📋 Setting up routines...')
  let coreRoutine = await prisma.routine.findFirst({
    where: {
      organisationId: organisation.id,
      name: 'Core'
    }
  })

  if (!coreRoutine) {
    coreRoutine = await prisma.routine.create({
      data: {
        organisationId: organisation.id,
        name: 'Core',
        isActive: true,
        isSystemLocked: false
      }
    })
    console.log('   ✓ Created Core routine')
  } else {
    console.log('   ✓ Using existing Core routine')
  }
  console.log()

  // Step 11: Create tasks
  console.log('✅ Creating tasks...')
  let taskCount = 0

  for (const taskGroup of migrationData.tasks) {
    const deptInfo = departmentMap.get(taskGroup.department)
    if (!deptInfo) {
      console.log(`   ⚠️  Department not found: ${taskGroup.department}`)
      continue
    }

    const labelId = taskGroup.label ? deptInfo.labelMap.get(taskGroup.label) : null

    // Determine recurrence type
    let recurrenceConfig
    if (taskGroup.recurrence === 'daily') {
      recurrenceConfig = { type: 'daily' }
    } else if (taskGroup.recurrence === 'weekly') {
      recurrenceConfig = { type: 'weekly', daysOfWeek: [0, 1, 2, 3, 4, 5, 6] } // All days
    } else {
      recurrenceConfig = { type: 'once' }
    }

    // Process items
    for (const item of taskGroup.items) {
      let taskName: string
      let scheduledTimes: string[] = []

      if (typeof item === 'string') {
        taskName = item
      } else {
        taskName = item.name
        if (item.time && item.time !== 'dinner') {
          scheduledTimes = [item.time]
        } else if (item.time === 'dinner') {
          // Handle dinner time - maybe set to 19:00 as default
          scheduledTimes = ['19:00']
        }
      }

      const task = await prisma.task.create({
        data: {
          organisationId: organisation.id,
          routineId: coreRoutine.id,
          name: taskName,
          assignedToType: 'department',
          assignedToDepartmentId: deptInfo.id,
          labelId: labelId || null,
          recurrence: recurrenceConfig,
          scheduledTimes: scheduledTimes,
          isActive: true
        }
      })

      taskCount++
      console.log(`   ✓ Task ${taskCount}: ${taskName} (${taskGroup.department}${taskGroup.label ? ` - ${taskGroup.label}` : ''})`)
    }
  }

  console.log()
  console.log(`✅ Migration complete! Created ${taskCount} tasks\n`)

  // Summary
  console.log('📊 MIGRATION SUMMARY:')
  console.log(`   Organisation: ${organisation.name}`)
  console.log(`   Admin: ${jannaUser.name} (${jannaUser.email})`)
  console.log(`   Users created: ${migrationData.users.length}`)
  console.log(`   Departments created: ${migrationData.departments.length}`)
  console.log(`   Tasks created: ${taskCount}`)
  console.log()

  await pool.end()
}

main().catch(console.error)
