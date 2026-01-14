import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'
import bcrypt from 'bcryptjs'

async function main() {
  const connectionString = process.env.DATABASE_URL!
  const pool = new Pool({ connectionString })
  const adapter = new PrismaPg(pool)
  const prisma = new PrismaClient({ adapter })

  const email = 'janna@figworks.co'
  const password = 'temppass123'

  const existingAdmin = await prisma.superAdmin.findUnique({
    where: { email }
  })

  if (existingAdmin) {
    console.log('Super admin already exists:', email)
    await pool.end()
    return
  }

  const passwordHash = await bcrypt.hash(password, 10)

  const admin = await prisma.superAdmin.create({
    data: {
      email,
      passwordHash
    }
  })

  console.log('Super admin created successfully!')
  console.log('Email:', admin.email)
  console.log('ID:', admin.id)

  await pool.end()
}

main().catch(console.error)
