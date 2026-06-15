# OIF Pantry

A simple web app for office snack and beverage ordering, powered by the Office Improvement Fund ($50/quarter per employee).

Designed to be accessed via QR code — scan, pick items, submit your interest.

## Features

- Pre-populated tiles for common pantry items (kombucha, sparkling water, snacks, etc.)
- Add custom items with name, price, and optional image URL
- Submit your interest with your name and OIF budget opt-in
- Google Sheets as a lightweight "database" (no server required)
- Mobile-first, responsive design

## Setup

```bash
npm install
npm run dev
```

### Google Sheets Integration

To persist data, create a Google Sheet with two tabs:

1. **Items** — columns: `id | name | price | imageUrl | isCustom`
2. **Orders** — columns: `timestamp | name | items | total | useOIF`

Then set environment variables (or create a `.env` file):

```env
VITE_GOOGLE_SHEETS_API_KEY=your-api-key
VITE_GOOGLE_SHEETS_ID=your-spreadsheet-id
```

The API key needs read/write access to the Google Sheets API. You can create one at:
https://console.cloud.google.com/apis/credentials

Make sure to enable the **Google Sheets API** in your project and share the spreadsheet with "Anyone with the link" (Editor access) if using an API key.

### Without Google Sheets

The app works in "demo mode" without any configuration — items are shown from a built-in default list, and submissions are displayed as successful but not persisted.

## Deployment

Build for production:

```bash
npm run build
```

The `dist/` folder can be deployed to any static hosting (GitHub Pages, Netlify, Vercel, Cloudflare Pages, etc.).

Generate a QR code pointing to the deployed URL and print it for the office!

## Tech Stack

- React 19 + TypeScript
- Vite
- Google Sheets API v4 (client-side)
