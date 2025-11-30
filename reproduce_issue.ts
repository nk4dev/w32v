
import { prisma } from './src/lib/prisma'

async function main() {
  console.log('--- Test 1: Valid String Address ---')
  const address = '0x1234567890123456789012345678901234567890'
  try {
    const user = await prisma.user.findUnique({
      where: { address }
    })
    console.log('Success (String):', user)
  } catch (e: any) {
    console.error('Error (String):', e.message)
  }

  console.log('\n--- Test 2: Array Address (Simulating multiple query params) ---')
  const addressArray = ['0x123', '0x456'] as any
  try {
    const user = await prisma.user.findUnique({
      where: { address: addressArray }
    })
    console.log('Success (Array):', user)
  } catch (e: any) {
    console.error('Error (Array):', e.message)
  }
  
  console.log('\n--- Test 3: Object Address (Simulating malformed query) ---')
  const addressObj = { foo: 'bar' } as any
  try {
    const user = await prisma.user.findUnique({
      where: { address: addressObj }
    })
    console.log('Success (Object):', user)
  } catch (e: any) {
    console.error('Error (Object):', e.message)
  }

  await prisma.$disconnect()
}

main()
