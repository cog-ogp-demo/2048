# Quick — Internal Hosting Platform

> Upload a folder of HTML. Get a URL. That's it.

Quick is an internal hosting platform inspired by [Shopify's Quick](https://shopify.engineering/quick). Drop in a folder of HTML and assets, get back a secure URL. No frameworks, deploy pipelines, or config files.

Need a database, AI, file storage, or websockets? Those are just an API call away via the client SDK.

## Getting Started

```bash
# Start the server
bun run server/index.ts

# Open the dashboard
open http://localhost:3000
```

## Deploy from CLI

```bash
# Create a site
./cli/quick.sh create my-site

# Deploy a folder
./cli/quick.sh deploy my-site ./my-folder

# List all sites
./cli/quick.sh list
```

## Client SDK

Add the SDK to any Quick-hosted site:

```html
<script src="/sdk/quick.js"></script>
```

### Database (Firebase-style)

```js
const posts = quick.db.collection('posts');

// CRUD
const created = await posts.create({ title: 'Hello', status: 'draft' });
const all = await posts.list();
await posts.update(created.id, { status: 'published' });
await posts.delete(created.id);

// Real-time subscriptions
const unsub = posts.subscribe({
  onCreate: (doc) => console.log('New:', doc),
  onUpdate: (doc) => console.log('Updated:', doc),
  onDelete: (id) => console.log('Deleted:', id),
});
```

### AI

```js
const res = await quick.ai.chat([
  { role: 'user', content: 'Summarize this for me' }
]);
```

### File Uploads

```js
const [uploaded] = await quick.files.upload(fileInput.files[0]);
console.log(uploaded.url);
```

### Identity

```js
const user = await quick.identity.me();
// { id, email, name, title, team, avatar }
```

### WebSockets

```js
const ws = quick.websocket((msg) => console.log(msg));
ws.send({ type: 'hello' });
```

## Architecture

```
Browser ──→ Bun Server ──→ /sites/{name}/*   (static files from disk)
                       ──→ /api/db/...       (SQLite document store)
                       ──→ /api/files        (file uploads)
                       ──→ /api/ai/chat      (AI proxy)
                       ──→ /api/identity     (user info)
                       ──→ /ws               (WebSocket)
```

- **Sites** are folders on disk, served as static files
- **Database** is SQLite with a document/collection model — no schema needed
- **Real-time** via WebSocket subscriptions on collections
- **AI** proxied through a server-side API key so sites don't need their own
- **Identity** provided automatically — sites know who's using them

## Philosophy

- Zero config. Upload files, get a URL.
- Small, fixed set of APIs that compose well.
- No permissions, no site owners. Everyone can see and edit everything.
- Constraints breed creativity.
