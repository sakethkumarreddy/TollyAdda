# Streamify

Movie and series discovery and subscription platform.

**Stack:** React + Vite + Tailwind CSS (client) · Node.js + Express (API) · MongoDB + Mongoose · JWT auth

## Features

- Register / log in (JWT), rate-limited auth routes
- Multiple profiles per account, with **kids profiles** (age-rating limits enforced on the server for every catalog query)
- Browse, search (title / cast / genre), filter by type, genre, language, year, age rating, minimum rating, sort, pagination (filters live in the URL)
- Title details: description, genres, cast, release date, rating, trailer, seasons and episodes
- Watchlist (per profile), viewing history (per profile, with remove / clear)
- Ratings and reviews (one per user per title, average rating kept up to date)
- Personalized recommendations (genre affinity from history, watchlist and high ratings; falls back to popular titles)
- Subscription plans, coupons, payments (demo mode out of the box, Razorpay-ready), premium title gating
- **Separate logins:** viewers sign in at `/login`; administrators have their own page at `/admin/login` (own endpoint `POST /api/auth/admin/login`, stricter rate limit, 8h session). Each portal rejects the other's accounts, and public sign-up can only create viewer accounts
- **Admin New Releases page** (`/admin/releases`): publish a newly released movie or series in one form (live poster preview, genres, cast, premium flag, publish now or save as draft). Published titles show instantly under "New on Streamify" with a NEW badge for 14 days; drafts can be published or live titles unpublished with one click
- Animations: page transitions, staggered poster rows, hero Ken Burns, animated login backdrops, count-up dashboard stats, growing chart bars, modal/toast/dropdown motion (respects `prefers-reduced-motion`)
- Admin dashboard: stats and revenue chart, users (block / delete), movies and series (CRUD, publish), subscriptions, plans, payments, coupons, reviews (hide / delete)

## Setup

You need Node 20+ and MongoDB (local, or a free MongoDB Atlas cluster).

### 1. API

```bash
cd server
cp .env.example .env        # then edit MONGO_URI and JWT_SECRET
npm install
npm run seed                # admin, demo user, plans, coupons, sample titles
# Optional: add a TMDB API v3 key as TMDB_API_KEY in server/.env, then run:
npm run import:indian       # imports Indian-production movies across supported languages
npm run dev                 # http://localhost:5000
```

Check it: <http://localhost:5000/api/health>

### 2. Client

```bash
cd client
npm install
npm run dev                 # http://localhost:5173  (proxies /api to :5000)
```

### Seeded accounts

| Role | Login page | Email | Password |
|---|---|---|---|
| Admin | `/admin/login` | admin@streamify.test | Admin@123 |
| User | `/login` | demo@streamify.test | Demo@123 |

Coupons: `WELCOME20` (20% off), `FLAT50` (₹50 off).
Change the admin password (or the `ADMIN_*` values in `.env` before seeding) before deploying anywhere public.

## Payments

`PAYMENT_MODE=mock` (default) completes checkout without a card so you can demo the full flow.
For real payments set `PAYMENT_MODE=razorpay` and fill `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET`.
The server creates the order, computes the amount (coupons included), and verifies the Razorpay signature before activating a subscription. The client never sends a price.

## Project structure

```
server/src
  config/db.js              MongoDB connection
  models/                   User, Profile, Content, Library (watchlist+history), Review, Billing (plans, coupons, payments, subscriptions)
  middleware/               auth (protect, restrictTo, loadProfile), error handling + validation
  controllers/              auth, content, profile, library, review, recommend, billing, admin
  routes/index.js           all routes, grouped by area
  utils/                    helpers (pagination, kids rating filter), crud factory, subscription check
  seed.js                   sample data
client/src
  Session.jsx               auth, profiles, subscription, toast state
  api.js                    axios instance (adds token and active profile headers)
  components/               ui.jsx (cards, rows, modal, stars...), Layouts.jsx (site, admin, guards)
  pages/                    Home, Browse, Detail, Library (watchlist + history), Plans, Account, Profiles, auth pages
  pages/admin/              Dashboard, generic ResourcePage, per-resource pages
```

## API overview

| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/register`, `POST /api/auth/login` (viewers), `POST /api/auth/admin/login` (admins), `GET /api/auth/me` |
| Catalog | `GET /api/content`, `GET /api/content/home`, `GET /api/content/:id` |
| Reviews | `GET/POST /api/content/:id/reviews`, `GET /api/content/:id/reviews/mine`, `DELETE /api/reviews/:id` |
| Profiles | `GET/POST /api/profiles`, `PUT/DELETE /api/profiles/:id` |
| Library | `GET/POST/DELETE /api/watchlist[/:contentId]`, `GET/POST/DELETE /api/history[/:id]`, `GET /api/recommendations` |
| Billing | `GET /api/plans`, `POST /api/coupons/validate`, `POST /api/payments/create-order`, `POST /api/payments/verify`, `GET /api/subscription`, `POST /api/subscription/cancel` |
| Admin | `GET/POST /api/admin/releases`, `PATCH /api/admin/content/:id/publish`, `/api/admin/{stats,users,content,subscriptions,plans,payments,coupons,reviews}` (admin role only) |

Requests that act on a profile send the `x-profile-id` header (the client does this automatically).

## Notes and next steps

- Sample titles are fictional, with placeholder images from picsum.photos. Add real posters, trailer URLs and video URLs from the admin panel. With no video URL, "Play" records history and shows a placeholder.
- Search uses case-insensitive matching on title, cast and genres. For a very large catalog, switch to a MongoDB text index or Atlas Search.
- Ideas to add next: email verification and password reset, image upload (Cloudinary), automated tests (Jest + Supertest), Docker compose.

## Deploying

MongoDB Atlas for the database; Render / Railway for `server` (set the env vars from `.env.example`, `CLIENT_URL` = your frontend URL); Vercel / Netlify for `client` with `VITE_API_URL=https://<your-api>/api`.


## Indian movie catalogue import

The optional `npm run import:indian` command imports Indian-production movies indexed by The Movie Database (TMDB) across Hindi, Telugu, Tamil, Malayalam, Kannada, Bengali, Marathi, Punjabi, Gujarati, Odia, Assamese, Urdu, Kashmiri, Sindhi, Nepali, Bhojpuri, Maithili and Sanskrit. It uses TMDB's discover API, imports public metadata/poster paths, and upserts by TMDB ID so it can be run again without creating duplicate imported titles. It requires a TMDB API v3 key in `server/.env` (`TMDB_API_KEY=...`) and an internet connection. It does not download or provide movie video files. Catalog coverage depends on TMDB's records and is not a guarantee of literally every Indian film ever made.

This project uses TMDB data but is not endorsed or certified by TMDB. Display the TMDB attribution required by its API terms when publishing the app. Imported records are marked as PG-13 by default because country-specific age certificates are not fetched by this importer; review age ratings before making the catalogue public.

## Admin portal notes

- Viewer and admin sessions share one token in the browser, so signing in as admin replaces a viewer session in the same browser (use a private window to test both at once).
- Set `JWT_ADMIN_EXPIRES_IN` in `server/.env` to change the admin session length (default `8h`).
