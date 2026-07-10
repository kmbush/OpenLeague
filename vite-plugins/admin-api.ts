import type { Plugin, Connect } from 'vite'
import fs from 'node:fs/promises'
import path from 'node:path'

/**
 * Dev-only REST API backing the admin interface.
 *
 * This middleware is attached in `configureServer`, which Vite only calls for
 * the dev server. It is never part of `vite build`, so none of this code — and
 * no write-to-disk capability — ships in the production bundle.
 *
 * Endpoints (all under /__admin/):
 *   GET  /__admin/data/:entity   -> current JSON for an entity file
 *   PUT  /__admin/data/:entity   -> overwrite an entity file with the request body
 */

const ENTITIES: Record<string, string> = {
  league: 'league.json',
  managers: 'managers.json',
  seasons: 'seasons.json',
  season_results: 'season_results.json',
  timeline_events: 'timeline_events.json',
}

interface AdminApiOptions {
  dataDir: string
}

async function readBody(req: Connect.IncomingMessage): Promise<string> {
  const MAX_BYTES = 8 * 1024 * 1024 // generous cap for hand-edited league JSON
  return new Promise((resolve, reject) => {
    let raw = ''
    req.on('data', (chunk) => {
      raw += chunk
      if (raw.length > MAX_BYTES) {
        req.destroy()
        reject(new Error('Request body too large'))
      }
    })
    req.on('end', () => resolve(raw))
    req.on('error', reject)
  })
}

/** Only serve local requests — this dev API writes to disk. */
function isLocalRequest(req: Connect.IncomingMessage): boolean {
  const host = (req.headers.host ?? '').split(':')[0]
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host === '::1'
}

function sendJson(res: import('node:http').ServerResponse, status: number, body: unknown) {
  const payload = JSON.stringify(body)
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Cache-Control', 'no-store')
  res.end(payload)
}

export function adminApiPlugin(options: AdminApiOptions): Plugin {
  const absDataDir = path.resolve(process.cwd(), options.dataDir)

  return {
    name: 'openleague-admin-api',
    apply: 'serve', // dev only — belt-and-suspenders alongside configureServer
    configureServer(server) {
      // Make sure the target data directory exists (real-data dir may be empty
      // on a fresh clone).
      server.middlewares.use('/__admin', async (req, res, next) => {
        // Refuse non-local hosts — this endpoint writes to the filesystem.
        if (!isLocalRequest(req)) {
          return sendJson(res, 403, { error: 'Admin API is local-only' })
        }
        const url = req.url ?? ''
        const match = url.match(/^\/data\/([a-z_]+)\/?(?:\?.*)?$/)

        if (!match) {
          if (url === '/meta') {
            return sendJson(res, 200, {
              dataDir: options.dataDir,
              entities: Object.keys(ENTITIES),
            })
          }
          return next()
        }

        const entity = match[1]
        const filename = ENTITIES[entity]
        if (!filename) {
          return sendJson(res, 404, { error: `Unknown entity "${entity}"` })
        }
        const filePath = path.join(absDataDir, filename)

        try {
          if (req.method === 'GET') {
            const contents = await fs.readFile(filePath, 'utf-8').catch(() => null)
            if (contents === null) {
              // Empty real-data dir: hand back a sensible empty shape.
              return sendJson(res, 200, entity === 'league' ? {} : [])
            }
            return sendJson(res, 200, JSON.parse(contents))
          }

          if (req.method === 'PUT') {
            const raw = await readBody(req)
            let parsed: unknown
            try {
              parsed = JSON.parse(raw)
            } catch {
              return sendJson(res, 400, { error: 'Request body is not valid JSON' })
            }
            await fs.mkdir(absDataDir, { recursive: true })
            await fs.writeFile(filePath, JSON.stringify(parsed, null, 2) + '\n', 'utf-8')
            return sendJson(res, 200, { ok: true, entity, bytes: raw.length })
          }

          res.statusCode = 405
          res.end('Method Not Allowed')
        } catch (err) {
          return sendJson(res, 500, { error: String(err) })
        }
      })

      server.config.logger.info(
        `\n  \x1b[32m➜\x1b[0m  \x1b[1mAdmin API\x1b[0m writing to \x1b[36m${options.dataDir}/\x1b[0m (dev only)\n`,
      )
    },
  }
}
