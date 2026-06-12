import { Database } from "bun:sqlite"
import { readdir, mkdir, stat, unlink, readFile } from "fs/promises"
import { join, extname, basename, relative } from "path"
import { existsSync } from "fs"

// ── Config ──────────────────────────────────────────────────────────────────
const PORT = Number(process.env.PORT) || 3000
const BASE_DIR = join(import.meta.dir, "..")
const SITES_DIR = join(BASE_DIR, "sites")
const UPLOADS_DIR = join(BASE_DIR, "uploads")
const DASHBOARD_DIR = join(BASE_DIR, "dashboard")
const SDK_DIR = join(BASE_DIR, "sdk")

await mkdir(SITES_DIR, { recursive: true })
await mkdir(UPLOADS_DIR, { recursive: true })

// ── SQLite document store (shared across all sites) ─────────────────────────
const db = new Database(join(BASE_DIR, "quick.db"))
db.run("PRAGMA journal_mode = WAL")
db.run(`CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY,
  site TEXT NOT NULL,
  collection TEXT NOT NULL,
  data TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
)`)
db.run(`CREATE INDEX IF NOT EXISTS idx_docs_site_col ON documents(site, collection)`)

// ── WebSocket subscription registry ─────────────────────────────────────────
type Subscriber = {
  ws: ServerWebSocket<WsData>
  site: string
  collection: string
}
const subscribers: Subscriber[] = []

function notifySubscribers(site: string, collection: string, event: string, payload: unknown) {
  const msg = JSON.stringify({ event, collection, data: payload })
  for (const sub of subscribers) {
    if (sub.site === site && sub.collection === collection) {
      try { sub.ws.send(msg) } catch {}
    }
  }
}

// ── Mime type helper ────────────────────────────────────────────────────────
const MIME: Record<string, string> = {
  ".html": "text/html", ".css": "text/css", ".js": "text/javascript",
  ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".gif": "image/gif", ".svg": "image/svg+xml",
  ".ico": "image/x-icon", ".woff": "font/woff", ".woff2": "font/woff2",
  ".ttf": "font/ttf", ".mp4": "video/mp4", ".webm": "video/webm",
  ".webp": "image/webp", ".pdf": "application/pdf", ".txt": "text/plain",
  ".xml": "application/xml", ".wasm": "application/wasm",
  ".mjs": "text/javascript", ".ts": "text/javascript",
  ".map": "application/json",
}

function mimeType(filepath: string): string {
  return MIME[extname(filepath).toLowerCase()] ?? "application/octet-stream"
}

// ── Mock identity ───────────────────────────────────────────────────────────
function mockIdentity() {
  return {
    id: "user-001",
    email: "demo@quick.internal",
    name: "Demo User",
    title: "Engineer",
    team: "Platform",
    avatar: `https://api.dicebear.com/7.x/initials/svg?seed=DU`,
  }
}

// ── CORS / JSON helpers ─────────────────────────────────────────────────────
function corsHeaders(): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Quick-Site",
  }
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders() },
  })
}

// ── List all sites ──────────────────────────────────────────────────────────
async function listSites() {
  if (!existsSync(SITES_DIR)) return []
  const entries = await readdir(SITES_DIR, { withFileTypes: true })
  const sites = []
  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    const siteDir = join(SITES_DIR, entry.name)
    const info = await stat(siteDir)
    const files = await readdir(siteDir, { recursive: true })
    sites.push({
      name: entry.name,
      files: files.length,
      created: info.birthtime.toISOString(),
      updated: info.mtime.toISOString(),
      url: `/sites/${entry.name}/`,
    })
  }
  return sites
}

// ── Serve static file ───────────────────────────────────────────────────────
async function serveStatic(dir: string, filepath: string): Promise<Response | null> {
  const fullPath = join(dir, filepath)
  if (!fullPath.startsWith(dir)) return new Response("Forbidden", { status: 403 })
  const file = Bun.file(fullPath)
  if (!(await file.exists())) return null
  return new Response(file, {
    headers: { "Content-Type": mimeType(fullPath), ...corsHeaders() },
  })
}

// ── Type for WebSocket data ─────────────────────────────────────────────────
type WsData = { site?: string }

// ── Main server ─────────────────────────────────────────────────────────────
const server = Bun.serve<WsData>({
  port: PORT,
  async fetch(req, server) {
    const url = new URL(req.url)
    const path = url.pathname
    const method = req.method

    // CORS preflight
    if (method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders() })
    }

    // ── WebSocket upgrade ───────────────────────────────────────────────
    if (path === "/ws") {
      const site = url.searchParams.get("site") || "default"
      const upgraded = server.upgrade(req, { data: { site } })
      if (upgraded) return undefined as unknown as Response
      return new Response("WebSocket upgrade failed", { status: 400 })
    }

    // ── Dashboard ───────────────────────────────────────────────────────
    if (path === "/" || path === "/dashboard" || path === "/dashboard/") {
      return new Response(Bun.file(join(DASHBOARD_DIR, "index.html")), {
        headers: { "Content-Type": "text/html" },
      })
    }

    // ── SDK serving ─────────────────────────────────────────────────────
    if (path === "/sdk/quick.js") {
      return new Response(Bun.file(join(SDK_DIR, "quick.js")), {
        headers: { "Content-Type": "text/javascript", ...corsHeaders() },
      })
    }

    // ── API: List sites ─────────────────────────────────────────────────
    if (path === "/api/sites" && method === "GET") {
      return json(await listSites())
    }

    // ── API: Create site ────────────────────────────────────────────────
    if (path === "/api/sites" && method === "POST") {
      const body = await req.json() as { name?: string }
      const name = body.name?.toLowerCase().replace(/[^a-z0-9-]/g, "")
      if (!name) return json({ error: "Invalid site name" }, 400)
      const siteDir = join(SITES_DIR, name)
      await mkdir(siteDir, { recursive: true })
      // Create a default index.html
      const defaultHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${name} — Quick</title>
  <script src="/sdk/quick.js"><\/script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: system-ui, -apple-system, sans-serif; background: #0a0a0a; color: #e5e5e5; min-height: 100vh; display: flex; align-items: center; justify-content: center; }
    .container { text-align: center; padding: 2rem; }
    h1 { font-size: 2.5rem; margin-bottom: 0.5rem; background: linear-gradient(135deg, #22d3ee, #a78bfa); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    p { color: #737373; font-size: 1.1rem; }
    code { background: #1a1a2e; padding: 0.2em 0.5em; border-radius: 4px; font-size: 0.9rem; color: #22d3ee; }
  </style>
</head>
<body>
  <div class="container">
    <h1>${name}</h1>
    <p>Your Quick site is live!</p>
    <p style="margin-top: 1rem;">Edit files in <code>sites/${name}/</code> or deploy with the CLI.</p>
  </div>
</body>
</html>`
      await Bun.write(join(siteDir, "index.html"), defaultHtml)
      return json({ name, url: `/sites/${name}/` }, 201)
    }

    // ── API: Delete site ────────────────────────────────────────────────
    if (path.startsWith("/api/sites/") && method === "DELETE") {
      const name = path.split("/api/sites/")[1]?.replace(/\/$/, "")
      if (!name) return json({ error: "Missing site name" }, 400)
      const siteDir = join(SITES_DIR, name)
      if (!existsSync(siteDir)) return json({ error: "Site not found" }, 404)
      const { rmSync } = await import("fs")
      rmSync(siteDir, { recursive: true, force: true })
      // Also delete associated documents
      db.run("DELETE FROM documents WHERE site = ?", [name])
      return json({ ok: true })
    }

    // ── API: Deploy (upload files to a site) ────────────────────────────
    if (path.startsWith("/api/deploy/") && method === "POST") {
      const name = path.split("/api/deploy/")[1]?.replace(/\/$/, "")
      if (!name) return json({ error: "Missing site name" }, 400)
      const siteDir = join(SITES_DIR, name)
      await mkdir(siteDir, { recursive: true })

      const contentType = req.headers.get("content-type") || ""

      // Handle multipart form uploads
      if (contentType.includes("multipart/form-data")) {
        const formData = await req.formData()
        const files: string[] = []
        for (const [key, value] of formData.entries()) {
          if (value instanceof File) {
            const filePath = key || value.name
            const targetPath = join(siteDir, filePath)
            await mkdir(join(targetPath, ".."), { recursive: true })
            await Bun.write(targetPath, value)
            files.push(filePath)
          }
        }
        return json({ site: name, deployed: files.length, files })
      }

      // Handle JSON body with inline files
      if (contentType.includes("application/json")) {
        const body = await req.json() as { files?: Record<string, string> }
        if (!body.files) return json({ error: "No files provided" }, 400)
        const deployed: string[] = []
        for (const [filename, content] of Object.entries(body.files)) {
          const targetPath = join(siteDir, filename)
          await mkdir(join(targetPath, ".."), { recursive: true })
          await Bun.write(targetPath, content)
          deployed.push(filename)
        }
        return json({ site: name, deployed: deployed.length, files: deployed })
      }

      return json({ error: "Unsupported content type" }, 400)
    }

    // ── API: Database — CRUD ────────────────────────────────────────────
    const dbMatch = path.match(/^\/api\/db\/([^/]+)\/([^/]+)(?:\/([^/]+))?$/)
    if (dbMatch) {
      const [, site, collection, docId] = dbMatch

      // GET collection or single doc
      if (method === "GET") {
        if (docId) {
          const row = db.query("SELECT * FROM documents WHERE id = ? AND site = ? AND collection = ?")
            .get(docId, site, collection) as { data: string } | null
          if (!row) return json({ error: "Not found" }, 404)
          return json({ id: docId, ...JSON.parse(row.data) })
        }
        // List with optional query params
        const limit = Number(url.searchParams.get("limit")) || 100
        const offset = Number(url.searchParams.get("offset")) || 0
        const rows = db.query(
          "SELECT id, data, created_at, updated_at FROM documents WHERE site = ? AND collection = ? ORDER BY created_at DESC LIMIT ? OFFSET ?"
        ).all(site, collection, limit, offset) as Array<{ id: string; data: string; created_at: string; updated_at: string }>
        return json(rows.map(r => ({ id: r.id, ...JSON.parse(r.data), _created: r.created_at, _updated: r.updated_at })))
      }

      // POST — create
      if (method === "POST") {
        const data = await req.json()
        const id = docId || crypto.randomUUID()
        db.run(
          "INSERT INTO documents (id, site, collection, data) VALUES (?, ?, ?, ?)",
          [id, site, collection, JSON.stringify(data)]
        )
        const doc = { id, ...data }
        notifySubscribers(site, collection, "create", doc)
        return json(doc, 201)
      }

      // PUT — update
      if (method === "PUT" && docId) {
        const data = await req.json()
        const existing = db.query("SELECT id FROM documents WHERE id = ? AND site = ? AND collection = ?")
          .get(docId, site, collection)
        if (!existing) return json({ error: "Not found" }, 404)
        db.run(
          "UPDATE documents SET data = ?, updated_at = datetime('now') WHERE id = ? AND site = ? AND collection = ?",
          [JSON.stringify(data), docId, site, collection]
        )
        const doc = { id: docId, ...data }
        notifySubscribers(site, collection, "update", doc)
        return json(doc)
      }

      // DELETE
      if (method === "DELETE" && docId) {
        db.run(
          "DELETE FROM documents WHERE id = ? AND site = ? AND collection = ?",
          [docId, site, collection]
        )
        notifySubscribers(site, collection, "delete", { id: docId })
        return json({ ok: true })
      }
    }

    // ── API: File uploads ───────────────────────────────────────────────
    if (path === "/api/files" && method === "POST") {
      const site = req.headers.get("x-quick-site") || "default"
      const uploadDir = join(UPLOADS_DIR, site)
      await mkdir(uploadDir, { recursive: true })
      const formData = await req.formData()
      const uploaded: Array<{ name: string; url: string; size: number }> = []
      for (const [, value] of formData.entries()) {
        if (value instanceof File) {
          const safeName = `${Date.now()}-${value.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`
          await Bun.write(join(uploadDir, safeName), value)
          uploaded.push({
            name: value.name,
            url: `/api/files/${site}/${safeName}`,
            size: value.size,
          })
        }
      }
      return json(uploaded, 201)
    }

    // Serve uploaded files
    if (path.startsWith("/api/files/") && method === "GET") {
      const rest = path.slice("/api/files/".length)
      const filePath = join(UPLOADS_DIR, rest)
      if (!filePath.startsWith(UPLOADS_DIR)) return new Response("Forbidden", { status: 403 })
      const file = Bun.file(filePath)
      if (!(await file.exists())) return json({ error: "File not found" }, 404)
      return new Response(file, {
        headers: { "Content-Type": mimeType(filePath), ...corsHeaders() },
      })
    }

    // ── API: AI proxy ───────────────────────────────────────────────────
    if (path === "/api/ai/chat" && method === "POST") {
      const body = await req.json() as { messages?: Array<{ role: string; content: string }>; model?: string }
      if (!body.messages) return json({ error: "messages required" }, 400)

      const apiKey = process.env.OPENCODE_ZEN_KEY
      if (!apiKey) {
        return json({ error: "AI not configured — no API key available" }, 503)
      }

      try {
        const res = await fetch("https://api.opencode.ai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: body.model || "gpt-4o-mini",
            messages: body.messages,
          }),
        })
        const data = await res.json()
        return json(data)
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Unknown error"
        return json({ error: "AI request failed", details: message }, 502)
      }
    }

    // ── API: Identity ───────────────────────────────────────────────────
    if (path === "/api/identity" && method === "GET") {
      return json(mockIdentity())
    }

    // ── Serve sites ─────────────────────────────────────────────────────
    if (path.startsWith("/sites/")) {
      const parts = path.slice("/sites/".length).split("/")
      const siteName = parts[0]
      const filePath = parts.slice(1).join("/") || "index.html"
      const siteDir = join(SITES_DIR, siteName)

      if (!existsSync(siteDir)) return json({ error: "Site not found" }, 404)

      const response = await serveStatic(siteDir, filePath)
      if (response) return response

      // Try index.html for directory paths
      if (!filePath.includes(".")) {
        const indexResponse = await serveStatic(siteDir, filePath + "/index.html")
        if (indexResponse) return indexResponse
      }

      return new Response("Not Found", { status: 404 })
    }

    // ── Dashboard static assets ─────────────────────────────────────────
    const dashResponse = await serveStatic(DASHBOARD_DIR, path.slice(1))
    if (dashResponse) return dashResponse

    return new Response("Not Found", { status: 404 })
  },

  websocket: {
    open(ws) {
      // Client subscribes to collections via messages
    },
    message(ws, message) {
      try {
        const data = JSON.parse(String(message))
        if (data.action === "subscribe") {
          subscribers.push({
            ws,
            site: data.site || ws.data.site || "default",
            collection: data.collection,
          })
          ws.send(JSON.stringify({ event: "subscribed", collection: data.collection }))
        }
      } catch {}
    },
    close(ws) {
      const idx = subscribers.findIndex(s => s.ws === ws)
      if (idx !== -1) subscribers.splice(idx, 1)
    },
  },
})

console.log(`
  ╔══════════════════════════════════════════════╗
  ║         Quick — Internal Hosting Platform    ║
  ║                                              ║
  ║   Dashboard:  http://localhost:${PORT}           ║
  ║   Sites:      http://localhost:${PORT}/sites/    ║
  ║   API:        http://localhost:${PORT}/api/      ║
  ║   WebSocket:  ws://localhost:${PORT}/ws          ║
  ╚══════════════════════════════════════════════╝
`)
