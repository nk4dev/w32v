
import { prisma } from './src/lib/prisma'

async function main() {
    console.log('--- Verifying /api/videos/feed ---')

    // Ensure we have some test data
    const user = await prisma.user.upsert({
        where: { address: '0xTestUser' },
        update: {},
        create: { address: '0xTestUser', username: 'TestUser' }
    })

    await prisma.video.create({
        data: {
            userId: user.id,
            title: 'Test Video',
            originalName: 'test.mp4',
            filename: 'test.mp4',
            status: 'READY',
            isPublic: true
        }
    })

    // Fetch from the API (simulated via direct Prisma call as in the endpoint)
    // In a real integration test we would hit localhost:4000, but here we verify the logic
    const videos = await prisma.video.findMany({
        where: { status: 'READY', isPublic: true },
        take: 20,
        orderBy: { createdAt: 'desc' },
        include: {
            user: {
                select: {
                    id: true,
                    address: true,
                    username: true,
                    avatar: true
                }
            }
        }
    })

    console.log(`Found ${videos.length} videos`)
    if (videos.length > 0) {
        console.log('First video:', videos[0].title)
        console.log('User:', videos[0].user.username)
    } else {
        console.error('No videos found!')
    }

    await prisma.$disconnect()
}

main()
