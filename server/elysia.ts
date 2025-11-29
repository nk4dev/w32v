import { Elysia } from 'elysia'
import { createPublicClient, http, formatEther } from 'viem'
import { swagger } from '@elysiajs/swagger'
import { cors } from '@elysiajs/cors'
import { prisma } from '../src/lib/prisma'
import { mkdirSync, existsSync } from 'fs'
import path from 'path'

// Simple multipart handling using native FormData parsing
// We'll read the raw request for file blobs via request.formData()

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads')
if (!existsSync(UPLOAD_DIR)) mkdirSync(UPLOAD_DIR, { recursive: true })

// Simple in-memory semaphore for concurrent uploads.
// For multi-instance scaling replace with Redis or a distributed lock.
const MAX_UPLOAD_CONCURRENCY = Number(process.env.UPLOAD_CONCURRENCY || 5)
let activeUploads = 0
const waitQueue: (() => void)[] = []

function acquireUploadSlot(): Promise<boolean> {
  if (activeUploads < MAX_UPLOAD_CONCURRENCY) {
    activeUploads++
    return Promise.resolve(true)
  }
  return new Promise(resolve => {
    waitQueue.push(() => {
      activeUploads++
      resolve(true)
    })
  })
}

function releaseUploadSlot() {
  activeUploads = Math.max(0, activeUploads - 1)
  const next = waitQueue.shift()
  if (next) next()
}

const app = new Elysia()
  .use(swagger())
  .use(cors())
  .get('/api/wallet/:address/balance', async ({ params, set }) => {
    const { address } = params as { address: `0x${string}` }
    // Basic address validation
    if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
      set.status = 400
      return { error: 'Invalid address' }
    }
    try {
      const client = createPublicClient({ transport: http('http://127.0.0.1:8545') })
      const balance = await client.getBalance({ address })
      return {
        address,
        balanceWei: balance.toString(),
        balanceEth: formatEther(balance)
      }
    } catch (e: any) {
      set.status = 500
      return { error: e.message || 'Failed to fetch balance' }
    }
  })
  .get('/api/videos', async ({ query }) => {
    const { address } = query as { address?: string }
    if (!address) return { videos: [] }
    const user = await prisma.user.findUnique({ where: { address } })
    if (!user) return { videos: [] }
    const videos = await prisma.video.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' } })
    return { videos }
  })
  .post('/api/videos/upload', async ({ request, set, query }) => {
    // Quick rejection if queue too large to avoid memory growth
    if (activeUploads >= MAX_UPLOAD_CONCURRENCY && waitQueue.length > MAX_UPLOAD_CONCURRENCY * 4) {
      set.status = 429
      return { error: 'Too many concurrent uploads, please retry later.' }
    }
    const acquired = await acquireUploadSlot()
    try {
      const form = await request.formData()
      const file = form.get('file') as File | null
      const address = (form.get('address') as string) || (query as any)?.address
      const title = (form.get('title') as string) || file?.name || 'Untitled'
      const description = (form.get('description') as string) || ''
      const category = (form.get('category') as string) || null
      if (!file) {
        set.status = 400
        return { error: 'file is required (multipart name="file")' }
      }
      if (!address) {
        set.status = 400
        return { error: 'wallet address is required' }
      }
      let user = await prisma.user.findUnique({ where: { address } })
      if (!user) {
        user = await prisma.user.create({ data: { address } })
      }
      const ext = path.extname(file.name)
      const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`
      const filepath = path.join(UPLOAD_DIR, filename)
      const arrayBuffer = await file.arrayBuffer()
      await Bun.write(filepath, arrayBuffer)
      const video = await prisma.video.create({
        data: {
          userId: user.id,
          title,
          description: description || null,
          originalName: file.name,
          filename,
          contentType: file.type,
          size: file.size,
          category,
          status: 'READY',
        }
      })
      return { success: true, video }
    } catch (e: any) {
      set.status = 500
      return { error: e.message || 'upload failed' }
    } finally {
      releaseUploadSlot()
    }
  })
  .get('/api/videos/file/:filename', async ({ params, set }) => {
    const { filename } = params
    const filepath = path.join(UPLOAD_DIR, filename)
    if (!existsSync(filepath)) {
      set.status = 404
      return 'Not found'
    }
    const file = Bun.file(filepath)
    set.headers['Content-Type'] = file.type || 'application/octet-stream'
    return file
  })
  .get('/api/videos/:id', async ({ params, set }) => {
    const video = await prisma.video.findUnique({
      where: { id: params.id },
      include: { user: { select: { id: true, address: true, username: true, avatar: true } } }
    })
    if (!video) {
      set.status = 404
      return { error: 'Video not found' }
    }
    return { video }
  })
  .post('/api/videos/:id/view', async ({ params, request, set }) => {
    const { id } = params
    const body = await request.json().catch(() => ({}))
    const { userId, ipAddress, userAgent, watchTime } = body as any
    try {
      await prisma.videoView.create({
        data: {
          videoId: id,
          userId: userId || null,
          ipAddress,
          userAgent,
          watchTime: watchTime || 0,
        }
      })
      await prisma.video.update({
        where: { id },
        data: { viewCount: { increment: 1 } }
      })
      return { success: true }
    } catch (e: any) {
      set.status = 500
      return { error: e.message }
    }
  })
  .post('/api/videos/:id/like', async ({ params, query, set }) => {
    const { id } = params
    const { address } = query as { address?: string }
    if (!address) {
      set.status = 400
      return { error: 'address required' }
    }
    try {
      const user = await prisma.user.findUnique({ where: { address } })
      if (!user) {
        set.status = 404
        return { error: 'User not found' }
      }
      const existing = await prisma.videoLike.findUnique({
        where: { userId_videoId: { userId: user.id, videoId: id } }
      })
      if (existing) {
        await prisma.videoLike.delete({ where: { id: existing.id } })
        await prisma.video.update({ where: { id }, data: { likeCount: { decrement: 1 } } })
        return { success: true, liked: false }
      } else {
        await prisma.videoLike.create({ data: { userId: user.id, videoId: id } })
        await prisma.video.update({ where: { id }, data: { likeCount: { increment: 1 } } })
        return { success: true, liked: true }
      }
    } catch (e: any) {
      set.status = 500
      return { error: e.message }
    }
  })
  .delete('/api/videos/:id', async ({ params, query, set }) => {
    const { id } = params
    const { address } = query as { address?: string }
    if (!address) {
      set.status = 400
      return { error: 'address required' }
    }
    try {
      const video = await prisma.video.findUnique({ where: { id }, include: { user: true } })
      if (!video) {
        set.status = 404
        return { error: 'Video not found' }
      }
      if (video.user.address !== address) {
        set.status = 403
        return { error: 'Not authorized to delete this video' }
      }
      // Delete file
      const filepath = path.join(UPLOAD_DIR, video.filename)
      if (existsSync(filepath)) {
        await Bun.write(filepath, '')  // Clear file
        // Note: Bun doesn't have fs.unlink, use native fs if needed
      }
      await prisma.video.delete({ where: { id } })
      return { success: true }
    } catch (e: any) {
      set.status = 500
      return { error: e.message }
    }
  })
  .patch('/api/videos/:id/status', async ({ params, request, query, set }) => {
    const { id } = params
    const { address } = query as { address?: string }
    const body = await request.json().catch(() => ({}))
    const { status } = body as { status?: 'PROCESSING' | 'READY' | 'FAILED' }
    if (!address || !status) {
      set.status = 400
      return { error: 'address and status required' }
    }
    try {
      const video = await prisma.video.findUnique({ where: { id }, include: { user: true } })
      if (!video) {
        set.status = 404
        return { error: 'Video not found' }
      }
      if (video.user.address !== address) {
        set.status = 403
        return { error: 'Not authorized' }
      }
      const updated = await prisma.video.update({
        where: { id },
        data: { status }
      })
      return { success: true, video: updated }
    } catch (e: any) {
      set.status = 500
      return { error: e.message }
    }
  })
  .get('/api/videos/:id/comments', async ({ params }) => {
    const comments = await prisma.comment.findMany({
      where: { videoId: params.id },
      include: { user: { select: { id: true, address: true, username: true, avatar: true } } },
      orderBy: { createdAt: 'desc' }
    })
    return { comments }
  })
  .post('/api/videos/:id/comments', async ({ params, request, query, set }) => {
    const { id } = params
    const { address } = query as { address?: string }
    const body = await request.json().catch(() => ({}))
    const { content } = body as { content?: string }
    if (!address || !content?.trim()) {
      set.status = 400
      return { error: 'address and content required' }
    }
    try {
      const user = await prisma.user.findUnique({ where: { address } })
      if (!user) {
        set.status = 404
        return { error: 'User not found' }
      }
      const comment = await prisma.comment.create({
        data: { userId: user.id, videoId: id, content: content.trim() },
        include: { user: { select: { id: true, address: true, username: true, avatar: true } } }
      })
      await prisma.video.update({ where: { id }, data: { commentCount: { increment: 1 } } })
      return { success: true, comment }
    } catch (e: any) {
      set.status = 500
      return { error: e.message }
    }
  })
  .delete('/api/comments/:id', async ({ params, query, set }) => {
    const { id } = params
    const { address } = query as { address?: string }
    if (!address) {
      set.status = 400
      return { error: 'address required' }
    }
    try {
      const comment = await prisma.comment.findUnique({ where: { id }, include: { user: true } })
      if (!comment) {
        set.status = 404
        return { error: 'Comment not found' }
      }
      if (comment.user.address !== address) {
        set.status = 403
        return { error: 'Not authorized' }
      }
      await prisma.comment.delete({ where: { id } })
      await prisma.video.update({ where: { id: comment.videoId }, data: { commentCount: { decrement: 1 } } })
      return { success: true }
    } catch (e: any) {
      set.status = 500
      return { error: e.message }
    }
  })
  .post('/api/donations', async ({ request, set }) => {
    const body = await request.json().catch(() => ({}))
    const { senderAddress, receiverAddress, videoId, amount, txHash, message } = body as any
    if (!senderAddress || !receiverAddress || !amount || !txHash) {
      set.status = 400
      return { error: 'senderAddress, receiverAddress, amount, and txHash required' }
    }
    try {
      const sender = await prisma.user.findUnique({ where: { address: senderAddress } })
      const receiver = await prisma.user.findUnique({ where: { address: receiverAddress } })
      if (!sender || !receiver) {
        set.status = 404
        return { error: 'User not found' }
      }
      const donation = await prisma.donation.create({
        data: {
          senderId: sender.id,
          receiverId: receiver.id,
          videoId: videoId || null,
          amount,
          txHash,
          message: message || null,
        }
      })
      return { success: true, donation }
    } catch (e: any) {
      set.status = 500
      return { error: e.message }
    }
  })
  .get('/api/donations/:address', async ({ params }) => {
    const user = await prisma.user.findUnique({ where: { address: params.address } })
    if (!user) return { donations: [] }
    const donations = await prisma.donation.findMany({
      where: { receiverId: user.id },
      include: {
        sender: { select: { address: true, username: true } },
        video: { select: { id: true, title: true } }
      },
      orderBy: { createdAt: 'desc' }
    })
    return { donations }
  })
  .get('/api/videos/:id/donations', async ({ params, set }) => {
    const video = await prisma.video.findUnique({ where: { id: params.id }, select: { id: true } })
    if (!video) {
      set.status = 404
      return { error: 'Video not found' }
    }
    const donations = await prisma.donation.findMany({
      where: { videoId: video.id },
      include: {
        sender: { select: { address: true, username: true, avatar: true } },
        receiver: { select: { address: true } }
      },
      orderBy: { createdAt: 'desc' }
    })
    return { donations }
  })

app.listen(process.env.ELYSIA_PORT || 4000)

console.log(`Elysia server running on http://localhost:${process.env.ELYSIA_PORT || 4000}`)
