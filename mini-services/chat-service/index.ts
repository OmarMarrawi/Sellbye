import { createServer, type IncomingMessage, type ServerResponse } from 'http'
import { Server, type Socket } from 'socket.io'

const PORT = 3003

type RequestListener = (req: IncomingMessage, res: ServerResponse) => void

const respondJson = (res: ServerResponse, statusCode: number, payload: unknown) => {
  const body = JSON.stringify(payload)
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(body),
  })
  res.end(body)
}

const isRestRequest = (req: IncomingMessage) => {
  if (req.method === 'GET' && req.url === '/health') return true
  if (req.method === 'POST' && req.url === '/emit') return true
  return false
}

// REST endpoints served over the same port as the socket.io server
const handleRest = (req: IncomingMessage, res: ServerResponse) => {
  // Health check endpoint
  if (req.method === 'GET' && req.url === '/health') {
    return respondJson(res, 200, { ok: true, service: 'chat-service' })
  }

  // Broadcast endpoint: POST /emit { room, event, data }
  if (req.method === 'POST' && req.url === '/emit') {
    const chunks: Buffer[] = []

    req.on('data', (chunk: Buffer) => {
      chunks.push(chunk)
    })

    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8')
        if (!raw) {
          return respondJson(res, 400, { ok: false, error: 'Request body is required' })
        }

        let body: { room?: unknown; event?: unknown; data?: unknown }
        try {
          body = JSON.parse(raw)
        } catch {
          return respondJson(res, 400, { ok: false, error: 'Invalid JSON body' })
        }

        const { room, event, data } = body

        if (typeof room !== 'string' || !room) {
          return respondJson(res, 400, { ok: false, error: 'Missing or invalid "room" (non-empty string required)' })
        }
        if (typeof event !== 'string' || !event) {
          return respondJson(res, 400, { ok: false, error: 'Missing or invalid "event" (non-empty string required)' })
        }

        io.to(room).emit(event, data)
        console.log(`Emitted event "${event}" to room "${room}"`)
        return respondJson(res, 200, { ok: true })
      } catch (error) {
        return respondJson(res, 500, { ok: false, error: error instanceof Error ? error.message : 'Internal error' })
      }
    })

    req.on('error', () => {
      respondJson(res, 400, { ok: false, error: 'Request stream error' })
    })

    return
  }

  // Anything else
  return respondJson(res, 404, { ok: false, error: 'Not found' })
}

const dispatcher: RequestListener = (req, res) => {
  if (isRestRequest(req)) {
    return handleRest(req, res)
  }
  // Genuine engine.io (socket.io) handshake/polling requests, e.g. "/?EIO=4&transport=polling&t=..."
  if (req.url && req.url.startsWith('/?') && req.url.includes('EIO=')) {
    return engineListeners.forEach((listener) => listener.call(httpServer, req, res))
  }
  return respondJson(res, 404, { ok: false, error: 'Not found' })
}

const httpServer = createServer(dispatcher)
const io = new Server(httpServer, {
  // DO NOT change the path, it is used by the Caddy gateway to forward the request to the correct port
  path: '/',
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
  pingTimeout: 60000,
  pingInterval: 25000,
})

/*
 * IMPORTANT re-routing note:
 * engine.io (socket.io's engine) attaches to the http server with path '/', and its
 * internal check is `path === req.url.slice(0, path.length)` — meaning it claims EVERY
 * request (GET /health and POST /emit included) and the handler passed to createServer
 * never runs. engine.io itself works this way: at attach time it removes all existing
 * "request" listeners and only calls them back when its own path check fails.
 *
 * So we take the request pipeline back: our `dispatcher` runs first, handles the REST
 * endpoints, delegates only genuine engine.io handshakes to engine.io, and 404s anything else.
 * The "upgrade" event (websocket transport) is left untouched and still handled by engine.io.
 */
const engineListeners = httpServer
  .listeners('request')
  .slice(0)
  .filter((listener) => listener !== dispatcher) as RequestListener[]
httpServer.removeAllListeners('request')
httpServer.on('request', dispatcher)

io.on('connection', (socket: Socket) => {
  console.log(`Client connected: ${socket.id}`)

  socket.on('join', ({ room }: { room: string }) => {
    if (room) {
      socket.join(room)
      console.log(`Socket ${socket.id} joined room "${room}"`)
    }
  })

  socket.on('leave', ({ room }: { room: string }) => {
    if (room) {
      socket.leave(room)
      console.log(`Socket ${socket.id} left room "${room}"`)
    }
  })

  socket.on('typing', ({ room, userId, name }: { room: string; userId: string; name?: string }) => {
    if (room) {
      socket.to(room).emit('typing', { room, userId, name })
    }
  })

  socket.on('typing-stop', ({ room, userId }: { room: string; userId: string }) => {
    if (room) {
      socket.to(room).emit('typing-stop', { room, userId })
    }
  })

  socket.on('disconnect', (reason: string) => {
    console.log(`Client disconnected: ${socket.id} (${reason})`)
  })

  socket.on('error', (error: Error) => {
    console.error(`Socket error (${socket.id}):`, error)
  })
})

httpServer.listen(PORT, () => {
  console.log(`chat-service (socket.io) running on port ${PORT}`)
})

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('Received SIGTERM signal, shutting down server...')
  io.close()
  httpServer.close(() => {
    console.log('chat-service closed')
    process.exit(0)
  })
})

process.on('SIGINT', () => {
  console.log('Received SIGINT signal, shutting down server...')
  io.close()
  httpServer.close(() => {
    console.log('chat-service closed')
    process.exit(0)
  })
})
