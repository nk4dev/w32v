import { PrismaClient } from '@prisma/client'
import { Pool } from 'pg'
import { PrismaPg } from '@prisma/adapter-pg'
import 'dotenv/config'

const pool = new Pool({ connectionString: process.env.DATABASE_URL })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

async function main() {
  // Upsert a test user (replace address with a real one as needed)
  const user = await prisma.user.upsert({
    where: { address: '0x0000000000000000000000000000000000000000' },
    update: {},
    create: { address: '0x0000000000000000000000000000000000000000' },
  })
  console.log('Seed user:', user)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
