import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'
import { v4 as uuidv4 } from 'uuid'
import { addDays } from 'date-fns'

async function main() {
  const connectionString = process.env.DATABASE_URL!
  const pool = new Pool({ connectionString })
  const adapter = new PrismaPg(pool)
  const prisma = new PrismaClient({ adapter })

  console.log('🔗 Generating invite tokens for users without credentials...\n')

  // Find all users without pinHash or passwordHash (pending users)
  const pendingUsers = await prisma.user.findMany({
    where: {
      AND: [
        { pinHash: null },
        { passwordHash: null }
      ]
    },
    include: {
      organisation: true
    }
  })

  console.log(`Found ${pendingUsers.length} users without credentials\n`)

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

  for (const user of pendingUsers) {
    // Generate new invite token
    const inviteToken = uuidv4()
    const inviteExpiresAt = addDays(new Date(), 365) // 1 year expiry

    // Update user with invite token
    await prisma.user.update({
      where: { id: user.id },
      data: {
        inviteToken,
        inviteExpiresAt
      }
    })

    const inviteLink = `${baseUrl}/invite/${inviteToken}`

    console.log(`✓ ${user.name} (${user.organisation.name})`)
    console.log(`  Role: ${user.role}`)
    console.log(`  Invite Link: ${inviteLink}`)
    console.log(`  Expires: ${inviteExpiresAt.toLocaleDateString()}`)
    console.log()
  }

  console.log(`✅ Generated invite tokens for ${pendingUsers.length} users\n`)

  // Summary by organisation
  const orgCounts = pendingUsers.reduce((acc, user) => {
    const orgName = user.organisation.name
    acc[orgName] = (acc[orgName] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  console.log('📊 SUMMARY BY ORGANISATION:')
  Object.entries(orgCounts).forEach(([org, count]) => {
    console.log(`   ${org}: ${count} pending users`)
  })

  await pool.end()
}

main().catch(console.error)
