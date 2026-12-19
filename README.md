# bKash 2.0 — Admin Panel v2

A redesigned, animated, feature-rich sandbox admin console. Pure HTML/CSS/JS —
no build step, no framework, deploys as a static site.

## Features
- Glassmorphism login screen with animated gradient background
- Dashboard with live stat cards (total / active / disabled / created today) with count-up animation
- Search + sort accounts (newest, oldest, name, active-first)
- Create-account modal with a one-click random PIN generator
- Reset-PIN modal (no more browser `prompt()`)
- Animated enable/disable toggle switch
- Toast notifications instead of `alert()`
- Light / dark mode (remembers your choice)
- Skeleton loading state + empty state
- Fully responsive (mobile-friendly)

## Setup
1. Open `config.js` and set `API_BASE_URL` to your deployed backend URL (already set to the current backend).
2. Deploy this folder as a static site (Vercel: Root Directory = `/`, Framework = Other).
3. Set the backend's `CORS_ORIGIN` environment variable to this panel's deployed URL, then redeploy the backend.
4. Sign in with the `ADMIN_EMAIL` / `ADMIN_PASSWORD_HASH` configured on the backend.

> Sandbox only — do not enter real financial credentials or real PINs.
