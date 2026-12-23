# Fashionex — STYLE AI

> **"Your Style. Your Confidence. Our AI."**

A modern, luxury, mobile-first AI-powered fashion stylist built with **Next.js App Router**, **TypeScript**, **Vanilla CSS**, **SQLite (`better-sqlite3`)**, secure **bcrypt + HttpOnly JWT sessions**, **private ownership-verified photo storage**, and real **Google Gemini / OpenAI** vision and image generation integrations.

## Features
- **Five-Tab Mobile-First Navigation**: `HOME | AI STYLIST | RATE OUTFIT | WARDROBE | PROFILE`
- **AI Outfit Rating (`/rate`)**: Upload or snap a photo. Real vision AI scores `/10`, evaluates shirt/top, pants/skirt, shoes, accessories, color combinations, coordination, and occasion suitability, and flags any low-confidence or out-of-frame items. Zero fake scores.
- **AI Stylist & Outfit Generator (`/stylist`)**: Tailored outfits based on presentation, age range, optional body proportions, colors, budget, occasion, weather, location, and cultural context — plus a multi-select generator across all **26 fashion categories** and AI outfit visualization.
- **Virtual Wardrobe (`/wardrobe`)**: Upload private photos of your existing garments and ask AI to assemble outfits exclusively from clothes you already own.
- **10 Style Personalities**: Old Money, Streetwear, Minimalist, Casual, Luxury, Korean Fashion, Vintage, Y2K, Sporty, Elegant.
- **Profile & Membership (`/profile`)**: Profile picture upload, saved outfits archive, rating history, preferences, and Free vs Premium plan management.
- **Security & Privacy**: User-uploaded photos are stored outside `public/` inside `data/uploads/` and served exclusively through `/api/media/[id]` after verifying session ownership.

## Quick Start (Local Development)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy environment variables and add your real AI API key:
   ```bash
   cp .env.example .env.local
   ```
   Edit `.env.local` and set **at least one** of:
   - `GEMINI_API_KEY` (Google AI Studio — enables Gemini Vision + Imagen)
   - `OPENAI_API_KEY` (OpenAI Platform — enables `gpt-4o-mini` Vision + `gpt-image-1`)
   - `AUTH_SECRET` (generate via `openssl rand -hex 32`)
3. Run locally:
   ```bash
   npm run dev
   ```
4. Open `http://localhost:3000`.

## Hosting Options

### Option 1: Docker / Any VPS (DigitalOcean, Hetzner, AWS EC2, Ubuntu)
```bash
cp .env.example .env.local
# Add GEMINI_API_KEY or OPENAI_API_KEY and AUTH_SECRET to .env.local
docker compose up -d --build
```
Your SQLite database and private photos persist safely inside the `fashionex_data` volume.

### Option 2: Render (Recommended 1-Click Persistent Hosting)
1. Push this folder to a GitHub repository.
2. On [render.com](https://render.com), click **New → Blueprint** and select the repo (`render.yaml` is already included).
3. Enter your `GEMINI_API_KEY` (or `OPENAI_API_KEY`) when prompted.
4. Render builds the Docker container and mounts a 5 GB persistent disk at `/app/data`.

### Option 3: Railway
1. Push to GitHub and create a new project on [railway.app](https://railway.app).
2. Add a Volume mounted at `/app/data`.
3. Add environment variables: `AUTH_SECRET`, `FASHIONEX_DATA_DIR=/app/data`, `COOKIE_SECURE=true`, and `GEMINI_API_KEY` or `OPENAI_API_KEY`.
4. Railway detects the `Dockerfile` and deploys automatically.

> **Note on Vercel:** Vercel uses an ephemeral read-only filesystem, so local SQLite (`data/fashionex.db`) and local photo storage (`data/uploads/`) will not persist there. For Vercel deployment, swap `src/lib/db.ts` to Turso/Postgres and media uploads to S3/Cloudflare R2/Vercel Blob.

## Production Billing Note
`/api/plan` currently lets users toggle between Free and Premium preview tiers so you can test quotas immediately. Before charging real users, connect Stripe Checkout or Lemon Squeezy webhook verification inside `src/app/api/plan/route.ts`.
