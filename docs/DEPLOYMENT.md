# Vercel Deployment Guide — AI Bootcamp

This project is fully configured and linked to the dedicated Vercel project **`ai-bootcamp-lms`**.

### Production Endpoints
- **Production URL**: 👉 **[https://ai-bootcamp-lms-zeta.vercel.app](https://ai-bootcamp-lms-zeta.vercel.app)**
- **Vercel Project**: `ai-bootcamp-lms` (`prj_eeUC325GKlBlG5qNfFRTsNwXzt18`)
- **Team**: `swapnilguptaxi-gmailcoms-projects`

> ⚠️ **CRITICAL DEPLOYMENT CONSTRAINT**:
> All production and preview deployments for this codebase must target `ai-bootcamp-lms`.
> **DO NOT** deploy or alias to `https://miracle-star.vercel.app`.

---

## 1. Prerequisites & Environment Variables

When deploying to Vercel, configure the following environment variables in **Project Settings &rarr; Environment Variables**:

| Variable | Description | Example / Recommended Value |
|---|---|---|
| `DATABASE_URL` | Local SQLite fallback (`prisma/dev.db`) | `file:./dev.db` |
| `TURSO_DATABASE_URL` | Turso libSQL URL (auto-set by Vercel Turso integration) | `libsql://ai-bootcamp-db-...turso.io` |
| `TURSO_AUTH_TOKEN` | Turso auth token (auto-set by Vercel Turso integration) | Provided by Turso / Vercel Marketplace |
| `NEXTAUTH_URL` | Canonical URL of your deployment | `https://ai-bootcamp-lms-zeta.vercel.app` |
| `NEXTAUTH_SECRET` | 32+ character random string | Generate with: `openssl rand -base64 32` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | *(Optional)* Enables Continue with Google on /login | Set both from a Google OAuth web client |
| `NEXT_PUBLIC_APP_URL`| Canonical frontend URL for links/OG | `https://ai-bootcamp-lms-zeta.vercel.app` |
| `ANTHROPIC_API_KEY` | *(Optional)* Enables AI features (Claude) | Key from console.anthropic.com; unset hides AI features |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `EMAIL_FROM` | *(Optional)* Password reset and booking emails via SMTP | e.g. Resend: `smtp.resend.com`, port `465` |
| `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` / `TWILIO_WHATSAPP_FROM` | *(Optional)* Automatic WhatsApp messages | Twilio WhatsApp sender number |
| `ADMIN_NOTIFY_EMAIL` | *(Optional)* Inbox for new-booking alerts | `bookings@your-domain.com` |
| `PRACTICE_TIMEZONE` / `DEFAULT_COUNTRY_CODE` | Booking timezone and default phone country code | `Asia/Kolkata`, `91` |
| `CRON_SECRET` | Protects the daily reminder job (`vercel.json` cron) | `openssl rand -hex 32` |
| `INITIAL_SUPER_ADMIN_EMAIL` | *(Optional)* Initial admin email | `superadmin@aibootcamp.dev` |
| `INITIAL_SUPER_ADMIN_PASSWORD` | *(Optional)* Initial admin pass | Strong production password |

> **SQLite & Turso on Vercel:** When `TURSO_DATABASE_URL` (and `TURSO_AUTH_TOKEN`) are configured via the Vercel Turso Marketplace integration (`ai-bootcamp-db`), `src/lib/prisma.ts` connects to Turso over `@prisma/adapter-libsql` for durable, persistent SQLite reads and writes across all serverless instances. Without `TURSO_DATABASE_URL`, the app falls back to copying `prisma/dev.db` to `/tmp` on Vercel (ephemeral) or using `prisma/dev.db` locally.

---

For Google sign-in, register an authorized redirect URI ending in `/api/auth/callback/google` for each environment, using its exact `NEXTAUTH_URL` origin. Google sign-in creates an account on first use. Existing email/password accounts continue to use their original sign-in method.

## 2. Automated Build Pipeline

The project includes built-in hooks in `package.json` for Vercel's build lifecycle:
- **`postinstall`**: Runs `prisma generate` immediately upon dependency installation.
- **`build`**: Runs `prisma generate && next build` to guarantee client bindings and build all 33 static and dynamic routes.
- **`vercel.json`**: Explicitly targets the Next.js framework preset.

---

## 3. Database Migration / Schema Push

Before deploying the account changes to an existing database, apply `prisma/migrations/20261214000000_authentication_account/migration.sql` once using your SQLite or Turso SQL client. The migration adds two columns and a unique index. The Turso initialization script skips existing databases. A fresh schema created with Prisma already includes these changes.

Before your first deployment, create/refresh the committed SQLite database:

```bash
DATABASE_URL="file:./dev.db" npx prisma db push

# (Optional) Seed initial services, classes, and admin user
DATABASE_URL="file:./dev.db" npm run prisma:seed

# Then commit prisma/dev.db
```

---

## 4. Deploying via Vercel CLI

The repository is pre-linked to `ai-bootcamp-lms` via `.vercel/project.json`.

```bash
# 1-command Production Deployment (recommended)
npm run deploy

# Or via Vercel CLI directly:
NO_UPDATE_NOTIFIER=1 vercel deploy --prod --yes
```

To re-link if needed:
```bash
vercel link --project ai-bootcamp-lms --yes
```

---

## 5. Verification Checklist

- [x] Next.js 15 App Router with full static generation (SSG/ISR)
- [x] Zero build errors (`npm run build` passes with exit code 0)
- [x] Zero ESLint errors (`npm run lint` passes with exit code 0)
- [x] `src/app/not-found.tsx` custom 404 page configured
- [x] OpenGraph `metadataBase` configured in root layout
- [x] Edge Runtime safe middleware (no Node-only native modules in `middleware.ts`)
- [x] Serverless-safe Prisma client singleton in `src/lib/prisma.ts`
- [x] Public static assets and `public/landing.html` available at root


---

## Booking notifications

- **Email** goes through SMTP (`nodemailer`), so any provider works. Without SMTP settings, messages are logged as *skipped* (and printed to the console in development).
- **WhatsApp** is sent automatically through Twilio when the `TWILIO_*` variables are set. Note: WhatsApp only allows business-initiated messages to use pre-approved templates outside a 24-hour conversation window, so register templates in Twilio for production use. Without Twilio, every booking in the admin dashboard has a one-click **Open WhatsApp chat** button with the message pre-filled.
- **Reminders** are sent by `/api/cron/reminders`, scheduled daily in `vercel.json` (Vercel Hobby plans run crons once a day). It reminds every confirmed booking starting within the next 36 hours, once.
