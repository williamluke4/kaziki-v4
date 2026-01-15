# Kaziki Social - Build Context

## Project Overview

**Kaziki Social** (social.kaziki.app) is a social media post generator that takes photos/videos and outputs platform-ready posts for Instagram, Facebook, and TikTok.

**Flow:**
1. User sends photo/video via WhatsApp or web upload
2. AI analyzes image + brand context + trends
3. Second AI reviews output for quality
4. User approves/edits via WhatsApp or web
5. Posts published to connected social accounts

## Tech Stack

- **Frontend:** Next.js 14 with App Router (same pattern as kaziki-v2)
- **Backend:** Next.js API routes + n8n for workflows
- **Database:** PostgreSQL (Supabase or direct) with Prisma ORM
- **Auth:** NextAuth with credentials provider
- **AI:** Claude API (Anthropic)
- **Publishing:** Post for Me API (postforme.dev)
- **WhatsApp:** Twilio
- **Storage:** Cloudflare R2
- **Hosting:** Vercel (web app) + RackNerd VPS (n8n)

## Key URLs

- **Production:** https://social.kaziki.app
- **n8n:** https://n8n.kaziki.app
- **Media:** https://media.kaziki.app

---

## BUILD STATUS

### Current Phase: Web App Complete - Ready for Database & n8n Setup

### Completed Tasks

#### Phase 1: Project Setup
- [x] Created project directory
- [x] Created CLAUDE.md for context tracking
- [x] Initialize Next.js project with TypeScript and Tailwind
- [x] Install dependencies (@supabase/supabase-js, @anthropic-ai/sdk, next-auth, @aws-sdk/client-s3)
- [x] Set up shadcn/ui (15 components installed)
- [x] Create basic file structure
- [x] Set up environment variables template (.env.example)

#### Phase 2: Database
- [x] Create Prisma schema with all tables
  - users, accounts, sessions (NextAuth)
  - brand_profiles
  - connected_accounts
  - posts
  - transactions
  - feature_votes
  - admin_settings

#### Phase 3: Authentication
- [x] Set up NextAuth configuration (src/lib/auth.ts)
- [x] Create login page
- [x] Create signup page
- [x] Implement auth API routes
- [x] Add session management

#### Phase 4: Onboarding Flow
- [x] Step 1: Business basics page
- [x] Step 2: Connect socials page
- [x] Step 3: Brand setup page (with skip option)
- [x] Step 4: Connect WhatsApp page
- [x] Onboarding state management
- [x] Brand profile API routes

#### Phase 5: Dashboard
- [x] Main dashboard page with upload dropzone
- [x] Stats cards
- [x] Recent activity list
- [x] Queue page
- [x] Navigation/header components

#### Phase 6: Post Management
- [x] Post preview/edit page
- [x] Platform toggle components (Instagram, Facebook, TikTok)
- [x] Caption editor
- [x] Hashtag editor (add/remove)
- [x] Schedule options (UI ready)
- [x] Post API routes (CRUD)
- [x] Approve/publish endpoints

#### Phase 7: Settings
- [x] Brand settings page (tabbed: Identity, Voice, Assets, Patterns, Constraints)
- [x] Connected accounts page
- [x] Billing/credits page
- [x] Settings API routes

#### Phase 8: Landing Page
- [x] Hero section
- [x] How it works section
- [x] Features section
- [x] Pricing section
- [x] CTA section
- [x] Footer

#### Phase 11: Integrations (Library Files)
- [x] Claude API integration (lib/claude.ts)
- [x] Post for Me integration (lib/postforme.ts)
- [x] Twilio/WhatsApp integration (lib/twilio.ts)
- [x] R2 Storage integration (lib/storage.ts)
- [x] System prompts (lib/prompts.ts)
- [x] Pricing calculations (lib/pricing.ts)

#### Phase 12: Admin Panel
- [x] Admin layout with auth check
- [x] Admin dashboard with stats
- [x] System prompts editor
- [x] Stats API route

### Pending Tasks (Require External Setup)

#### Phase 9: n8n Setup (RackNerd VPS)
- [ ] Order RackNerd VPS (2GB RAM, 2 vCPU)
- [ ] Install Docker and n8n
- [ ] Configure Caddy for SSL
- [ ] Set up DNS for n8n.kaziki.app

#### Phase 10: n8n Workflows
- [ ] Process Media Upload workflow
- [ ] WhatsApp Handler workflow
- [ ] Publish Post workflow
- [ ] Scheduled Posts workflow

#### Phase 13: Testing & Launch
- [ ] Set up PostgreSQL database (Supabase or direct)
- [ ] Run prisma migrate
- [ ] Configure environment variables
- [ ] End-to-end testing
- [ ] WhatsApp bot testing (requires Twilio setup)
- [ ] Publishing flow testing (requires Post for Me setup)
- [ ] Deploy to Vercel
- [ ] DNS configuration

---

## Created Files

### Pages (src/app)
```
/page.tsx                    # Landing page
/login/page.tsx              # Login
/signup/page.tsx             # Signup
/onboarding/
  page.tsx                   # Step 1: Business basics
  socials/page.tsx           # Step 2: Connect accounts
  brand/page.tsx             # Step 3: Brand setup
  whatsapp/page.tsx          # Step 4: Connect WhatsApp
/dashboard/
  layout.tsx                 # Dashboard layout with nav
  page.tsx                   # Main dashboard with upload
  queue/page.tsx             # Post queue
/settings/
  layout.tsx                 # Settings layout with sidebar
  brand/page.tsx             # Brand settings (tabbed)
  accounts/page.tsx          # Connected accounts
  billing/page.tsx           # Credits & billing
/post/
  [id]/page.tsx              # Preview & edit single post
/admin/
  layout.tsx                 # Admin layout
  page.tsx                   # Admin dashboard
  prompts/page.tsx           # System prompts editor
```

### API Routes (src/app/api)
```
/auth/[...nextauth]/route.ts # NextAuth handler
/auth/signup/route.ts        # User registration
/upload/route.ts             # Media upload
/posts/route.ts              # List posts
/posts/[id]/route.ts         # Get/update/delete post
/posts/[id]/approve/route.ts # Approve & publish
/brand/route.ts              # Brand profile CRUD
/accounts/route.ts           # List connected accounts
/accounts/connect/route.ts   # OAuth flow start
/billing/route.ts            # Billing info
/onboarding/complete/route.ts# Complete onboarding
/webhooks/twilio/route.ts    # WhatsApp incoming
/internal/posts/[id]/route.ts# n8n internal API
/internal/brand/[userId]/route.ts # n8n brand context
/admin/stats/route.ts        # Admin stats
/admin/prompts/route.ts      # System prompts
```

### Components (src/components)
```
/ui/                         # shadcn components (15 total)
/dashboard/nav.tsx           # Dashboard navigation
/settings/sidebar.tsx        # Settings sidebar
```

### Libraries (src/lib)
```
/db.ts                       # Prisma client
/auth.ts                     # NextAuth config + helpers
/claude.ts                   # Claude API wrapper
/postforme.ts                # Post for Me API wrapper
/twilio.ts                   # Twilio/WhatsApp wrapper
/storage.ts                  # R2 storage wrapper
/prompts.ts                  # System prompts with defaults
/pricing.ts                  # Cost calculations
/utils.ts                    # shadcn utils
```

---

## Environment Variables Needed

See `.env.example` for full list:
```
DATABASE_URL                 # PostgreSQL connection string
NEXTAUTH_SECRET              # Generate with openssl rand -base64 32
NEXTAUTH_URL                 # http://localhost:3000 or production URL
ANTHROPIC_API_KEY            # Claude API key
POSTFORME_API_KEY            # Post for Me API key (from postforme.dev)
TWILIO_ACCOUNT_SID           # Twilio account SID
TWILIO_AUTH_TOKEN            # Twilio auth token
TWILIO_WHATSAPP_NUMBER       # WhatsApp number (whatsapp:+1...)
R2_ENDPOINT                  # Cloudflare R2 endpoint
R2_ACCESS_KEY_ID             # R2 access key
R2_SECRET_ACCESS_KEY         # R2 secret key
R2_BUCKET_NAME               # R2 bucket name
R2_PUBLIC_URL                # Public URL for media
N8N_WEBHOOK_URL              # n8n webhook base URL
INTERNAL_API_KEY             # For n8n -> web app auth
```

---

## Next Steps for Deployment

1. **Database Setup:**
   - Create PostgreSQL database (Supabase recommended)
   - Copy DATABASE_URL to .env
   - Run `npx prisma migrate dev`
   - Run `npx prisma generate`

2. **API Keys:**
   - Get Anthropic API key
   - Set up Post for Me account (postforme.dev) - $10/mo for 1,000 posts
   - Set up Twilio account with WhatsApp
   - Set up Cloudflare R2 bucket

3. **n8n Server:**
   - Order RackNerd VPS
   - Follow setup instructions in build spec
   - Create 4 workflows

4. **Deploy:**
   - Push to GitHub
   - Connect to Vercel
   - Add environment variables
   - Deploy

---

## Notes

- User can skip social account connection - they can copy/paste posts manually
- User can skip brand setup - posts will be "broadly appealing"
- Videos limited to 60 seconds (longer videos → feature vote page)
- WhatsApp commands: YES, 1/2/3, SKIP, REDO, HASHTAGS
- Pricing: Starter (10 free), Growth ($15/50), Scale ($49/200), Extra $0.30/post
- Admin role required to access /admin routes
- INTERNAL_API_KEY protects /api/internal/* routes from n8n

---

## Last Updated

2026-01-15 - Migrated from Ayrshare to Post for Me for social media publishing. Post for Me offers $10/mo for 1,000 posts with unlimited connected accounts (vs Ayrshare's $149/mo).

## Build Verification

- `npm run build` - Passes ✓
- `npx tsc --noEmit` - Passes ✓
- Prisma client generated (v5.22.0)
