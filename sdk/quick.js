/**
 * Quick SDK — Client-side API for Quick-hosted sites.
 *
 * Usage:
 *   <script src="/sdk/quick.js"></script>
 *   const posts = quick.db.collection('posts');
 *   const all = await posts.list();
 *   const created = await posts.create({ title: 'Hello' });
 */
(function (global) {
  "use strict";

  const BASE = window.location.origin;
  const SITE_NAME = (function () {
    const m = window.location.pathname.match(/^\/sites\/([^/]+)/);
    return m ? m[1] : "default";
  })();

  // ── HTTP helpers ────────────────────────────────────────────────────────
  async function api(path, opts = {}) {
    const headers = { "Content-Type": "application/json", "X-Quick-Site": SITE_NAME, ...(opts.headers || {}) };
    const res = await fetch(`${BASE}${path}`, { ...opts, headers });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: res.statusText }));
      throw new Error(err.error || res.statusText);
    }
    return res.json();
  }

  // ── Database API (Firebase-style) ───────────────────────────────────────
  function collection(name) {
    const basePath = `/api/db/${SITE_NAME}/${name}`;

    return {
      async list(opts = {}) {
        const params = new URLSearchParams();
        if (opts.limit) params.set("limit", opts.limit);
        if (opts.offset) params.set("offset", opts.offset);
        const qs = params.toString();
        return api(`${basePath}${qs ? "?" + qs : ""}`);
      },

      async get(id) {
        return api(`${basePath}/${id}`);
      },

      async create(data, id) {
        return api(id ? `${basePath}/${id}` : basePath, {
          method: "POST",
          body: JSON.stringify(data),
        });
      },

      async update(id, data) {
        return api(`${basePath}/${id}`, {
          method: "PUT",
          body: JSON.stringify(data),
        });
      },

      async delete(id) {
        return api(`${basePath}/${id}`, { method: "DELETE" });
      },

      subscribe(callbacks = {}) {
        const ws = new WebSocket(`${BASE.replace("http", "ws")}/ws?site=${SITE_NAME}`);
        ws.onopen = () => {
          ws.send(JSON.stringify({ action: "subscribe", site: SITE_NAME, collection: name }));
        };
        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data);
            if (msg.collection !== name) return;
            if (msg.event === "create" && callbacks.onCreate) callbacks.onCreate(msg.data);
            if (msg.event === "update" && callbacks.onUpdate) callbacks.onUpdate(msg.data);
            if (msg.event === "delete" && callbacks.onDelete) callbacks.onDelete(msg.data.id);
          } catch {}
        };
        return () => ws.close();
      },
    };
  }

  // ── File Upload API ─────────────────────────────────────────────────────
  const files = {
    async upload(fileOrBlob, filename) {
      const formData = new FormData();
      formData.append("file", fileOrBlob, filename || fileOrBlob.name || "upload");
      const res = await fetch(`${BASE}/api/files`, {
        method: "POST",
        headers: { "X-Quick-Site": SITE_NAME },
        body: formData,
      });
      if (!res.ok) throw new Error("Upload failed");
      return res.json();
    },
  };

  // ── AI API ──────────────────────────────────────────────────────────────
  const ai = {
    async chat(messages, opts = {}) {
      return api("/api/ai/chat", {
        method: "POST",
        body: JSON.stringify({ messages, model: opts.model }),
      });
    },
  };

  // ── Identity API ────────────────────────────────────────────────────────
  const identity = {
    async me() {
      return api("/api/identity");
    },
  };

  // ── WebSocket API (raw) ─────────────────────────────────────────────────
  function websocket(onMessage) {
    const ws = new WebSocket(`${BASE.replace("http", "ws")}/ws?site=${SITE_NAME}`);
    ws.onmessage = (event) => {
      try { onMessage(JSON.parse(event.data)); } catch { onMessage(event.data); }
    };
    return {
      send(data) { ws.send(typeof data === "string" ? data : JSON.stringify(data)); },
      close() { ws.close(); },
      get raw() { return ws; },
    };
  }

  // ── Export ──────────────────────────────────────────────────────────────
  global.quick = {
    site: SITE_NAME,
    db: { collection },
    files,
    ai,
    identity,
    websocket,
  };
})(window);
