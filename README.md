# Bantayan Island Trip Web App (Jan 1–3, 2027)

Interactive, mobile-friendly 3-day, 2-night trip planner for **6 travelers** heading from Cebu City to **Bantayan Island, Cebu (Santa Fe & Bantayan Town Center)**.

Built with **Vite + React + Tailwind CSS + Leaflet (OpenStreetMap)** and **Open-Meteo** — 100% static, free, open-source, zero API keys, and configured with portable relative paths (`base: './'`) so the exact same build deploys cleanly to **both GitHub Pages and Codeberg Pages**.

## Features

1. **Places & Map** — Split-view Leaflet/OpenStreetMap explorer (mobile List/Map + bottom sheet), 9 verified Santa Fe & Bantayan Center places, category filters, custom origin pin distance/time routes, and cached photo galleries.
2. **3-Day Itinerary** — Day 1–3 sub-tabs with numbered day-only route pins, connecting polylines, transit banners, and `localStorage` Visited checkboxes.
3. **Budget & Fees Calculator** — Pre-filled for 6 pax with Budget vs. Mid-Range tiers, 20% Student/Senior/PWD bus & ferry discounts, and adjustable **Motorcycle / Scooter Rental** controls (default: 3 bikes × 2 days @ ₱350/day).
4. **Motorcycle & Road Rules** — First-timer rental guide (rates, LTO Code A/A1, fueling), CITOM vs. PNP/LTO/HPG enforcement cards & fines, and an interactive `localStorage` pre-ride inspection checklist + shop memo.
5. **Local Guide & Tools** — Live Open-Meteo weather/marine outlook (Jan 1–3, 2027 pre-loaded fallback), transit & safety alerts, packing checklist, and 6-traveler auto-settling expense splitter.

---

## Local Development

```bash
npm install
npm run dev
```

Build static bundle (`dist/` with `.nojekyll`):

```bash
npm run build
npm run preview
```

---

## Dual Hosting Setup (GitHub Pages + Codeberg Pages)

The included [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) workflow builds `dist/` once using portable relative paths (`./`) and automatically publishes it to **both** GitHub Pages and Codeberg Pages on every push to `main`.

### Step 1: Enable GitHub Pages
1. Create a public GitHub repository (e.g., `bantayan-trip-2027`) and push this project to `main`:
   ```bash
   git init
   git add .
   git commit -m "Bantayan Island Jan 1-3 2027 trip app"
   git branch -M main
   git remote add origin https://github.com/<your-github-user>/<repo>.git
   git push -u origin main
   ```
2. On GitHub, go to **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.

### Step 2: Create a Codeberg Repo & Access Token
1. Sign in to [Codeberg](https://codeberg.org/) and create a matching public repository (e.g., `bantayan-trip-2027`).
2. Open **Codeberg Settings → Applications → Generate New Token**:
   - Name it (e.g., `github-actions-pages`).
   - Under **Select permissions**, grant **`repository`** → **Read and Write** (`write:repository` scope).
   - Click **Generate Token** and copy the token immediately.

### Step 3: Add Codeberg Secrets / Variables in GitHub
In your GitHub repository, open **Settings → Secrets and variables → Actions**:
1. Under **Secrets → New repository secret**, add:
   - `CODEBERG_TOKEN` — the Codeberg token you just generated.
2. Under **Variables** (or **Secrets**), add:
   - `CODEBERG_USER` — your Codeberg username.
   - `CODEBERG_REPO` — your Codeberg repository name (e.g., `bantayan-trip-2027`).

### Step 4: Trigger & Verify Both Live URLs
Push any commit to `main` (or run **Actions → Deploy to GitHub Pages & Codeberg Pages → Run workflow**), then verify both live URLs:
- **GitHub Pages:** `https://<your-github-user>.github.io/<repo>/`
- **Codeberg Pages:** `https://<your-codeberg-user>.codeberg.page/<repo>/`

*(If `CODEBERG_TOKEN` is not set yet, the workflow still deploys to GitHub Pages cleanly and prints a notice for Codeberg.)*

---

## Manual Fallback Deployment (`deploy.sh`)

You can also build and push `dist/` manually to both GitHub (`gh-pages`) and Codeberg (`pages`) at any time:

```bash
# Option A: Using git remotes named "origin" (GitHub) and "codeberg" (Codeberg)
git remote add codeberg https://codeberg.org/<codeberg-user>/<repo>.git
./deploy.sh

# Option B: Using environment variables (no extra remote required)
CODEBERG_USER="<codeberg-user>" \
CODEBERG_REPO="<repo>" \
CODEBERG_TOKEN="<token>" \
./deploy.sh
```

> Note: If you deploy manually to GitHub's `gh-pages` branch via `./deploy.sh`, set GitHub Pages Source to **Deploy from a branch → `gh-pages` / `(root)`**; if you prefer automated pushes on `main`, keep Source set to **GitHub Actions**.

---

## Swapping Place Photos

All 9 verified places and their photo definitions live in `src/data/places.ts`. Replace any image file inside `public/photos/` or swap the URL in `src/data/places.ts` to any `https://` image URL.
