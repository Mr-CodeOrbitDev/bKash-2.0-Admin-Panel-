# bKash 2.0 — Sandbox Admin Panel

A standalone web admin panel for managing app-specific sandbox accounts. This panel is separate from the Flutter client application.

## Features
- Administrator sign-in
- Create sandbox accounts with an app-only phone number and 6-digit PIN
- List accounts
- Reset an account PIN
- Enable or disable an account

> Use only test credentials created for this sandbox application. Do not enter real bKash credentials or real financial account PINs. This panel does not process payments.

## Connect the backend
1. Deploy the backend from the `backend/` directory in the companion `Mr-CodeOrbitDev/bKash-2.0` repository.
2. Open `config.js` and replace `https://YOUR-BACKEND.vercel.app` with the deployed backend URL (no trailing slash).
3. Deploy this repository as a separate static site (for example, on Vercel). Set the project root to `/`.
4. Set the backend `CORS_ORIGIN` environment variable to the deployed Admin Panel origin.
5. Configure `ADMIN_EMAIL` and `ADMIN_PASSWORD_HASH` in the backend deployment environment before signing in.

## Important
The repository contains the Admin Panel frontend only. It will not authenticate or manage accounts until the companion backend is deployed and `config.js` is configured.
