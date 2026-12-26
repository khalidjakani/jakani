# JAKANI — AI Innovation & Development

A modern, multilingual (Arabic / French / English) marketing website for **JAKANI**, an AI company that builds **marketable digital products with real commercial value** — not just AI tools, but solutions you can sell.

## What's inside

- **4 service areas**: AI Business Assistant · AI Automation · AI Software Development · AI Innovation
- **Our approach**: product thinking, AI expertise, speed to market, measurable ROI
- **Products**: ChatSuite, FlowAI, VisionKit (ready-made & custom)
- **Process**: Discover → Design → Build → Launch → Scale
- **Trilingual** (AR / FR / EN) with a language switcher, persisted in `localStorage`
- **RTL + LTR** aware (logical CSS properties), fully responsive
- **Zero dependencies**, no build step — pure HTML/CSS/JS

## Project structure

```
.
├── index.html              # main page (trilingual via data-i18n)
├── 404.html                # custom 404 page
├── assets/
│   ├── css/styles.css      # design system + responsive layout
│   ├── js/i18n.js          # AR/FR/EN translation dictionary
│   ├── js/app.js           # language switch, mobile nav, reveal, contact form
│   └── img/favicon.svg
├── wrangler.toml           # Cloudflare Pages config
└── README.md
```

Edit the content in `assets/js/i18n.js` to change any text. Edit `assets/css/styles.css` for styling.

## Local preview

```bash
# any static server works, e.g.:
python3 -m http.server 8080
# then open http://localhost:8080
```

## Deploy to Cloudflare Pages

This is a plain static site (no build command, output = repo root).

### Option A — Git integration (recommended)
1. Push this repo to GitHub (`khalidjakani/jakani`).
2. In Cloudflare Dashboard → **Workers & Pages → Create → Pages → Connect to Git**.
3. Select the repository and branch.
4. Framework preset: **None**.
5. **Build command**: leave empty.
6. **Build output directory**: leave empty (uses repo root) or set to `.`.
7. Deploy. Every push redeploys automatically.

### Option B — Wrangler CLI
```bash
npm install -g wrangler
wrangler pages deploy .
```

## Contact
hello@jakani.ai · Morocco 🇲🇦
