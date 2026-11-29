# Flocksy / VYBE — End-to-End QA, Security & DevOps Audit

- **Audit date:** 2026-11-17
- **Scope:** backend API, MongoDB data layer, Socket.IO, Gemini/chat services, frontend SPA, all three roles (ADULT / CHILD / ADMIN), deployment readiness.
- **Environment:** Windows, Node v22.17.1, MongoDB Atlas (live DB), backend `http://localhost:8000`, frontend `http://localhost:5173` (Vite dev).
- **Method:** applications were actually run; real accounts were created via the seed path; APIs were called with each role's token; UI flows were driven in a real Chromium tab; Socket.IO was exercised live; production build, ESLint, npm audit, Lighthouse, responsive viewport checks, and direct DB probes were run.
- **Constraints honoured:** report-only (no application code changed); no secret values printed; all test users and test data deleted afterwards (see §8).
- **Test accounts used (now deleted):** `qa_adult_1`, `qa_kid_1`, `qa_kid_2`, `qa_admin_ui`. Legacy accounts (`Mutti1`, `jojo1`, `jojo2`, `flocksyadmin`) were not modified.

---

## 1. Summary

| Result | Count |
|---|---|
| Total checklist items | **143** |
| PASS | **69** |
| FAIL | **60** |
| PARTIAL | **12** |
| NOT TESTABLE | **2** |
| **Release verdict** | **FAIL — not production-ready** |

**Issues by severity**

| Severity | Count |
|---|---|
| CRITICAL | **4** |
| HIGH | **17** |
| MEDIUM | **12** |
| LOW | **6** |

**Headline:** the Kids Mode bubble (stories, quizzes, games, rewards) works well, but the platform is **not safe to ship**:

1. a child token can use the adult social APIs (post, comment, like, upload, follow, adult DM);
2. Socket.IO has no authentication and trusts a `userId` query parameter, so anyone can impersonate any user and receive their private messages;
3. the password-reset flow is brute-forceable (4-digit OTP, no attempt cap, no rate limit) and accepts a 1-character new password;
4. deployment is not runnable as-is (no backend `start` script, `CLIENT_URL` missing, no security headers, critical dependency CVEs, parental-approval e-mails link to the frontend SPA).

---

## 2. Role-isolation matrix (live API calls)

Legend: ✅ allowed and correct · ⛔ correctly blocked · ❌ should be blocked but is allowed · ⚠️ allowed but should not be reachable by that role

| Endpoint group | No token | ADULT | CHILD | ADMIN |
|---|---|---|---|---|
| `/api/auth/*` (public) | ✅ | ✅ | ✅ | ✅ |
| `/api/adult/*` (adult AI chat) | ⛔ | ✅ | ⛔ 403 | ⛔ 403 |
| `/api/admin/*` (management) | ⛔ | ⛔ 403 | ⛔ 403 | ✅ |
| `/api/kids/*` (kids mode) | ⛔ | ⛔ 403 | ✅ | ⛔ 403 |
| `/api/kids/chat` (FlockChat) | ⛔ | ⛔ 403 | ✅ | ⛔ 403 |
| `/api/user/*` (feed/profile/search/follow) | ⛔ | ✅ | ❌ **allowed** | ⚠️ allowed |
| `/api/post/*` (upload/feed/like/comment) | ⛔ | ✅ | ❌ **allowed** | ⚠️ allowed |
| `/api/loop/*` (loops) | ⛔ | ✅ | ❌ **allowed** | ⚠️ allowed |
| `/api/story/*` (stories) | ⛔ | ✅ | ❌ **allowed** | ⚠️ allowed |
| `/api/message/*` (adult DMs) | ⛔ | ✅ | ❌ **allowed** | ⚠️ allowed |
| `/api/otp/*` (parental approval) | ⛔ | ⛔ | ✅ (request/status) | n/a |
| Client route `/kids/*` | redirect → `/signin` | ❌ **renders kids UI** | ✅ | redirect |
| Client route `/admin/*` | redirect → `/signin` | redirect → `/` | redirect → `/kids` | ✅ |

Evidence: the same CHILD bearer token returned `200` for `GET /api/post/getAll`, `POST /api/post/upload`, `POST /api/post/comment/:id`, `GET /api/user/search`, `GET /api/story/getAll`, `GET /api/loop/getAll`, and `POST /api/message/send/:adultId`. The adult SPA route `/kids` rendered the complete kids dashboard for an ADULT session (`/api/kids/profile` still returned 403, i.e. only the UI guard is missing).

Cause: `backend/routes/{post,user,story,loop,message}.routes.js` attach only `isAuth`, never `requireRole("ADULT")`, and `frontend/src/App.jsx:107-128` gates kids routes only on `userData` (not on `userData.role`).

---

## 3. Prioritized issues

### CRITICAL

#### C-01 — Child accounts can use the adult social graph (post, comment, like, upload, follow, adult DM)
- **Where:** `backend/routes/post.routes.js:10-14`, `backend/routes/user.routes.js:9-18`, `backend/routes/story.routes.js:11-14`, `backend/routes/loop.routes.js:11-15`, `backend/routes/message.routes.js:12-14` — only `isAuth`, no `requireRole("ADULT")`.
- **Reproduce:** sign in as a CHILD, then call `GET /api/post/getAll`, `POST /api/post/upload`, `POST /api/post/comment/:id`, `GET /api/user/search?keyWord=a`, `POST /api/message/send/:adultUserId` with the child token. All return 200/201; the child's post appears in the adult feed and the DM is delivered.
- **Impact:** breaks the core role isolation the product promises; a child can publish public content, see the adult feed, search adults, and DM any adult account. Also allows a child to comment/like adult content.
- **Fix:** put `requireRole("ADULT")` on every adult-only router (or route). If parent-child messaging is intended, create a dedicated, narrowly-scoped endpoint that verifies a parent relationship instead of opening the whole adult DM API. Add negative integration tests per role (`rules.md:11` already requires role guards on every route).
- **Status: FIXED** (2026-11-17, Stage 1). `requireRole` is now applied to every adult-only route in `post`, `loop`, `story`, `message` and `user` routers (`["ADULT","ADULT_TEMPORARY"]`); `/api/user/current` stays shared for app boot. `requireRole` rejects exact non-matching roles with 403 and is used after the hardened `isAuth`.
- **Verification:** 63-check live script `qa-stage1.mjs` (real HTTP + Socket.IO against the running server, labelled accounts, cleaned up) — child token got **403** on `/api/user/suggested`, `/api/user/followingList`, `/api/post/getAll`, `/api/story/getAll`, `/api/loop/getAll`, `/api/message/prevChats`, `POST /api/post/comment/:id`, `GET /api/user/follow/:id`, `POST /api/message/send/:id`; adult got 200; admin got 403 on all adult social APIs; adult got 403 on `/api/kids/*`. Full matrix: 63/63 PASS.

#### C-02 — Socket.IO has no authentication; any user can impersonate any other user and read their DMs
- **Where:** `backend/socket.js:22-28` — identity is taken from `socket.handshake.query.userId`, no JWT verification, no rooms, no role check. `frontend/src/App.jsx:67-71` connects with `query:{ userId:userData._id }`.
- **Reproduce:** open a socket connection with `io("http://localhost:8000", { query:{ userId:"<victimId>" } })`; then send a DM to the victim over the normal HTTP API. The attacker socket receives the victim's `newMessage` event. `getOnlineUsers` is broadcast globally with all connected user IDs.
- **Impact:** private message disclosure/eavesdropping, identity spoofing, online-status leak, and a foundation for further impersonation.
- **Fix:** authenticate the handshake (`io.use` verifying the JWT from cookie/`auth` payload), bind `socket.userId` server-side, join `user:<id>` rooms, emit only to the intended room, and never broadcast raw online-user lists.
- **Status: FIXED** (2026-11-17, Stage 1). `backend/socket.js` now verifies the JWT in `io.use` (handshake `auth.token`, Bearer header or cookie), loads the user, rejects deactivated/token-revoked accounts, and derives `socket.userId`/`socket.userRole` server-side. Sockets join `user:<id>` and `role:<ROLE>` rooms; DMs/notifications use `emitToUser`, feed events use `emitToRole("ADULT")`. Presence is computed per socket and limited to followed users + existing conversation partners, ADULT only; children and admins never receive presence events. The SPA connects with `auth:(cb)=>cb({token})` and re-reads the token on every reconnect.
- **Verification:** live script — forged `query:{userId}` handshake rejected (`Unauthorized`); adult JWT sockets connected; presence lists contained only the followed partner (1 each, no global list); child socket connected but received **0** presence events; an HTTP DM produced exactly 1 `newMessage` on the authenticated recipient socket and 0 on the child socket.

#### C-03 — Password-reset account takeover
- **Where:** `backend/controllers/auth.controllers.js:101-122` (`sendOtp`), `125-142` (`verifyOtp`), `144-162` (`resetPassword`); `backend/routes/auth.routes.js:9-11` (no rate limiter).
- **Reproduce:** call `POST /api/auth/sendOtp` repeatedly (no limit; OTP is a 4-digit code, `1000 + random*9000`, stored in plaintext on the user document, valid for 5 minutes), then brute-force `POST /api/auth/verifyOtp` — there is no attempt counter or lockout. After verification, `POST /api/auth/resetPassword` accepts `"password":"1"`; sign-in with the 1-character password then succeeds.
- **Impact:** full account takeover of any adult/admin account whose e-mail is known; also locks the real owner out.
- **Fix:** rate-limit `sendOtp`/`verifyOtp` per IP and per account, hash the OTP, use ≥6 digits, add an attempt counter + lockout, enforce the same password policy as signup (≥8 with complexity), invalidate existing sessions on reset, and return generic responses.
- **Status: FIXED** (2026-11-17, Stage 1). New `PasswordReset` collection stores only a bcrypt hash of a **6-digit `crypto.randomInt`** code with a 10-minute TTL index, 5 attempts, `verifiedAt`/`consumedAt`. Verification returns a short-lived signed `resetToken`; `resetPassword` requires that token for the same user and is single-use. Password policy is shared (`utils/validation.js`: ≥8 chars + letter + number, project bcrypt cost 10). Reset increments `tokenVersion`, revoking all existing tokens. Per-IP and per-email fixed-window limits guard `sendOtp`, `verifyOtp`, `resetPassword`, login and signup. Responses are generic; sign-in compares against a dummy hash when the user is missing.
- **Verification:** live script — code stored as bcrypt hash (`$2b$…`), expiry ≈10 min; wrong code decremented attempts and the 6th attempt returned **429**; correct code returned `resetToken`; weak password and token-less reset returned **400**; strong reset returned 200; reusing the reset token returned **400**; old JWT returned **401** after reset; new password sign-in + new token worked (200); 7th `sendOtp` for one e-mail returned **429** in ~1.2 s.

#### C-04 — The application cannot be deployed as-is
- **Where / why:**
  - `backend/package.json:9-15` has no `start` script — hosted platforms cannot boot it (only `dev` + seed scripts).
  - `backend/.env` does not define `CLIENT_URL` even though `.env.example:2` does; the code then silently falls back to `http://localhost:5173` for CORS (`backend/index.js:25-28`), Socket.IO (`backend/socket.js:8-14`), cookie flags (`backend/config/cookie.js:5-13`) and parental e-mail links (`backend/controllers/otp.controllers.js:17-19`).
  - The approval/deny e-mail links are built as `${CLIENT_URL}/api/otp/approve?token=…` (`otp.controllers.js:53-54`). With a frontend origin this hits the SPA catch-all and returns HTML; the approval never executes (verified live: the link loads the Vite SPA, not the backend handler).
  - No security headers at all (no `helmet`, CSP, HSTS, `x-powered-by` removal); no global rate limiting; no 404/error middleware (`backend/index.js`).
  - No Dockerfile, Render blueprint, or process manager config; backend `.gitignore` contains only `.env` (so `node_modules/` and `nodemon.log` are not ignored).
  - Dependency audit: backend **16 vulnerabilities (2 critical, 12 high, 2 moderate)** — critical `mongoose` (direct) and `proxy-addr`; frontend **24 (2 critical, 16 high, 4 moderate, 2 low)** — critical `form-data` and `tar`.
- **Impact:** a deploy either fails to start or runs insecurely with broken parental consent and dev-only origins.
- **Fix:** add `"start": "node index.js"`, a strict env validator (fail fast when `CLIENT_URL`/`SERVER_URL`/secrets are missing), a separate `SERVER_PUBLIC_URL` for e-mail links, `helmet` + rate limiting + sanitisation + error/404 handlers, deployment manifests, full `.gitignore`, and upgrade/patch dependencies (`npm audit fix --force` reviewed, or pin patched versions).
- **Status: PARTIAL** (2026-11-17, Stage 1). Fixed: backend `start` script (`node index.js`); `helmet` with CSP (Cloudinary img/media, client origins in connectSrc, `frameAncestors 'none'`); CORS allowlist derived from `CLIENT_URL` (403 on unknown origin); `trust proxy`; global `/api` rate limit (1200/15min); JSON 404 + central error handler (Multer/413/CORS/500-safe); `config/env.js` validates env and **exits in production** when `MONGODB_URL`, `JWT_SECRET`, `CLIENT_URL`, `SERVER_PUBLIC_URL`, or `APPROVAL_TOKEN_SECRET` are missing; parental approve/deny links now target the backend via `SERVER_PUBLIC_URL`/`getServerPublicUrl()`; `backend/.gitignore` ignores `.env*` (except example), `node_modules/`, logs and `public/`; `.env.example` expanded (NODE_ENV, SERVER_PUBLIC_URL, JWT_EXPIRES_IN, TRUST_PROXY); `npm audit fix` applied in backend and frontend, then `nodemailer` explicitly bumped to `^10.6.0` (no `--force`) — **`npm audit` reports 0 vulnerabilities in both packages**.
- **Still open:** no deployment manifests (Render/Railway/Netlify/Vercel config beyond existing `frontend/vercel.json` SPA rewrite) and build/start commands not fully documented for hosts (Stage 3); `GET /api/health` is registered but the process only starts listening after a successful DB connection (`connectDb().catch -> process.exit(1)`), so it cannot report liveness while DB is down (Stage 3); live `backend/.env` still lacks `CLIENT_URL`/`SERVER_PUBLIC_URL`/`NODE_ENV` (dev fallbacks apply) — **manual env setup required**.
- **Verification:** `/api/health` 200 with `Content-Security-Policy` + `X-Content-Type-Options: nosniff` and no `X-Powered-By`; unknown `/api/*` returned JSON 404; CORS allowed `http://localhost:5173` and rejected `https://evil.example.com` with 403; parental Approve/Deny links executed on the backend and updated OTP records to APPROVED/DENIED in the live script. Frontend production build: `vite build` ✓ (587 kB main chunk, pre-existing size warning). Backend and frontend `npm audit`: 0 vulnerabilities.

---

### HIGH

#### H-01 — Signup response leaks the bcrypt password hash
- **Where:** `backend/controllers/auth.controllers.js:36` — `res.status(201).json({...user.toObject(), token})`.
- **Reproduce:** `POST /api/auth/signup` returns `password: "$2b$10$…"` in the JSON (verified). Also exposes `isVerified`, `isActive`, `isOtpVerified`.
- **Fix:** return a hand-picked safe projection (same one as sign-in), never spread the document.

#### H-02 — Account enumeration
- **Where:** `auth.controllers.js:48` (`"User not found !"`), `auth.controllers.js:106` (`"User not found"` on `sendOtp`), duplicate-e-mail messages.
- **Fix:** generic responses (`"If the account exists, an e-mail was sent"`), constant-time behaviour, rate limits.

#### H-03 — Following list and chat list are always 500 (broken `populate` argument order)
- **Where:** `backend/controllers/user.controllers.js:151` and `backend/controllers/message.controllers.js:74`:
  `.populate("following",{match:{role:"ADULT"}},"name userName profileImage")`.
  In Mongoose the signature is `populate(path, select, model, match)`; the third string is treated as a **model name**, producing `MissingSchemaError: Schema hasn't been registered for model "name userName profileImage"`.
- **Reproduce:** `GET /api/user/followingList` and `GET /api/message/prevChats` with any valid token → 500 (verified for adult, child, and admin tokens).
- **Impact:** every logged-in page load shows a 500; the following list and the Messages screen are permanently broken.
- **Fix:** swap the arguments: `.populate("following","name userName profileImage",{match:{role:"ADULT"}})` (or use the object form `{ path, select, match }`) in both controllers.

#### H-04 — `GET /api/otp/status/:id` always 500
- **Where:** `backend/controllers/otp.controllers.js:227-231` — the query selects only `approvalStatus` and `expiresAt`, then line 231 calls `otpRecord.userId.toString()`, which is `undefined`.
- **Reproduce:** request a parental OTP and then call `GET /api/otp/status/:id` (the `/otp-verify` screen polls this every 3 s) → 500 `Cannot read properties of undefined (reading 'toString')`.
- **Impact:** "Switch to Adult Mode" polling can never succeed; the UI is a dead end even if the parent approves.
- **Fix:** select `userId` too (or use `otpRecord.userId.equals(req.userId)`), and add a test for the status endpoint.

#### H-05 — "Switch to Adult Mode" / parental approval is not functional
- **Where:** `otp.controllers.js:17-19,53-54` (links point at the frontend origin); approval/deny handlers never set the user's role to a temporary-adult state; grep finds **no `ADULT_TEMPORARY` (or equivalent) anywhere** in backend or frontend; `otp.controllers.js:218-244` status is broken; `frontend/src/pages/OtpEntryScreen.jsx` polls a dead endpoint.
- **Reproduce:** as a child click "Switch to Adult Mode →", request the OTP, open the e-mail link → SPA HTML (no approval); approving via the API leaves `role:"CHILD"`; the pending screen keeps polling 500s.
- **Impact:** the flagship parental-consent feature cannot complete end to end.
- **Fix:** build links from a backend public URL; add explicit expiring temporary-mode state (role/flag + expiry) and an endpoint the frontend can enter with; fix the status endpoint; add an end-to-end test.

#### H-06 — Invalid/tampered JWT returns 500 with raw error text
- **Where:** `backend/middlewares/isAuth.js:13-30` — `jwt.verify` errors are caught by the generic `catch` and returned as `500 {message:"is auth error JsonWebTokenError: invalid token"}` (or `invalid signature`), leaking internals.
- **Reproduce:** call any protected endpoint with `Authorization: Bearer abc` or a token signed with a wrong secret.
- **Fix:** catch `JsonWebTokenError`/`TokenExpiredError` and return `401` with a generic message; keep 500 for genuine server faults.

#### H-07 — 10-year JWT with no revocation or refresh
- **Where:** `backend/config/token.js:5` (`expiresIn:"10y"`), `backend/config/cookie.js:10` (cookie `maxAge` 10 years), no token blacklist/version/refresh.
- **Impact:** a leaked token (or the token returned in the sign-in/sign-up JSON and stored in `localStorage`) is valid for a decade; deactivation/deletion is the only mitigation, and there is no logout invalidation.
- **Fix:** short-lived access token (10–15 min) + refresh rotation or server-side session, token versioning, and clear-on-reset.

#### H-08 — Admin analytics `activeToday` is always 0
- **Where:** `backend/controllers/adminManagement.controllers.js:341` counts `User.countDocuments({lastLoginAt:{$gte:startOfDay}})`, but no schema field or sign-in update ever writes `lastLoginAt` (DB probe: 0 users have the field).
- **Reproduce:** sign in today, open `/admin/analytics`; "Active today" stays 0 while total users > 0.
- **Fix:** add `lastLoginAt` to the user model and set it on successful sign-in (and child sign-in); or compute from a real session/activity collection.

#### H-09 — Kids star economy can be farmed; leaderboards under-count
- **Where:** `backend/controllers/kids.controllers.js:188-213` (`saveDrawing` pushes a new drawing and `profile.stars += 2` on every upload with no daily cap, unlike quizzes/games); `backend/controllers/leaderboard.controllers.js:61-70` (weekly leaderboard sums only `QuizResult.starsEarned`), `150-175` (`weeklyStars`/`weeklyRank` also only `QuizResult`), so story and drawing stars are excluded; `28-49` all-time and weekly payloads include Mongo `_id`.
- **Reproduce:** upload the same drawing repeatedly → stars increase by 2 each time (verified; "unlimited farming"). Read a story/draw, then open the weekly leaderboard → stars do not appear.
- **Impact:** rewards/leaderboards are trivially gameable and inconsistent between screens; weekly rankings are wrong.
- **Fix:** cap drawing awards (e.g. 1 per day), record star events in a ledger (source: story/quiz/game/drawing) and derive both all-time and weekly views from it; project out `_id`.

#### H-10 — No upload validation (type, size, filename) and poor failure handling
- **Where:** `backend/middlewares/multer.js:1-11` — disk storage, `filename = file.originalname`, no `fileFilter`, no `limits`; `backend/controllers/post.controllers.js`/`story.controllers.js` trust the result.
- **Reproduce:** upload `text/plain` and a double-extension file → accepted; a ~11 MB file passes multer and then fails in Cloudinary → `500` with `media` stored as `undefined`; the original filename is used directly on disk (path/overwrite risk).
- **Impact:** arbitrary file types served from the API origin, disk growth/DoS, orphaned media, broken posts.
- **Fix:** enforce MIME + extension allowlist, per-purpose size limits, random server-side filenames, clean up temp files on Cloudinary failure, and return a 4xx instead of a raw 500.

#### H-11 — Missing server-side input validation
- **Where:** `backend/controllers/auth.controllers.js:19` dereferences `password.length` without checking; `resetPassword` (`144-162`) hashes any string including `""`/`"1"`; signup only checks minimum length.
- **Reproduce:** `POST /api/auth/signup` without `password` → `500 TypeError: Cannot read properties of undefined (reading 'length')` (verified); reset to `"1"` → 200 and sign-in works (verified).
- **Fix:** schema validation (`zod`/`joi`/`express-validator`) on every auth body, consistent password policy, and 400 responses.

#### H-12 — E-mail uniqueness is case-sensitive
- **Where:** `auth.controllers.js:10` (`findOne({email})`) and `:25` (stores raw e-mail); child signup lowercases (`:176`), adult signup does not.
- **Reproduce:** sign up `victim@example.com`, then sign up `VICTIM@example.com` → second returns 201 (verified).
- **Impact:** duplicate accounts, impersonation/confusion, broken password reset (lookup by exact case).
- **Fix:** normalise to lowercase (trim) on write and query, and add a case-insensitive unique index.

#### H-13 — Story records expire 24 h after **server start**, not after creation
- **Where:** `backend/models/story.model.js:26-30` — `createdAt: { type:Date, default:Date.now(), expires:86400 }`; `Date.now()` is evaluated once when the model module loads. `story.controllers.js:21-23` does not pass `createdAt`, and Mongoose's timestamp middleware does not overwrite a value already applied from a default.
- **Impact:** every story created by a long-running process carries the same stale timestamp, so all stories are removed together ~24 h after boot (and can vanish almost immediately if the process started >24 h earlier). TTL semantics are wrong.
- **Fix:** use `default: () => Date.now()` (or rely on `timestamps:true` and drop the custom field), then confirm the TTL index is on a per-document value.

#### H-14 — Client-side route guards are missing / wrong
- **Where:** `frontend/src/App.jsx:107-128` — `/upload`, `/messages`, `/loops`, and all `/kids/*` routes are guarded only by `if(userData)`, not by role; `/admin/*` checks ADMIN correctly.
- **Reproduce:** sign in as ADULT, navigate (SPA) to `/kids` → full kids dashboard "Hi, QA Adult!"; sign in as CHILD, SPA-navigate to `/upload` and `/messages` → adult screens render.
- **Impact:** broken information architecture and confusing cross-role exposure (the API still blocks some calls, producing 403/400 noise).
- **Fix:** wrap routes in role-aware guards (`role === "CHILD"` for kids routes, `role === "ADULT"` for adult routes), redirecting to the role's home.

#### H-15 — Admin badge management is disconnected from the badges kids actually receive
- **Where:** `backend/services/rewards.service.js:4-14` hard-codes 9 `BADGE_THRESHOLDS`; `admin.controllers.js:14,655-667` serves that constant for the admin badge screen; the seed creates 6 `BadgeDefinition`s (`scripts/seedAdmin.js:9-16`); `adminManagement` has full `BadgeDefinition` CRUD that nothing consumes; `kids.controllers.js:11,234` returns the hard-coded thresholds.
- **Reproduce:** create/edit/delete a badge in the admin UI, then open the kid rewards/badges screen — nothing changes; admin shows 9 badges while the DB has 6 definitions.
- **Impact:** admin functionality is cosmetic; badge rules cannot be configured.
- **Fix:** make `BadgeDefinition` the single source of truth (seed it, query it in `updateBadges` and kid thresholds, and remove the constant).

#### H-16 — Admin user deletion leaves orphaned records
- **Where:** `backend/controllers/adminManagement.controllers.js:89-113` — deletes posts/loops/likes/comments/kids profile/rewards/quiz/chat/OTP, but not `Story` (or Cloudinary assets), conversations, messages, notifications, followers/following references, or the moderation-log target.
- **Reproduce:** delete a user who has a story/messages/notifications, then probe the DB → orphaned `stories`, `conversations`, `messages`, `notifications`, follower/following references remain (the DB probe found 0 orphans only because the test users had no such data at deletion time; the code path is incomplete).
- **Fix:** cascade every user-owned collection (including Story and moderation target handling), pull references, and destroy Cloudinary assets; or soft-delete + anonymise.

#### H-17 — AI chat has no timeout and unsafe defaults; configured model was unavailable
- **Where:** `backend/services/flockchat.service.js:63-97` — `fetch` with no `AbortController`/timeout; `MODEL_ID="gemini-3.6-flash"` (line 2); `safetySettings` set to `BLOCK_NONE` for all four harm categories (lines 85-90).
- **Reproduce:** send an adult explicit prompt → request hung for **>240 s** with no response; the Gemini key is valid but `gemini-3.6-flash` returned `503` ("high demand"), and the vendor error named `gemini-3.8-flash`; kid-safe prompts took ~103 s.
- **Impact:** requests can hang indefinitely, exhausting connections/workers; disabling all vendor safety filters is the opposite of the product's child-safety goal.
- **Fix:** add an abort timeout (10–20 s) + model fallback/retry, keep vendor safety settings at defaults (or `BLOCK_MEDIUM_AND_ABOVE`), and surface a friendly error. The keyword filter also blocks harmless words containing "kill" (e.g. "skill") — use word boundaries.

---

### MEDIUM

| ID | Issue | Where / evidence | Fix |
|---|---|---|---|
| M-01 | No global 404 or error handler; unexpected errors return raw messages | `backend/index.js:24-65` | Add final 404 + error middleware, hide internals |
| M-02 | Duplicate Mongoose index warning on every boot (`userId`) | `backend/models/kidsProfile.model.js:4-9` + `:36` | Remove the explicit `index({userId:1})` (the field is already `unique`) |
| M-03 | Redux stores a live Socket instance → repeated "non-serializable value" errors on every page | `frontend/src/App.jsx:72`, `redux/socketSlice` | Keep the socket in a ref/context or exclude it from serializability checks |
| M-04 | 67 ESLint errors / 25 warnings in 31 files | `npx eslint .` (frontend) — 41 `no-unused-vars`, 25 `react-hooks/exhaustive-deps`, 25 `react-hooks/rules-of-hooks` (hooks called inside plain functions like `getAllLoops`, `getAllNotifications`, `getAllPost`) | Rename hooks to `use*`, fix deps, remove dead vars; add lint to CI |
| M-05 | Accessibility/SEO below target | Lighthouse `/signin`: accessibility **0.78**, SEO **0.67**; failures: color contrast, unlabeled form fields, no `<main>` landmark, missing meta description, invalid robots.txt | Labels, contrast, landmarks, meta description, robots |
| M-06 | Large bundles/assets | `npm run build`: main JS 560.37 kB (gzip 157.70 kB), logo PNGs 1.15 MB + 1.38 MB | Compress/responsive images, code-split routes |
| M-07 | Logged-out `/signin` fires 7 failing `/api/*` requests | browser network log on `/signin` (400s from `followingList`, notifications, etc.) | Skip authenticated fetches when no token |
| M-08 | Parental OTP request blocks ~6 s while awaiting SMTP | `otp.controllers.js:60-61` (`await sendOtpEmail`) — measured ~6 s | Queue/e-mail asynchronously, return 202 |
| M-09 | Approval/deny are state-changing **GET** links | `otp.controllers.js:80-120` | Require POST + token, or an interstitial confirm page (e-mail scanners can prefetch GET links) |
| M-10 | Moderation log only written for admin delete; other moderation actions log nothing; log keeps deleted content references | `adminManagement.controllers.js:199-206`; DB probe: 1 log still targets a deleted post | Log every moderation action; store content snapshot, not a live ref |
| M-11 | Admin delete post/loop/story does not pull the ID from `User.posts`/`loops`/`story` | `adminManagement.controllers.js:185-195` | Cascade the reference updates |
| M-12 | Comment text stored unsanitised (`<script>` persisted raw) | `backend/controllers/post.controllers.js` (comment handler), model stores string; React escapes on render today | Sanitise/strip HTML server-side; validate length; defence in depth |

### LOW

| ID | Issue | Where |
|---|---|---|
| L-01 | Backend `.gitignore` ignores only `.env` | `backend/.gitignore` — add `node_modules/`, `*.log`, `public/` uploads |
| L-02 | No test framework or tests in either package | `backend/package.json`, `frontend/package.json` (no `test` script) |
| L-03 | Login inputs have placeholder-only labels (no `<label>`) | `frontend/src/pages/SignIn.jsx` |
| L-04 | No `<meta name="description">`, no CSP, no `main` landmark | `frontend/index.html` |
| L-05 | Favicon link points at `./public/favicon.png` (Vite already serves `public/` at root) | `frontend/index.html:5` — works in dev, fragile in some hosting setups |
| L-06 | `robots.txt` invalid/absent | Lighthouse SEO audit on dev server |

---

## 4. Feature & flow checklist

> Verdicts are live-test results. "PASS" means the behaviour was exercised successfully against the running app.

### A. Environment, build & deployment

| ID | Item | Verdict | Evidence |
|---|---|---|---|
| A-01 | Backend boots and `/api/health` responds | PASS | `200 {"status":"ok"}` |
| A-02 | Frontend dev server serves the SPA | PASS | `http://localhost:5173` 200 |
| A-03 | Production build compiles | PASS | `vite build` ✓ 263 modules (size warnings only) |
| A-04 | Backend has a production start command | FAIL | no `start` in `backend/package.json:9-15` |
| A-05 | Env parity with `.env.example` | FAIL | `CLIENT_URL` missing from `backend/.env` |
| A-06 | CORS/socket/cookie/OTP base URLs configurable for prod | FAIL | silent localhost fallbacks (`index.js:25-28`, `socket.js:8-14`, `cookie.js:5-13`, `otp.controllers.js:17-19`) |
| A-07 | Security headers / CSP | FAIL | no `helmet`, no CSP anywhere |
| A-08 | Deployment manifests (Docker/Render) | FAIL | none present |
| A-09 | Dependency audit clean | FAIL | backend 16 vulns (2 critical), frontend 24 (2 critical) |
| A-10 | Seed scripts are idempotent | PASS | each seed run twice: 144 quiz, 10 stories, 20 animals, 20 T/F, 39 words, 28 odd, 26 patterns, 8 memory; no dupes |
| A-11 | SPA deep-link rewrite on Vercel | PASS | `frontend/vercel.json` catch-all → `index.html` |

### B. Authentication & session

| ID | Item | Verdict | Evidence |
|---|---|---|---|
| B-01 | Adult signup | PASS | 201 + token |
| B-02 | Child signup + KidsProfile | PASS | 201, role CHILD, profile created |
| B-03 | Signup response excludes secrets | FAIL | bcrypt `password` hash returned (`auth.controllers.js:36`) |
| B-04 | Case-insensitive e-mail uniqueness | FAIL | `VICTIM@` duplicate accepted (201) |
| B-05 | Exact e-mail uniqueness | PASS | duplicate rejected 400 |
| B-06 | Missing password handled gracefully | FAIL | 500 `TypeError … reading 'length'` |
| B-07 | Adult sign-in | PASS | 200, token + user |
| B-08 | Child sign-in | PASS | 200 → `/kids` |
| B-09 | Admin sign-in | PASS | 200 → `/admin` |
| B-10 | Wrong password rejected | PASS | 400 "Incorrect Password !" |
| B-11 | Sign-out clears session | PARTIAL | cookie cleared client/server, but the 10-year JWT stays valid |
| B-12 | Invalid/tampered JWT handling | FAIL | 500 + raw `JsonWebTokenError` (`isAuth.js:28-30`) |
| B-13 | Unauthenticated protected access | PARTIAL | blocked, but with **400** ("token is not found") instead of 401 |
| B-14 | Sane token lifetime | FAIL | 10 years (`config/token.js:5`) |
| B-15 | Token revocation/refresh | FAIL | none implemented |
| B-16 | Password-reset happy path | PASS | send → verify → reset → sign-in works |
| B-17 | Reset requires OTP verification | PASS | unverified reset → 400 |
| B-18 | Password policy on reset | FAIL | 1-character password accepted and usable |
| B-19 | Reset OTP brute-force resistance | FAIL | 4-digit, no attempt cap, no rate limit |
| B-20 | OTP storage | FAIL | plaintext in `user.resetOtp` |
| B-21 | Sign-in account enumeration | FAIL | "User not found !" vs "Incorrect Password !" |
| B-22 | `sendOtp` account enumeration | FAIL | "User not found" |

### C. Roles & client routing

| ID | Item | Verdict | Evidence |
|---|---|---|---|
| C-01 | No token blocked from admin | PASS | → `/signin` |
| C-02 | Child blocked from `/api/adult/*` | PASS | 403 |
| C-03 | Child blocked from `/api/admin/*` | PASS | 403 |
| C-04 | Adult blocked from `/api/kids/*` | PASS | 403 |
| C-05 | Admin blocked from kids chat | PASS | 403 |
| C-06 | Child blocked from adult social APIs | FAIL | 200 on post/user/story/loop/message |
| C-07 | Deactivated account blocked | PASS | next request 403; reactivation restores 200 |
| C-08 | Client role guards | FAIL | ADULT sees `/kids`; CHILD sees `/upload`, `/messages` |
| C-09 | Hard-reload keeps deep links | FAIL | `/admin/users` reload → `/admin`; `/kids` reload as adult → `/` (no auth-bootstrap gate) |
| C-10 | Child blocked from `/admin` | PASS | redirects to `/kids` |

### D. Adult social features

| ID | Item | Verdict | Evidence |
|---|---|---|---|
| D-01 | Post upload (image) | PASS | 201, appears in feed |
| D-02 | Feed loads | PASS | 200 with posts |
| D-03 | Like toggles | PASS | like/unlike both work |
| D-04 | Like notification | PASS | notification created + socket emit |
| D-05 | Comment | PASS | 200, stored and rendered |
| D-06 | Comment output safety | PARTIAL | `<script>` stored raw; React escapes on display, no server sanitisation |
| D-07 | Follow | PASS | 200, counts update |
| D-08 | Following list | FAIL | 500 `MissingSchemaError` (`user.controllers.js:151`) |
| D-09 | User search | PASS | 200 |
| D-10 | Suggested users | PASS | 200 |
| D-11 | Profile view | PASS | 200 |
| D-12 | Story upload | PASS | 200 + Cloudinary asset |
| D-13 | Story appears in story feed | PARTIAL | uploads succeed, but `getAll` returns followed-only and a fresh adult sees 0; no usable follow graph because `followingList` is broken |
| D-14 | Story 24 h expiry | FAIL | stale `default:Date.now()` → expiry tied to process start (`story.model.js:28`) |
| D-15 | Owner can delete own post | FAIL | no delete route |
| D-16 | Upload type/size validation | FAIL | `text/plain`, double extension, 11 MB accepted |
| D-17 | Cloudinary failure handling | FAIL | 500, media stored `undefined`, temp file orphaned |
| D-18 | Feed pagination | FAIL | `Post.find({})` unbounded (`post.controllers.js:32`) |
| D-19 | Saved posts | NOT TESTABLE | not exercised this session |

### E. Messaging & realtime

| ID | Item | Verdict | Evidence |
|---|---|---|---|
| E-01 | Child → adult DM | PASS | 200, message + conversation created |
| E-02 | Adult → child DM blocked | PASS | 400 "you can only message adult users" |
| E-03 | Child → child DM blocked | PASS | 400 |
| E-04 | Previous-chats list | FAIL | 500 `MissingSchemaError` (`message.controllers.js:74`) |
| E-05 | Conversation message history | PASS | 200 |
| E-06 | Socket authentication | FAIL | none (`socket.js:22`) |
| E-07 | Socket identity cannot be spoofed | FAIL | `?userId=<victim>` accepted |
| E-08 | DMs are private | FAIL | impersonating socket received another user's `newMessage` |
| E-09 | Online-user privacy | FAIL | full user-ID list broadcast globally |
| E-10 | Connection churn stability | PASS | 20 connect/disconnect cycles, no crash/leak observed |

### F. Kids Mode

| ID | Item | Verdict | Evidence |
|---|---|---|---|
| F-01 | Kids home after child sign-in | PASS | greeting, 6 tiles, "Switch to Adult Mode" |
| F-02 | Story library | PASS | 10 stories, EN/UR + fallback |
| F-03 | Mark story read + stars | PASS | +stars, duplicate read deduped |
| F-04 | Quiz categories | PASS | all 6 categories × 10 questions |
| F-05 | Quiz grading is server-side | PASS | fake client score ignored |
| F-06 | Quiz replay blocked | PASS | 409 |
| F-07 | All 7 mini-games | PASS | start/submit works for every game |
| F-08 | Game grading + replay | PASS | fake score ignored; replay 409 |
| F-09 | Daily star cap | PASS | capped=true after cap, 0 further stars |
| F-10 | Drawing upload | PASS | 200, stored |
| F-11 | Drawing rewards cannot be farmed | FAIL | +2 stars per upload, unlimited (`kids.controllers.js:203-205`) |
| F-12 | Badges unlock | PASS | thresholds award badges |
| F-13 | Leaderboard/stats endpoints | PASS | all 200, ranking math consistent |
| F-14 | Weekly leaderboard includes all star sources | FAIL | only `QuizResult` counted |
| F-15 | Leaderboard payload minimal | FAIL | Mongo `_id` included (weekly: child user id) |
| F-16 | OTP switch-to-adult request | PARTIAL | code sent, countdown + 6 inputs render |
| F-17 | OTP status polling | FAIL | 500 on every poll (`otp.controllers.js:227`) |
| F-18 | E-mail approval link | FAIL | points at frontend SPA; approval never executes |
| F-19 | Temporary ADULT mode after approval | FAIL | role remains CHILD; feature absent |
| F-20 | FlockChat safe answer | PASS | age-appropriate reply (~103 s) |
| F-21 | FlockChat refuses adult topic | PARTIAL | keyword refusal works for some inputs, but explicit request hung >240 s; "skill" blocked as "kill" |
| F-22 | Chat rate limit (30/10 min) | PARTIAL | limiter wired to `/kids/chat` and `/adult/chat` (`rateLimiter.js:14-42`); throttling was not stress-tested |
| F-23 | Flagged-chat admin queue | PARTIAL | page/endpoint load; no end-to-end flag flow exercised |
| F-24 | Kids mode isolated from adult UI | FAIL | child can open `/upload` and `/messages` |

### G. AI services

| ID | Item | Verdict | Evidence |
|---|---|---|---|
| G-01 | Gemini key valid | PASS | API accepts the key |
| G-02 | Configured model available | FAIL | `gemini-3.6-flash` → 503 high demand; vendor suggested `gemini-3.8-flash` |
| G-03 | Adult chat response | PASS | ~110 s response |
| G-04 | Kid-safe chat response | PASS | ~103 s, appropriate |
| G-05 | Request timeout | FAIL | adult explicit prompt hung >240 s (`flockchat.service.js:74`) |
| G-06 | Keyword moderation accuracy | FAIL | substring "kill" blocks "skill" |
| G-07 | Vendor safety filters | FAIL | all `BLOCK_NONE` (`flockchat.service.js:85-90`) |
| G-08 | Upstream failure handled gracefully | PARTIAL | controller catch returns a friendly 503, but only after a long hang |
| G-09 | AI caption suggestion | NOT TESTABLE | not implemented |

### H. Admin

| ID | Item | Verdict | Evidence |
|---|---|---|---|
| H-01 | Admin dashboard | PASS | loads with stats |
| H-02 | All seven admin pages load | PASS | no 4xx on dashboard/users/adult-content/analytics/content/flagged-chat/otp-audit |
| H-03 | Admin list/dashboard endpoints | PASS | all 200 |
| H-04 | Analytics "active today" | FAIL | always 0 (`adminManagement.controllers.js:341`) |
| H-05 | Story CRUD propagates to kids | PASS | create/edit/delete reflected immediately |
| H-06 | Quiz/game content admin screens | PARTIAL | tabs load; full CRUD not exercised |
| H-07 | Badge CRUD wired to rewards | FAIL | edits ignored; 9 hard-coded vs 6 definitions |
| H-08 | User deactivate/reactivate | PASS | 403 then 200 |
| H-09 | Admin delete content | PARTIAL | removes from feed + writes one log; leaves `User.posts` orphan |
| H-10 | Moderation logging coverage | FAIL | only content deletion is logged |
| H-11 | OTP audit log | PASS | page displays data (derived from `OTPRecord`, no separate audit collection) |
| H-12 | Moderation overturn/restore | FAIL | not implemented |
| H-13 | Admin dashboard/analytics performance | FAIL | p50 3.49 s / 3.46 s |

### I. Frontend UX / UI quality

| ID | Item | Verdict | Evidence |
|---|---|---|---|
| I-01 | Logged-out redirect to `/signin` | PASS | |
| I-02 | No wasted authenticated calls when logged out | FAIL | 7 failing `/api/*` requests on `/signin` |
| I-03 | Adult post-login route | PASS | `→ /` |
| I-04 | Child post-login route | PASS | `→ /kids` |
| I-05 | Admin post-login route | PASS | `→ /admin` |
| I-06 | Cross-role SPA navigation blocked | FAIL | adult `/kids` renders kids UI |
| I-07 | Responsive layout | PASS | 375/768 px: 0 horizontal overflow on `/`, `/kids`, `/admin`, `/admin/users` |
| I-08 | Lighthouse accessibility | FAIL | 0.78 |
| I-09 | Lighthouse SEO | FAIL | 0.67 |
| I-10 | Accessibility basics | FAIL | no `<main>`, unlabeled inputs, low contrast |
| I-11 | Metadata/CSP | FAIL | no meta description, no CSP (`frontend/index.html`) |
| I-12 | Bundle budget | FAIL | 560 kB main JS, 1.15/1.38 MB logos |
| I-13 | Lint clean | FAIL | 67 errors / 25 warnings |
| I-14 | No non-serializable Redux warnings | FAIL | socket instance stored in Redux |
| I-15 | PRD feature surface complete | FAIL | see §7 |

### J. Data integrity & DB health

| ID | Item | Verdict | Evidence |
|---|---|---|---|
| J-01 | QA data fully cleaned up | PASS | 0 `qa_*` users; 0 orphan posts/stories/messages/conversations/notifications/OTP/quiz/reward/kids/chat/loop/moderation-target |
| J-02 | Story TTL index exists | PASS | `expireAfterSeconds: 86400` on `createdAt` |
| J-03 | OTP TTL index exists | PASS | TTL index present; 0 expired pending records |
| J-04 | Duplicate e-mails in DB | PASS | 0 exact and 0 case-insensitive duplicates (new ones blocked only at exact match) |
| J-05 | Likes/comments/follow refs consistent | PASS | 0 stale refs after cleanup |
| J-06 | Moderation log targets valid content | FAIL | 1 log references a deleted post |
| J-07 | User deletion cascade complete | FAIL | missing story/conversation/message/notification/Cloudinary cleanup |
| J-08 | Index definitions clean | FAIL | duplicate `userId` index warning on every boot |
| J-09 | Schema validation/unique indexes | PARTIAL | unique e-mail index absent; case duplicates possible |
| J-10 | Database reachable and consistent | PASS | collections enumerated, counts coherent |

---

## 5. Performance snapshot

5 runs each on a warm local server; p50 shown (ms). Full round trip including JSON parse.

| Endpoint | p50 | Worst | Payload |
|---|---|---|---|
| `GET /api/post/getAll` | 738 | 3268 | 1.8 kB |
| `GET /api/loop/getAll` | 612 | 846 | 2 B |
| `GET /api/story/getAll` | 811 | 834 | 2 B |
| `GET /api/user/suggested` | 448 | 544 | 0.5 kB |
| `GET /api/user/getAllNotifications` | 762 | 1372 | 0.9 kB |
| `GET /api/user/current` | 939 | 1406 | 1.8 kB |
| `GET /api/user/getProfile/:name` | 719 | 893 | 0.8 kB |
| `GET /api/user/search` | 611 | 722 | 0.4 kB |
| `GET /api/kids/stories` | 703 | 1036 | 5.1 kB |
| `GET /api/kids/profile` | 931 | 1013 | 1.9 kB |
| `GET /api/kids/leaderboard/stars` | 712 | 817 | 0.4 kB |
| `GET /api/kids/leaderboard/weekly` | 824 | 908 | 0.2 kB |
| `GET /api/kids/leaderboard/quiz/:cat` | 899 | 934 | 0.2 kB |
| `GET /api/kids/quiz/:category` | 919 | 1144 | 1.9 kB |
| `GET /api/kids/games/:type/start` | 1020 | 1539 | 0.4 kB |
| `GET /api/admin/mgmt/users` | 937 | — | — |
| `GET /api/admin/mgmt/adult-content` | 1245 | — | — |
| `GET /api/admin/mgmt/analytics` | 3457 | — | — |
| `GET /api/admin/dashboard` | 3486 | 3888 | 0.3 kB |

Notes: everything is far above a healthy p50 for a local server (<100 ms); admin endpoints are the worst (sequential `Promise.all` still takes 3.5 s, likely many `countDocuments` scans and unindexed lookups). The feed is unbounded, so it will degrade linearly.

---

## 6. Deployment verdict

**FAIL — do not deploy.**

Blockers, in order:

1. No backend `start` script → hosting cannot launch the service (`backend/package.json`).
2. `CLIENT_URL` missing → CORS, Socket.IO, cookie flags and parental-approval links fall back to `http://localhost:5173` in production.
3. Parental-approval e-mail links are built against the frontend origin, so they open the SPA and never approve.
4. No security headers (`helmet`/CSP/HSTS), no global rate limiting, no sanitisation middleware.
5. Critical dependency vulnerabilities on both sides (`mongoose`, `proxy-addr`, `form-data`, `tar`) plus 28 high-severity advisories.
6. No deployment manifests/observability; backend `.gitignore` ignores only `.env`.
7. Broken core flows that users will hit on day one: `followingList` 500, `prevChats` 500, OTP status 500, analytics wrong, deep links lost on reload.

Minimum before a staging deploy: C-01–C-04, H-01/H-03/H-04/H-05/H-06/H-07/H-13, then re-run this checklist.

---

## 7. Not testable / not implemented

These could not be validated because the feature does not exist or needs infrastructure/credentials:

- **Not implemented (PRD/architecture gap):** KidsConnection graph, PresetMessage, KidInteraction, `POST /api/ai`, `POST /api/mode/kids/enter`, `ADULT_TEMPORARY` mode, `OTPAuditLog` collection (UI derives from `OTPRecord`), admin moderation overturn/restore, preset-message admin tab, Python FlockMind service, AI caption suggestion, adult post moderation gate, owner post deletion.
- **Not testable in this environment:** real production deploy on Render/Vercel; real parent inbox delivery/rendering (SMTP send itself works); real-device mobile testing (only 375/768 viewport emulation); screen-reader verification; saved-posts flow; full quiz/game admin CRUD; video upload pipeline (only image/text paths exercised); flag-a-chat flow from child message through admin review.

---

## 8. Test-data cleanup

All QA artifacts were removed before this report was written:

- Deleted 4 QA users (`qa_adult_1`, `qa_kid_1`, `qa_kid_2`, `qa_admin_ui`) and their data: 3 posts, 1 story, 2 messages, 1 conversation, 1 notification, 36 quiz results, 1 reward profile, 2 kids profiles, 7 chat messages, 1 OTP record, 9 adult-chat messages.
- Destroyed 6 Cloudinary assets (6 ok / 0 failed).
- Post-cleanup DB probe: **0 orphaned documents** across posts, stories, messages, conversations, notifications, OTP, quiz results, rewards, kids profiles, chat, adult chat, loops, moderation targets; **0 stale likes/comments/follow references**; **0 `qa_*` users**; **0 duplicate e-mails**; **0 expired pending OTPs**.
- All temporary scripts and tokens (`backend/scripts/qa_*.mjs`, `frontend/qa_socket.mjs`, `frontend/public/qa_responsive.html`, `%TEMP%\qa_*.json|txt`) were deleted.
- No application source file was modified during the audit.

Remaining pre-existing data (not created by this audit): 4 users (1 ADMIN, 2 CHILD, 1 ADULT), 1 post, 4 quiz results, 8 adult-chat messages, 2 kids profiles, 2 reward profiles, 1 moderation log (targets a deleted post), 6 badge definitions, and the seeded quiz/story/game content.
