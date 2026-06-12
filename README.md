# QueryPal

> DBeaver, reimagined for the AI age.

A native macOS database client with AI-powered natural language queries. Built with **Tauri 2.0** (Rust + React + TypeScript).

![QueryPal](https://img.shields.io/badge/QueryPal-v0.1.0-purple)

## Features

- **AI-Powered Queries** — Ask questions about your data in plain English, get SQL instantly
- **Native macOS App** — Lightweight (~10MB), fast startup, system WebKit (no bundled Chromium)
- **Schema Browser** — Explore tables, columns, types, and row counts at a glance
- **Monaco SQL Editor** — Full syntax highlighting, autocomplete, and multi-query execution
- **Results Table** — Sort, copy cells, export to CSV
- **Query History** — All executed queries tracked with timing and results
- **Dark UI** — Designed for late-night database sessions
- **OpenAI-Compatible** — Works with OpenAI, Ollama, LM Studio, or any OpenAI-compatible API

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Native Shell | [Tauri 2.0](https://tauri.app) (Rust) |
| UI | React 19 + TypeScript |
| Styling | Tailwind CSS |
| Editor | Monaco Editor |
| Database | rusqlite (SQLite) |
| AI | OpenAI-compatible chat completions API |

## Getting Started

### Prerequisites

- [Rust](https://rustup.rs/) (1.75+)
- [Node.js](https://nodejs.org/) (18+)
- macOS system dependencies (installed automatically by Tauri)

### Development

```bash
# Install dependencies
npm install

# Run in development mode (hot-reload)
npm run tauri dev

# Build production app
npm run tauri build
```

### Web-only Development (no Rust required)

The frontend runs standalone with a mock backend for quick UI iteration:

```bash
npm run dev
# Open http://localhost:1420
```

## Usage

### Connect a Database

1. Click **Connect** in the sidebar or welcome screen
2. Choose **Demo Database** for a quick tour, or enter a path to your `.db` file
3. Your schema appears in the sidebar

### AI Queries

1. Click the **AI** tab or sparkle icon
2. Type a question like "Show me all users who placed orders over $100"
3. Click **Run Query** to execute, or **Open in Editor** to edit first

### SQL Editor

- Write SQL directly with full Monaco editor features
- **⌘+Enter** to execute (select text first to run partial queries)
- Results appear below with sorting and export options

### Settings

Configure your AI provider:
- **API Key** — Your OpenAI (or compatible) API key
- **API URL** — Default: `https://api.openai.com/v1` (change for Ollama, etc.)
- **Model** — Default: `gpt-4o-mini`

## Architecture

```
querypal/
├── src/                    # React frontend
│   ├── components/         # UI components
│   ├── lib/                # Backend bindings, types, mock layer
│   └── App.tsx             # Main application
├── src-tauri/              # Rust backend
│   └── src/
│       ├── lib.rs          # Tauri commands & app setup
│       ├── db.rs           # Database connection & query execution
│       └── ai.rs           # AI/LLM integration
└── package.json
```

## Roadmap

- [ ] PostgreSQL support
- [ ] MySQL support
- [ ] Connection persistence (saved connections)
- [ ] Query result visualization (charts)
- [ ] Multi-database joins
- [ ] Schema diff & migrations
- [ ] AI-powered index suggestions
- [ ] Export to multiple formats (JSON, Parquet)

## License

MIT
