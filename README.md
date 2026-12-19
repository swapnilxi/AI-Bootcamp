# AI Bootcamp

AI Bootcamp is a learning platform for AI engineering. Learners take courses, follow career paths, build projects, work through company simulations, and earn certificates. Instructors manage courses in the LMS. The site also includes a public catalog, mentorship bookings, and events.

## Start locally

Use Node.js 22.3 or later and npm. The default SQLite setup runs without a database server.

```bash
npm ci
cp .env.example .env
```

Copy the environment template on a fresh checkout. Generate a local value for `NEXTAUTH_SECRET` with `openssl rand -base64 32` and store it in `.env`. The local defaults use `file:./dev.db` for `DATABASE_URL` and `http://localhost:3000` for both `NEXTAUTH_URL` and `NEXT_PUBLIC_APP_URL`. If you change the port, update both URLs to match.

```bash
npm run prisma:push
npm run dev
```

Open the [local site](http://localhost:3000), create a [learner account](http://localhost:3000/register), and open [My Learning](http://localhost:3000/lms). Run `npm run prisma:seed` to load sample data into local SQLite. Set a private `SEED_PASSWORD` in your local environment if newly seeded demo accounts need password sign-in. Existing account passwords are preserved.

Run `npm run build` to generate the Prisma Client and verify a production build. Run `npm run start` to serve that build locally.

## Application map

| Route | Purpose |
| --- | --- |
| `/`, `/courses`, `/instructors` | Public homepage, course catalog, and instructor directory |
| `/lms` | Signed-in portal for enrolled courses, discovery, and learning workspaces |
| `/lms/courses/[courseSlug]` | Course overview, curriculum, preview, and enrollment |
| `/lms/courses/[courseSlug]/learn/[lessonId]` | Lesson player with playback, resources, notes, discussion, quizzes, and assignments |
| `/lms/paths/[pathSlug]`, `/lms/projects/[slug]`, `/lms/simulations/[slug]`, `/lms/lab/[slug]` | Learning paths and hands-on workspaces |
| `/lms/certifications/[slug]`, `/lms/certificates/[code]`, `/verify/certificates/[code]` | Credential study, earned certificates, and public verification |
| `/lms/studio/[courseId]`, `/lms/reviews` | Course management and learner submission review |
| `/practice`, `/progress` | Skill practice and progress |
| `/book`, `/my-bookings`, `/events` | Mentorship booking and events |
| `/dashboard`, `/dashboard/settings` | Role-based dashboard and account settings |
| `/landing` | Standalone static page served from `public/landing.html` |

Learners can preview eligible lessons before enrollment. Enrolled learners can resume from their most recent unfinished lesson. The player saves playback positions for direct video. Course access depends on publication, enrollment, and any subscriber, payment, or access-key requirements.

Instructors manage their own courses, admins manage courses across the platform, and super admins manage platform-wide roles and settings. See the [role helpers](src/lib/roles.ts) and [course access rules](src/features/courses/server/access.ts).

The [design system](AGENTS.md) describes shared typography, controls, appearance, and simulation state conventions.

## Repository layout

| Path | Contents |
| --- | --- |
| [src/app/](src/app) | Next.js App Router pages and API entry points |
| [src/features/lms/](src/features/lms) | Portal, player, studio, progress, certificates, and workspaces |
| [src/features/courses/](src/features/courses) | Course and lesson management, enrollment, and entitlement checks |
| [src/features/](src/features) | Booking, events, certifications, and other feature modules |
| [src/content/curriculum.ts](src/content/curriculum.ts) | Seed curriculum and learning content |
| [src/components/](src/components) and [src/styles/](src/styles) | Shared UI, layout, theme tokens, and styles |
| [src/lib/](src/lib) | Authentication, database, AI, notifications, and shared utilities |
| [prisma/schema.prisma](prisma/schema.prisma) | SQLite schema and Prisma models |
| [public/](public) | Static landing page, brand assets, lesson videos, captions, and resources |
| [scripts/](scripts) | Database sync, verification, and maintenance scripts |

The app uses Next.js 15, React 19, TypeScript, Tailwind CSS, Prisma, and NextAuth. The Prisma client uses SQLite locally and the libSQL adapter when Turso is configured.

## Environment and integrations

See [the environment template](.env.example) for configuration names. Store deployment values in the hosting provider's environment settings.

| Integration | Configuration |
| --- | --- |
| Durable database on Vercel | `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` |
| Google sign-in | `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Register the callback at `<app-origin>/api/auth/callback/google`. |
| Paid enrollment and mentorship | Stripe configuration and the webhook at `/api/webhooks/stripe` |
| AI study tools | Provider configuration or learner-supplied credentials in account settings |
| Email and WhatsApp notifications | SMTP or Twilio configuration |
| Scheduled reminders and creator digests | Vercel cron configuration and `CRON_SECRET` |

## Deployment

Use the dedicated Vercel project `ai-bootcamp-lms` for preview and production. Set the app and authentication URLs for the environment and configure Turso for durable writes. Vercel uses Turso. Local SQLite databases stay out of Git and deployment bundles.

```bash
./deploy.sh --preview
./deploy.sh
```

The wrapper syncs the local schema and the configured Turso schema, builds the application, and deploys it. Configure the intended database first because the wrapper patches that database for both preview and production. See the [deployment guide](docs/DEPLOYMENT.md) and [Vercel configuration](vercel.json).

## Verify the learner flow

1. Sign in, open `/lms`, and enroll in **Python for AI**.
2. Play a video, enable captions, leave the player, and resume from My Learning.
3. Check notes, resources, discussion, quizzes, and the mobile curriculum.
4. Complete the course and verify the issued certificate.
5. Repeat the interface checks in light and dark mode.
