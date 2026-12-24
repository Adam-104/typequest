# TypeQuest

**Learn to type, properly.** TypeQuest is a full-stack typing tutor: an 8-level touch-typing course, free
practice drills, five typing games, XP and levels, achievements, a leaderboard and an admin area. It has a
"typewriter and paper" look with light, dark and system themes, and synthesized typewriter sound effects.

New visitors can try the games, Practice and the first lesson **without an account**; an account saves
progress.

| Part | Technology |
|---|---|
| Backend (`src/`) | Java 25, Spring Boot 4.1, Spring Security (JWT), Spring Data JPA / Hibernate, Flyway migrations, MySQL-compatible database (MySQL locally, TiDB Cloud in production), Brevo (HTTP API or SMTP) |
| Frontend (`frontend/`) | React 19, React Router 7, Vite 8, plain CSS (no UI library) |
| Tests | JUnit 5, Mockito, Spring Boot Test (over 110 backend tests), Vitest (frontend unit tests), frontend checks in CI (lint, tests, build, CSP check, dependency audit) |
| Ops | Docker, docker compose, GitHub Actions CI, Render + Vercel + TiDB Cloud (free hosting guide) |

---

## Live demo

**https://typequest-adam.vercel.app**

No account is needed to try the games, Practice and the first lessons. Create a free account to save your
progress, earn XP and join the leaderboard.

> The demo runs on free hosting. If nobody has used it for a while, the server is asleep and the first request
> can take up to a minute. The page tells you when that happens and lets you play **Spell Snake** while you
> wait; after that it is fast.

## Screenshots

| | |
|---|---|
| ![Welcome page](docs/screenshots/welcome.png)<br>**Welcome page.** Visitors can try TypeQuest before signing up. | ![Dashboard in the light theme](docs/screenshots/dashboard-light.png)<br>**Dashboard.** Speed, accuracy, XP, streak and the next lesson. |
| ![Dashboard in the dark theme](docs/screenshots/dashboard-dark.png)<br>**Dark theme.** The same paper at night; Settings also offers System default. | ![Learning path](docs/screenshots/learn.png)<br>**Learn.** Eight levels and 26 lessons. |
| ![A lesson with the on-screen keyboard](docs/screenshots/lesson.png)<br>**Lesson.** An on-screen keyboard colours each key by finger. | ![Practice drill](docs/screenshots/practice.png)<br>**Practice.** Drills for the keys you choose, or the ones you miss. |
| ![Typing Speed game](docs/screenshots/typing-speed.png)<br>**Typing Speed.** Mistakes are marked as you go. | ![Game result with XP](docs/screenshots/game-result.png)<br>**Results.** XP, level-ups and a new best. |
| ![Leaderboard](docs/screenshots/leaderboard.png)<br>**Leaderboard.** Top 100 players by XP. | ![Settings with theme and sound](docs/screenshots/settings.png)<br>**Settings.** Light, dark or system theme, sound and volume. |
| ![Admin overview](docs/screenshots/admin.png)<br>**Admin.** Stats, players, scores and content. | <img src="docs/screenshots/mobile-admin.png" alt="Admin on a phone" width="240"><br>**Responsive.** The layout adapts to phone screens. |
| <img src="docs/screenshots/mobile-home.png" alt="Dashboard on a phone" width="240"><br>**On a phone.** A bottom tab bar replaces the sidebar. | <img src="docs/screenshots/mobile-menu.png" alt="Menu on a phone" width="240"><br>**Menu.** Account, the other pages and Log out. |

---

## Contents

0. [Live demo and screenshots](#live-demo)
1. [Features](#1-features)
2. [How it fits together](#2-how-it-fits-together)
3. [Run it on your computer](#3-run-it-on-your-computer)
4. [Configuration reference](#4-configuration-reference)
5. [Backend, piece by piece](#5-backend-piece-by-piece)
6. [REST API reference](#6-rest-api-reference)
7. [Database](#7-database)
8. [Frontend, piece by piece](#8-frontend-piece-by-piece)
9. [Main flows, step by step](#9-main-flows-step-by-step)
10. [Security design](#10-security-design)
11. [Testing and CI](#11-testing-and-ci)
12. [Deploying](#12-deploying)
13. [Troubleshooting](#13-troubleshooting)
14. [Ideas for later](#14-ideas-for-later)
15. [Author](#15-author)
16. [License](#license)
17. [Changelog](#changelog)

---

## 1. Features

**For visitors (no account)**
- A welcome page with a one-line typing taste and a "Try these first" grid.
- All five laptop games (nine on a phone, see below), free Practice, and the first level of lessons. Results are not saved; a banner invites the
  visitor to register.

**For players**
- **Learn**: 8 levels and 26 lessons (keyboard basics, home row, upper row, bottom row, numbers and symbols,
  words and sentences, speed and accuracy, real-world typing). Each lesson has an exercise with 1–3 stars and
  an on-screen keyboard that shows the finger for each key.
- **Practice**: drills built from the keys you choose, or from the keys you personally miss most.
- **Games**: five different games on a laptop (Typing Speed, Typing Racer, Word Survival, Space Mission, Ninja Word Strike) plus four tap-friendly **phone games** shown only on screens up to 700 px wide (Key Match, Word Builder, Finger Trainer, Quick Fire). Every game card has a small animated preview and a one-line warning (for example "Type fast or the rival wins"); inside a game a rule banner turns red and pulses when you are in danger.
- **Progress**: XP, levels, rank titles, history with a speed/accuracy chart of your last 20 games, five achievements, a top-100 leaderboard.
- **Settings**: Light / Dark / System theme, sound and volume, change password, change email (confirmed by
  email), resend confirmation, delete account.
- **Polish**: each page sets its own browser tab title, unknown addresses show a friendly 404 page, shared links show a preview card (Open Graph/Twitter tags and `public/og-image.png`), and Register/Reset show a live password hint (length, bytes, strength meter).
- **What's new card**: `WhatsNew.jsx` shows the newest entry of `data/releases.js` once per player, and only for **major** updates (new games, new or removed features). To announce one, add an object with a new `id` at the top of that list (items are tagged `new`, `improved` or `removed`; several sections become tabs). Bug fixes get no entry. It never opens on top of a lesson, game, Practice or admin page.
- **Snow**: from 1 December to 1 January `Snowfall.jsx` drops gentle snowflakes over the app (`utils/season.js`, `styles/snow.css`). Clicks pass through, it is off for "reduced motion", and a small ❄ button turns it off for good.
- **Rotate prompt**: on a phone or small tablet held upright, a dismissible card (`RotatePrompt`) suggests landscape before typing in lessons, Practice and games. It is skipped on the tap-only phone games and never blocks ("Stay in portrait"), hides itself when the phone's own keyboard opens or a hardware key is pressed, and a **↻ Rotate** button (`RotateButton`) sits in the top bar of every lesson, Practice and game screen ("Rotate for me" uses fullscreen + orientation lock where the browser allows it, otherwise it re-opens the card; "↩ Exit landscape" brings you back), and landscape phones get a compact layout (`paper-play.css`). On phones the paper's red margin line moves to the edge (`--paper-margin`) so text never touches it.
- **Sign-in after the server sleeps**: if you chose "Keep me signed in", the app first waits until the API really answers (a public GET with CORS), then spends the single-use refresh token, and only one browser tab refreshes at a time. If the server is still starting after about 80 seconds, it keeps retrying quietly every 8 seconds for up to 10 minutes and signs you in as soon as the server answers (`context/AuthContext.jsx`, `utils/wakeServer.js`).
- **Spell Snake (waiting game)**: when the free server is asleep, the loading screen, the login form and the
  register form show a small snake game instead of a bare spinner. Steer with **W A S D** or the arrow keys
  (swipe on a phone) and eat the letters in order to spell the word; walls wrap around, and a wrong (red) letter
  or your own tail ends the run. Sound effects (a rising note for each letter, a jingle for each word, a fanfare for a new best) use the app's sound engine and obey the Sound setting, with a small on/off toggle above the board. The best score is kept in the browser. If you start playing, the app waits for
  you: it shows a "You are signed in" or "Server is ready" banner with a **Continue** button instead of
  jumping to the next page in the middle of a game.
- **Pick up where you left off**: the Learn page opens with a search box for lessons ("home row", "L3", "1-2"),
  a card for your unfinished or last lesson, and a **Recent activity** list of your latest lessons and games.
  Each row is a link: games open fresh at their start screen, and a lesson you stopped halfway asks whether to
  **Continue** from where you were or **Start fresh**.
- **Streak, weekly goal and weak keys**: the Learn page shows your day streak (a game or a lesson both count), a
  weekly goal of 5 active days, and the keys you miss most with a link to practise them.
- **Quick jump**: press **/** (or **Ctrl+K**) anywhere after signing in to jump to a lesson, game or page by name.
  It stays out of the way on lesson, game and practice screens, where keys are for typing.
- **Accessibility**: a "Skip to content" link, text colours checked for contrast in both themes, reduced-motion
  support, and a typing passage that scrolls by itself so the line you are typing stays in view.
- **On phones**: a labelled bottom tab bar (Home, Learn, Games, Practice, Menu) and a Menu sheet with the
  account and Log out.

**For admins**
- Dashboard numbers, user management (disable, ban from leaderboard, change role, unlock, reset XP),
  moderate game results, edit achievements, edit the passages used by the typing games, and edit the lesson text
  (titles, instructions, tips, practice words) with no deploy.

**For the person running it**
- Rate limiting, account lockout, refresh-token rotation, a daily XP cap, a Content-Security-Policy,
  Dependabot updates plus a dependency audit in CI, browser crash reports in the server log, health
  check endpoint, Docker files, nightly backup scripts, and a free deployment guide.

---

## 2. How it fits together

```mermaid
flowchart LR
    B[Browser<br/>React app] -- "HTTPS + JSON<br/>Authorization: Bearer JWT" --> A[Spring Boot API]
    A --> D[(MySQL)]
    A -- HTTPS API or SMTP --> M[Brevo mail]
    M -. "confirm / reset links" .-> B
```

- The **frontend** is a single-page app. It holds the short-lived access token in memory and a refresh token in
  `localStorage`. It talks to the backend only through `fetch`.
- The **backend** is stateless: no server sessions. Every request carries a signed JWT that the API verifies.
  All durable state is in MySQL.
- **Email** is used for confirming an address, changing an address, and resetting a password. Only a hash of
  each emailed token is stored.

Repository layout:

```
typequest/
├── src/main/java/com/typequest/   Spring Boot backend (see section 5)
├── src/main/resources/            application.properties, db/migration/ (Flyway SQL files)
├── src/test/java/com/typequest/   backend tests
├── frontend/                      React app (see section 8)
├── Dockerfile                     backend image (low-memory JVM settings)
├── docker-compose.yml             MySQL + API + frontend on one machine
├── render.yaml                    Render blueprint (free backend)
├── deploy/Caddyfile.example       HTTPS reverse proxy for a VPS
├── scripts/backup.sh, restore.sh  database dump and restore
├── .github/workflows/ci.yml       tests, frontend lint/build, CSP check and dependency audit on every push
├── .github/dependabot.yml         weekly dependency update pull requests (Maven, npm, Actions, Docker)
├── .env.example                   every environment variable, with notes
├── DEPLOY.md                      deploying on a server you rent
└── DEPLOY-FREE.md                 deploying on free tiers (Vercel + Render + a free MySQL-compatible database; the live site uses TiDB Cloud)
```

---

## 3. Run it on your computer

You need Java 25, Node 20+ and MySQL 8.

1. **Database**: create an empty database, for example `typequest_db`. You do not create tables: Flyway does
   that on the first start (and applies any later migration automatically).
2. **Backend**: set the environment variables from `.env.example` (at minimum `DB_USERNAME`, `DB_PASSWORD`,
   `TYPEQUEST_JWT_SECRET`, `MAIL_*`), then:
   ```bash
   ./mvnw spring-boot:run        # API on http://localhost:8080
   ```
   Generate the JWT secret with `openssl rand -base64 48`.
   Tables are created automatically by Flyway from `src/main/resources/db/migration` on the first start.
3. **Frontend**:
   ```bash
   cd frontend
   cp .env.example .env          # VITE_API_BASE_URL=http://localhost:8080
   npm install
   npm run dev                   # http://localhost:5173
   ```
   The `.env` file must be in `frontend/`, not in `frontend/src/`.
4. **Admin account (optional)**: set `TYPEQUEST_ADMIN_EMAIL` and `TYPEQUEST_ADMIN_PASSWORD` (12+ characters)
   before the first start; the app creates the user `admin`.

Run the tests with `./mvnw test` and build the frontend with `npm run build` (inside `frontend/`).
The tests connect to `jdbc:mysql://localhost:3306/typequest_db` with user `root` and password `root`; this is
written into the test classes (`@TestPropertySource`), so `DB_URL` does not change it. To check that the
migrations build a brand-new database, start the app (`./mvnw spring-boot:run`) with `DB_URL` pointing at an
empty database and look at `SHOW TABLES`.

---

## 4. Configuration reference

Everything is an environment variable; `application.properties` maps them to Spring settings.

| Variable | Default | Meaning |
|---|---|---|
| `DB_URL` | `jdbc:mysql://localhost:3306/typequest_db` | JDBC URL. Must start with `jdbc:mysql://`. For TiDB Cloud: `jdbc:mysql://<tidb-host>:4000/typequest?sslMode=VERIFY_IDENTITY`. |
| `DB_USERNAME`, `DB_PASSWORD` | – | Database login. TiDB Cloud usernames carry a prefix, for example `abc123.root`; use the full name. |
| `DB_POOL_SIZE` | `5` | Maximum database connections. |
| `JPA_DDL_AUTO` | `validate` | `validate` (default): Hibernate only checks that the tables match the code; Flyway builds and changes the tables. `update` lets Hibernate change tables itself (not recommended). |
| `FLYWAY_ENABLED` | `true` | Set `false` only to switch the migrations off. |
| `JPA_SHOW_SQL` | `false` | Log every SQL statement (debugging only). |
| `TYPEQUEST_JWT_SECRET` | – | Base64 text of at least 32 random bytes; signs access tokens (HS256). |
| `TYPEQUEST_ADMIN_EMAIL`, `TYPEQUEST_ADMIN_PASSWORD` | empty | Creates the `admin` user at startup. |
| `BREVO_API_KEY` | empty | Brevo API key (`xkeysib-…`). When set, email is sent over HTTPS. Needed on Render's free plan, which blocks SMTP. |
| `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD` | `localhost`, `587`, empty | SMTP server, used only when `BREVO_API_KEY` is empty (local development). |
| `MAIL_FROM` | – | Sender address; must be a verified sender in Brevo. |
| `TYPEQUEST_CORS_ALLOWED_ORIGINS` | `http://localhost:5173` | Comma-separated website addresses allowed to call the API. `*` patterns are allowed. |
| `PASSWORD_RESET_BASE_URL` | `…/reset-password` on localhost | Frontend page the reset email links to. |
| `EMAIL_VERIFICATION_BASE_URL` | `…/verify-email` on localhost | Frontend page the confirmation email links to. |
| `TYPEQUEST_TRUSTED_PROXY_HOPS` | `0` | Reverse proxies in front of the API (use `1` on Render). Needed for correct per-IP rate limits. |
| `PORT` | `8080` | Port to listen on (hosting platforms set it). |
| `JAVA_TOOL_OPTIONS` | low-memory flags in the Dockerfile | JVM options. |

Frontend (set at **build** time, `frontend/.env` or the Vercel dashboard):

| Variable | Meaning |
|---|---|
| `VITE_API_BASE_URL` | Address of the API, without a trailing slash. |
| `VITE_CONTACT_EMAIL` | Contact address shown on the privacy page. |

---

## 5. Backend, piece by piece

Package `com.typequest`. The structure is the usual Spring layering:
**controller** (HTTP) → **service** (rules) → **repository** (database) → **model** (tables).
DTO classes in `dto/` define the JSON in and out, with validation annotations.

### 5.1 Startup and configuration (`config/`)

| Class | What it does |
|---|---|
| `TypequestApplication` | Entry point. `@EnableScheduling` turns on the cleanup job in `RateLimitService`. |
| `SecurityConfig` | The security rules. Stateless sessions, CSRF off (tokens are not cookies). Public endpoints: register, login, forgot/reset password, refresh, verify-email, client-errors, `/actuator/health`. Everything else needs a valid JWT. Roles are read from the token's `roles` claim. Defines CORS (allowed origins from the environment, headers `Authorization`, `Content-Type`, `Accept`) and the BCrypt password encoder. |
| `JwtConfig` | Decodes `TYPEQUEST_JWT_SECRET`, refuses a key shorter than 32 bytes, and builds the JWT encoder/decoder (HS256). |
| `RateLimitInterceptor` + `WebMvcConfig` | Runs before controllers and limits calls per IP address and path (see section 10). Returns HTTP 429 with a JSON message. |
| `ClientIpResolver` | Finds the caller's real IP. With `TYPEQUEST_TRUSTED_PROXY_HOPS=n` it reads the n-th entry from the **right** of `X-Forwarded-For` (the part the proxy wrote), ignores forged values, and accepts only characters an IP can contain. |
| `AdminAccountInitializer` | At startup, if admin email and password are configured, creates the `admin` user (email already verified). It refuses to continue if the email or the username `admin` belongs to someone else. |
| `AchievementDataInitializer` | At startup, inserts the five achievement definitions if they are missing. |

### 5.2 Models = database tables (`model/`)

| Class | Table | Purpose |
|---|---|---|
| `User` | `users` | Account: username (unique ignoring case), email (unique), BCrypt `password`, `totalXp`, `level`, `role`, `disabled`, `leaderboardBanned`, `emailVerified`, `failedLoginAttempts`, `lockedUntil`, `createdAt`. |
| `Role` | – | `ROLE_USER`, `ROLE_ADMIN`. |
| `GameResult` | `game_results` | One finished game: wpm, accuracy, correct/incorrect characters, duration, score, `gameType`, `difficulty`, `playedAt`, the user. |
| `GameType` | – | `TYPING_SPEED_CHALLENGE`, `TYPING_RACE`, `WORD_SURVIVAL`, `SPACE_MISSION`, `NINJA_WORD_STRIKE` `KEY_MATCH`, `WORD_BUILDER`, `FINGER_TRAINER`, `QUICK_FIRE` (the phone games), plus an old `WORD_RAIN`. Stored as text so new games need no migration. |
| `LessonProgress` | `lesson_progress` | One row per user and lesson: `completed`, best WPM, best accuracy, timestamps. |
| `Achievement` / `UserAchievement` | `achievements`, `user_achievements` | Definitions (`code`, name, description, icon, `xpReward`) and who unlocked what, when. |
| `RefreshToken` | `refresh_tokens` | SHA-256 hash of a refresh token, expiry, `revoked`. The raw token is never stored. |
| `PasswordResetToken` | `password_reset_tokens` | Hash of a reset token, expiry, `used`. |
| `EmailToken` | `email_tokens` | Hash of a confirm/change token, `purpose` (`VERIFY` or `CHANGE`), `newEmail`, expiry, `used`. |
| `Passage` | `passages` | Texts for Typing Speed and Typing Racer: `category` (`SPEED`/`RACE`), `text`, `active`. Managed by admins. |
| `AuditLog` | `admin_audit_log` | One line per admin change (who, what, target, short details, time). Written by `AuditService`, read by `GET /admin/audit-log`; created by `V4__admin_audit_log.sql`. |
| `LessonLevel` / `Lesson` | `lesson_levels`, `lessons` | The course: 8 levels and 26 lessons (title, duration, description, exercise heading, instruction, tip, sample text, practice words one per line). Created and seeded by `V2__lessons.sql`; admins edit the text, never the ids. |

### 5.3 Repositories (`repository/`)

Spring Data interfaces; Spring writes the SQL from the method names. The ones with extra behaviour:
`UserRepository.findByEmailForUpdate` locks the user row (`SELECT ... FOR UPDATE`) so two simultaneous logins
cannot both miss the failed-attempt counter; `RefreshTokenRepository.findByTokenHashForUpdate`,
`PasswordResetTokenRepository.findByTokenHashForUpdate` and `EmailTokenRepository.findByTokenHashForUpdate` lock a
token row while it is used, so a token cannot be spent twice. These are **native** queries rather than JPA
`@Lock(PESSIMISTIC_WRITE)`: Hibernate would generate `for update of <alias>`, which MySQL accepts but TiDB
misreads as a table name (see Troubleshooting). The native form locks the same rows on both databases; `UserRepository.findTop100…BannedFalse…` powers the leaderboard.

### 5.4 Services (`service/`)

| Class | Responsibility |
|---|---|
| `AuthService` | **Register**: trims and lowercases the email, checks the password policy, checks email and username (case-insensitive) are free, stores the BCrypt hash, sends the confirmation email (a mail failure never fails sign-up). Database constraints are the last line of defence against two simultaneous sign-ups. **Login**: locks the user row; rejects while locked; on a wrong password counts a failure and locks the account for 15 minutes after 5 in a row; rejects disabled accounts; on success resets the counter and returns a 15-minute access token and a refresh token. All failures return the same message so attackers cannot learn which emails exist. |
| `JwtService` | Builds the access token: issuer `typequest`, subject = user id, claims `email` and `roles`, valid 15 minutes, signed HS256. |
| `RefreshTokenService` | Creates a random 32-byte refresh token (valid 7 days) and stores only its hash. **Rotation**: using a refresh token revokes it and issues a new one. Also: validate, revoke one, revoke all of a user's tokens, revoke all except the current device (used after a password change). |
| `PasswordPolicy` | One rule everywhere: 12–72 characters, with the limit counted in UTF-8 **bytes** because BCrypt ignores everything past 72 bytes. |
| `PasswordResetService` | Forgot password: always answers the same way whether or not the account exists; retires older unused tokens; emails a single-use link. Reset: checks the token, sets the new password, signs the user out everywhere and clears any lockout. |
| `EmailVerificationService` | Sends the confirmation link (valid 24 h). Handles "change email": the link goes to the **new** address and the account keeps the old one until the link is used. `confirm` marks the email verified (and applies the new address for a change) and spends the token. |
| `EmailService` | Sends the four emails (confirm, change, reset, test) through the Brevo HTTPS API, or through SMTP when no API key is set. Each email goes out as HTML plus a plain-text version. |
| `EmailTemplates` | Builds those emails: a branded layout with the TypeQuest logo (drawn in markup, so it shows even when images are blocked), a button for the action, the expiry time, a security note, and a copy-the-link fallback. No Spring dependencies, so it is easy to test. |
| `AccountService` | Signed-in self-service: change password (checks the current one, signs out other devices, invalidates reset links), delete account (password required; removes tokens, progress, achievements, games, then the user; admins cannot delete themselves this way). |
| `XpService` | XP rules (below) and level maths. |
| `AchievementService` | Defines and awards achievements (below). |
| `GameService` | Validates, scores and saves a finished game, then awards XP and achievements (see section 9.3). Also returns history. |
| `LessonProgressService` | Reads and saves lesson progress. Keeps the **best** WPM and best accuracy and never un-completes a lesson. Validates the lesson id and ranges. |
| `AdminService` | Everything the admin area needs: statistics, user search/update/unlock/XP reset, game list/delete, achievement edit, passage create/update/delete/bulk import (duplicates skipped). Prevents an admin from disabling or demoting themselves; disabling a user revokes their refresh tokens. |
| `AuditService` | Records admin actions (user edits, unlocks, XP resets, deleted games, achievement and passage changes, lesson edits). It is called from the admin controllers and swallows its own errors, so a logging problem never blocks an admin action. |
| `RateLimitService` | In-memory counter per key in a 15-minute window, cleaned up every minute by `@Scheduled`. Used by the interceptor and by game submission. |
| `TokenHashing` | Random single-use tokens and SHA-256 hashing for email links. |

**XP and levels (`XpService`)**

- Every finished game earns **50 XP**, plus: accuracy ≥ 95 → +20, ≥ 90 → +10; WPM ≥ 60 → +15, ≥ 40 → +10;
  difficulty `INTERMEDIATE` → +10, `ADVANCED` → +20.
- **Level**: level *n* begins at `50 × n × (n − 1)` total XP: L2 = 100, L3 = 300, L4 = 600, L5 = 1000 …
  The frontend (`utils/progression.js`) uses the same formula.
- Game **score** = `round(wpm × accuracy / 10)`.

**Achievements (`AchievementService`)**

| Code | Condition | Bonus XP |
|---|---|---|
| `FIRST_STEPS` | first finished game | 50 |
| `SHARP_SHOOTER` | accuracy ≥ 95 | 25 |
| `SPEED_DEMON` | WPM ≥ 60 | 30 |
| `DEDICATED_PLAYER` | 10 finished games | 50 |
| `RISING_STAR` | reach level 5 | 100 |

Each is awarded once per user; bonus XP is added immediately.

### 5.5 Controllers (`controller/`)

Thin classes: read the request, find the user id from the JWT (`jwt.getSubject()`), call a service, return JSON.

`AuthController`, `PasswordResetController`, `EmailVerificationController` (public sign-in related),
`UserController` (profile), `GameController`, `LeaderboardController`, `AchievementController`,
`LessonProgressController`, `AccountController`, `PassageController`, `CurriculumController`, `AdminController`, `AdminLessonController`
(class-level `@PreAuthorize("hasRole('ADMIN')")`) and `ClientErrorController` (see below). All endpoints are
listed in section 6.

`ClientErrorController` receives crash reports from the browser and writes them to the server log. It is public
(a crash can happen before sign-in), size-limited, rate-limited, and strips line breaks so a report cannot forge
extra log lines.

### 5.6 Errors (`exception/`)

`GlobalExceptionHandler` turns exceptions into JSON `{ "message": "…" }` with the right status: validation
errors → 400 with field messages, `InvalidCredentialsException` → 401, `AccessDeniedException` → 403,
`EntityNotFoundException` → 404, duplicate email/username → 409, anything unexpected → 500 with a generic
message. Java error text and stack traces are never sent to the client.

---

## 6. REST API reference

Base path `/api`. "Auth" means `Authorization: Bearer <access token>` is required.

### Public

| Method & path | Body | Result |
|---|---|---|
| `POST /auth/register` | `username` (3–50), `email`, `password` (12–72) | Success message. 409 if the email or username exists. |
| `POST /auth/login` | `email`, `password` | `token` (access), `refreshToken`, `userId`, `username`, `email`. |
| `POST /auth/refresh` | `refreshToken` | `accessToken` and a new `refreshToken` (the old one is revoked), plus the user's id, username and email. |
| `POST /auth/forgot-password` | `email` | Always the same message. |
| `POST /auth/reset-password` | `token`, `newPassword` | Success message. |
| `POST /auth/verify-email` | `token` | Confirms an address or applies an email change. |
| `POST /client-errors` | `message`, `stack`, `url`, `source` | 204. Logged on the server. |
| `GET /actuator/health` | – | `{ "status": "UP" }` (used by hosts and monitors). |

### Signed in (Auth)

| Method & path | Purpose |
|---|---|
| `POST /auth/logout` | Revoke this device's refresh token. |
| `GET /users/me` | Profile: username, email, `emailVerified`, XP, level, games played, achievements unlocked, member since. |
| `POST /games/typing-challenge` | Submit a finished game; returns earned XP, new totals, level-up flag and unlocked achievements. Limited to 120 per window per user. |
| `GET /games/history`, `GET /games/history/{id}` | Your finished games, newest first. |
| `GET /leaderboard` | Top 100 by XP (banned players hidden); your row is flagged. |
| `GET /leaderboard/me` | Your rank, even outside the top 100. |
| `GET /achievements`, `GET /achievements/my-achievements` | All achievements; the ones you unlocked. |
| `GET /lesson-progress`, `GET /lesson-progress/{lessonId}`, `GET /lesson-progress/completed-count` | Lesson progress. |
| `POST /lesson-progress` | Save a lesson attempt (`lessonId`, `wpm`, `accuracy`, `completed`). Best values are kept. |
| `GET /passages?category=SPEED\|RACE` | Active admin-managed texts (empty list = use built-in texts). |
| `GET /lessons` | The whole course (levels with their lessons and exercises). **Public**, so visitors can try level 1. |
| `POST /account/change-password` | Current + new password; other devices signed out. |
| `POST /account/change-email` | New email + current password; link sent to the new address. |
| `POST /account/resend-verification` | Send the confirmation link again. |
| `POST /account/delete` | Delete your account (password required). |

### Admin (Auth + `ROLE_ADMIN`)

| Method & path | Purpose |
|---|---|
| `GET /admin/stats` | Counts, averages, games per type, recent games. |
| `GET /admin/users?q=&page=&size=` | Search users (name or email), paged. |
| `PATCH /admin/users/{id}` | `disabled`, `leaderboardBanned`, `role`. |
| `POST /admin/users/{id}/unlock`, `POST /admin/users/{id}/reset-xp` | Clear a lockout; reset XP and level. |
| `GET /admin/games`, `DELETE /admin/games/{id}` | Moderate results. |
| `PUT /admin/achievements/{id}` | Edit name, description, icon, XP. |
| `GET/POST /admin/passages`, `PUT/DELETE /admin/passages/{id}`, `POST /admin/passages/import` | Manage game texts; import skips duplicates. |
| `GET /admin/audit-log?page=&size=` | Admin activity log, newest first (who changed what, and when). |
| `PUT /admin/lessons/{id}` | Edit one lesson's text and practice words. Lessons cannot be added or removed, because saved progress points at their ids. |

---

## 7. Database

```mermaid
erDiagram
    USERS ||--o{ GAME_RESULTS : plays
    USERS ||--o{ LESSON_PROGRESS : completes
    USERS ||--o{ USER_ACHIEVEMENTS : unlocks
    ACHIEVEMENTS ||--o{ USER_ACHIEVEMENTS : "is unlocked as"
    USERS ||--o{ REFRESH_TOKENS : "signs in with"
    USERS ||--o{ PASSWORD_RESET_TOKENS : requests
    USERS ||--o{ EMAIL_TOKENS : confirms
    PASSAGES
    LESSON_LEVELS ||--o{ LESSONS : groups
```

- **Flyway** owns the schema. `src/main/resources/db/migration/V1__baseline_schema.sql` creates every table on a
  new database. A database that already has the tables (created earlier by Hibernate) is marked "at version 1"
  without running V1 (`spring.flyway.baseline-on-migrate`), so no data is touched. Flyway records what ran in the
  table `flyway_schema_history`. `V2__lessons.sql` creates `lesson_levels` and `lessons` and seeds the 8 levels and
  26 lessons; on the live database it runs automatically at the next start.
- To change the schema, **never edit V1**. Add the next number (the latest is `V4__admin_audit_log.sql`), for example `V5__short_description.sql`, next to it, commit it,
  and the next start applies it once. Hibernate runs with `JPA_DDL_AUTO=validate`: it refuses to start if the
  tables and the Java classes disagree, which catches mistakes before users do.
- `game_results.game_type` used to be a MySQL `ENUM`. If you have an old database, run once:
  `ALTER TABLE game_results MODIFY game_type VARCHAR(50) NOT NULL;`
- Usernames are unique ignoring capitalisation. Before upgrading an old database, make sure no two existing
  users clash:
  `SELECT LOWER(username), COUNT(*) FROM users GROUP BY LOWER(username) HAVING COUNT(*) > 1;`
- Backups: `scripts/backup.sh` (daily dump, keeps 30 days) and `scripts/restore.sh` for the docker-compose setup.
- **Production database: TiDB Cloud Starter (MySQL 8.0 compatible).** It replaced Aiven MySQL in December 2026 after
  Aiven ended its free plan. The schema, entities and Flyway migrations are unchanged; the imported
  `flyway_schema_history` table lets Flyway report "up to date" on the new host.
- **Moving a database (any MySQL to TiDB).** Dump with `--result-file` (PowerShell's `>` writes UTF-16), create the
  empty database, import with UTF-8 because TiDB does not support the Windows console charset `cp850`:
  ```bash
  mysqldump -h <old-host> -P <port> -u <user> -p --ssl-mode=REQUIRED --set-gtid-purged=OFF \
    --no-tablespaces --routines --result-file=typequest-backup.sql <database>
  # in TiDB: CREATE DATABASE typequest;
  mysql -h <tidb-host> -P 4000 -u "<tidb-user>" -p --ssl-mode=REQUIRED \
    --default-character-set=utf8mb4 typequest -e "source typequest-backup.sql"
  ```
  Then change `DB_URL`, `DB_USERNAME` and `DB_PASSWORD` on the host and redeploy. Keep dump files private (they
  contain user data) and out of git.
- **Backing up TiDB:** the same `mysqldump` command with the TiDB host, port 4000 and a dated `--result-file`.

---

## 8. Frontend, piece by piece

`frontend/src/`. Plain React with hooks and Context; no state library.

### 8.1 Entry point

`main.jsx` starts the theme watcher, the crash reporter and the server wake-up ping, then renders:

```
ErrorBoundary > BrowserRouter > AuthProvider > PlayerProvider > LessonProgressProvider > CurriculumProvider > App
```

`index.html` contains a tiny script that sets `data-theme` on `<html>` before the first paint (no flash of the
wrong theme).

### 8.2 Routing and guards (`App.jsx`)

| Route | Who | Page |
|---|---|---|
| `/` | everyone | Dashboard for players, **WelcomePage** for visitors (`HomeRoute`) |
| `/login`, `/register` | visitors only (`GuestRoute`) | `Login`, `Register` |
| `/reset-password`, `/verify-email`, `/privacy`, `/terms` | everyone | `ResetPassword`, `VerifyEmailPage`, `LegalPage` |
| `/games/typing-speed`, `/games/typing-racer`, `/games/word-survival`, `/games/space-mission`, `/games/ninja-word-strike` | everyone (`TryRoute`) | the five laptop games |
| `/games/key-match`, `/games/word-builder`, `/games/finger-trainer`, `/games/quick-fire` | everyone (`TryRoute`) | the four phone games (listed on the Games page only on small screens) |
| `/practice` | everyone (`TryRoute`) | `PracticePage` |
| `/learn/lesson/:id` | everyone for level 1 (`1-*`), players for the rest | `LessonPage` |
| `/games`, `/learn`, `/history`, `/leaderboard`, `/achievements`, `/settings` | players (`MemberLayout`; visitors are sent home) | list pages inside the sidebar layout |
| any other address | everyone | `NotFoundPage` (404) |
| `/admin`, `/admin/users`, `/admin/scores`, `/admin/content`, `/admin/lessons`, `/admin/audit` | admins (`AdminRoute`) | admin pages |

`ProtectedLayout` wraps a page in the sidebar (`Sidebar`, `ProfileSection` with the logout dialog) and the phone
navigation (`MobileNav`). Both use the `useLogoutDialog` hook in `App.jsx`, so Log out looks and works the same
everywhere.

**Phones and small tablets (850 px and narrower).** The sidebar is hidden and `MobileNav` takes over:
a bottom tab bar with **Home, Learn, Games, Practice** and **Menu**, each with an icon and a word. Menu opens
a sheet with the account (name and email), History, Leaderboard, Achievements, Settings (and Admin for admins),
**Log out**, Privacy and Terms. The sheet closes on Esc, on a tap outside, or when a page is chosen. The
TypeQuest logo appears in the top bar (`PageHeader`). Styles: `styles/mobile-nav.css`.
`App.jsx` also contains the dashboard cards (`FeaturedGame`, `GameCard`, `LevelProgress`, `ContinueLearningCard`).
The server decides what is allowed on every request; the guards only decide what to show.

### 8.3 Talking to the backend (`services/`, `context/`)

- `services/api.js` – `apiRequest(endpoint, {method, body, token})`: one `fetch` wrapper that sends JSON and
  the bearer token, parses the answer and throws an `Error` with the server's message and `status`. If the
  server cannot be reached it throws a friendly "may still be waking up" message.
- `services/authService.js`, `gameService.js`, `lessonProgressService.js`, `accountService.js`,
  `adminService.js` – one small function per endpoint.
- `context/AuthContext.jsx` – the session. Keeps the access token **in memory** and the refresh token in
  `localStorage` when "Keep me signed in on this device" is ticked (the default) or `sessionStorage` when it is not (`utils/tokenStore.js`, key `typequest_refresh_token`), so a ticked login survives closing the browser and an unticked one ends with the tab. On load it tries to refresh the session and retries while a sleeping server wakes up; only a token the server rejects (400/401/403) signs the user out. `authRequest(endpoint)`
  adds the token, and on HTTP 401 refreshes once (sharing one refresh among concurrent calls, because refresh
  tokens rotate) and retries. Logout and a version counter make sure an old request can never bring back a
  cleared session. Exposes `user`, `isAuthenticated`, `isAdmin` (roles read from the token for display only),
  `login`, `register`, `logout`.
- `context/PlayerContext.jsx` – the signed-in player's profile (XP, level) and game history; `submitGame()`
  saves a game and reloads the numbers so every page agrees.
- `context/LessonProgressContext.jsx` – lesson progress, loaded after sign-in; `saveProgress()` queues saves in
  order so quick finishes cannot overwrite each other.

### 8.4 Pages (`pages/`)

`WelcomePage` (visitor home) · `Login` · `Register` · `ResetPassword` · `VerifyEmailPage` · `LearnPage`
(course map with progress) · `LessonPage` (intro → drill → results with stars) · `PracticePage` (setup → drill)
· `NotFoundPage` · `HistoryPage` (with `ProgressChart`) · `LeaderboardPage` · `AchievementsPage` · `SettingsPage` (Appearance, Sound, Email, Password,
Delete) · `LegalPage` (privacy and terms) · `admin/AdminOverview`, `AdminUsers`, `AdminScores`, `AdminContent`.

### 8.5 Components (`components/`)

`ConfirmDialog` (the paper "are you sure?" card: Esc, click-outside, focus trap) · `Keyboard` (on-screen
keyboard with finger colours and the next key highlighted) · `PageHeader`, `PageStates` (loading / error /
empty), `StatCard`, `RewardBanner` (XP earned, level up, new achievements, or the "this one isn't saved"
notice for visitors), `VerifyBanner` (unconfirmed email nudge), `PasswordHint` (live rules and strength meter), `ProgressChart` (plain SVG line chart, no library), `TitleManager` (sets `document.title` on every route change), `RotatePrompt` (rotate-your-phone card on typing screens), `RotateButton` (always-visible rotate / exit-landscape button; helpers in `utils/orientation.js`), `ErrorBoundary` (a crash shows a card, not a
blank page, and is reported), `AdminShell` + `AdminTabs`.
`components/games/*` are tiny wrappers that give each game its configuration; `components/arcade/` holds the
real game screens (next section).

### 8.6 Games (`components/arcade/`, `utils/games/`, `hooks/useArcadeSession.js`)

Five games, and every one plays differently.

| Game | What you do | Component | Rules (pure, unit-tested) |
|---|---|---|---|
| Typing Speed | Timed test on a passage (30/60/120 s) | `PassageArena.jsx` | n/a |
| Typing Racer | Race 3 rival cars (Comet steady, Bolt quick, Turbo fast) on a 4-lane track. 20 clean letters in a row fire **nitro**, which slows the rivals for 3 s. You finish 1st to 4th. | `RaceTrack.jsx` | `utils/games/race.js` |
| Word Survival | **Tower**: words land as blocks on a stack. Type a block's word to remove it. The tower falls at 8 blocks; every 20 s a rush drops two. Hold 3 minutes to win. | `WordTower.jsx` | `utils/games/tower.js` |
| Space Mission | **Shooter**: enemies come down five lanes toward your ship, typing a name fires the laser. Every 8 kills a boss with a long name arrives; beat 3 bosses to win. Hull is the health bar. | `SpaceMission.jsx` | `utils/games/space.js` |
| Ninja Word Strike | **Slice and chain**: words are thrown up and fall in arcs. Slice them for a ×5 chain multiplier, but never type a **bomb** word. A fallen word costs a life. | `NinjaStrike.jsx` | `utils/games/ninja.js` |

- The three word games share only the plumbing: `hooks/useArcadeSession.js` (loop, pause, typing stats, best
  score, saving the result) and `ArcadeShell.jsx` (top bar, status row, start/pause/result cards, typing box).
  The rules of each game live in `utils/games/*.js` as plain functions (`create`, `tick`, `type`), so they are
  tested without a browser (`games.test.js`). Each scene has its own picture and shapes in `styles/scenes.css`.
- Typing is matched on every keystroke and every on-screen word has a different first letter, so the letters
  typed so far point at exactly one target. The game pauses on Esc and when the browser tab loses focus.
- `useTypingStats` counts keystrokes so a finished game reports WPM and accuracy in the same shape as the tests.
  `useGameSubmission` sends the result and tracks *saving, saved, error, guest*. Game types sent to the backend
  did not change, so history, achievements and the leaderboard keep working.
- Best scores are kept in `localStorage` per game.
- **Previews and warnings**: `components/GamePreview.jsx` draws a small animated CSS preview on each game card (`styles/game-preview.css`) and shows a one-line warning from the `GAME_WARNINGS` map. In the game, the rule banner (`kc-alert`) turns red and pulses when you are close to losing (grid class `kc-page--alert`).
- **Small screens**: Ninja Word Strike runs slower (the `pace` option in `utils/games/ninja.js`), words are kept inside the screen edges, and the race track stays in view above the phone keyboard.
- The passage text for Typing Speed and Typing Racer comes from the admin-managed list (`GET /passages`) or the
  built-ins in `data/passages.js` (`components/games/usePassages.js`).
- **Look**: every game is `kc kc--paper kc--<theme>`. `styles/keycap.css` defines the keycap design language,
  `arcade.css` and `passage.css` the layouts, `paper-play.css` the paper colours, and `scenes.css` the picture
  of each game (night sky, bamboo grove, tower well, race track).

### 8.6a Phone games (`components/phone/`, `utils/phone/`, `hooks/usePhoneSession.js`)

Four games made for small touch screens. They only show on the Games page when the screen is 700 px wide or less
(`hooks/useSmallScreen.js`), but their routes work on any device.

| Game | What you do | What it teaches |
|---|---|---|
| Key Match (`KEY_MATCH`) | Tap the on-screen key that matches a big letter, 45 s, streak multiplier up to ×5. A wrong tap says which finger presses the key. | Where the keys are |
| Word Builder (`WORD_BUILDER`) | Tap jumbled letters in order to spell a word from a clue, 60 s. The next letter glows if you are stuck. | Spelling |
| Finger Trainer (`FINGER_TRAINER`) | Tap the glowing key. Keys are coloured by finger. 20 keys per round, levels: home, top, bottom row, all. | Touch-typing finger positions |
| Quick Fire (`QUICK_FIRE`) | Type short words on the phone keyboard before each word's bar runs out, 30 s. | Real typing speed |

- Rules and scoring are plain functions in `utils/phone/` (`keyboard.js` finger map and levels, `tally.js` scoring
  and the backend payload, `words.js` word lists), covered by `phone.test.js`.
- A correct tap or letter counts as one character, so the saved speed uses the same "characters / 5 per minute"
  measure and passes the backend plausibility check. The four new values were added to the backend `GameType` enum.
- The "external keyboard? rotate your phone" prompt is skipped for the three tap-only games.

### 8.6b Spell Snake (`components/SpellSnake.jsx`, `utils/snakeGame.js`, `context/WakeContext.jsx`)

The waiting game shown while the free server wakes up.

- **Rules** (`snakeGame.js`): `createGame`, `turn` and `tick` are plain functions. The snake eats the letters of a
  word in order; eating the right letter grows it, finishing the word scores 1 and picks a new 3–5 letter word.
  A wrong letter or the snake's own tail ends the run. Walls wrap around. A reversal into the tail is ignored and
  up to two turns can be queued, so quick key presses are not lost.
- **Speed**: about 3.3 steps per second at the start, speeding up with the score to about 6 steps per second.
  Slower again if the browser asks for reduced motion.
- **Pause**: Space (or the Pause button, useful on phones) freezes the game and dims the board; pressing it again
  resumes after a short get-ready pause. The game also pauses by itself when you switch to another tab.
- **Sound**: `playSound` from `utils/soundEngine.js`: `click` on a turn, `hit` for each letter (the pitch climbs
  through the word), `win` for a finished word, `go` at the start, `best` or `lose` at the end.
- **Drawing and input** (`SpellSnake.jsx`): a canvas that picks a wide board (24×10) or a narrow one (12×11)
  from the width of its container. Keyboard (arrows and W A S D, ignored while typing in a form field) and
  swipe (pointer events) both steer. The best score is stored in `localStorage` (`typequest_snake_best`).
- **Not jumping away mid-game** (`WakeContext`, `GuestRoute`, `StartupGate`): once the player starts, the app
  sets a "holding" flag. Login and Register then show a **Continue** button instead of redirecting, and the
  startup screen stays until the player chooses to continue.

### 8.6c Learn page extras (`components/learn/LearnExtras.jsx`, `components/QuickJump.jsx`, `utils/lessonDraft.js`)

- **Recent activity** (`hooks/useRecentActivity.js`): merges lesson progress (`updatedAt`) with game history
  (`playedAt`), keeps the latest entry per lesson and per game, and links each row to its page
  (`GAME_ROUTES` in `utils/recentActivity.js`). Games always open at their start screen.
- **Lesson drafts** (`utils/lessonDraft.js`): while you type a lesson, the typed text, the target text, the
  counters and the clock are saved in `localStorage` (`typequest-lesson-draft:<userId>:<lessonId>`). The draft is
  deleted when the lesson finishes, when you start fresh, or after 7 days, and it is ignored if the lesson text
  has changed. It stays in this browser; it is not sent to the server.
- **Continue or start fresh**: opening a lesson that has a draft shows `ResumeDialog` (Esc keeps the draft).
  The Learn page's card buttons pass `{resume: 'continue' | 'fresh'}` in the route state so you are not asked
  twice. `useTypingDrill` has `restore()` (put the text and clock back, so time away does not count) and
  `snapshot()` (what to save).
- **Streak and weekly goal** (`WeekGoal`): `calculateStreak` and `weekActivity` in `utils/progression.js` take game
  history plus `lessonActivity(progress)`, so lesson days keep a streak alive. The goal is `WEEKLY_GOAL_DAYS` (5).
- **Keys to work on** (`WeakKeys`): the browser's own key statistics (`utils/keyStats.js`), keys with misses only.
- **Search**: filters the lesson list in the browser by title, description, level and lesson id; Enter opens the
  first match.
- **Quick jump** (`QuickJump.jsx`): a keyboard-driven dialog (combobox + listbox, arrow keys, Enter, Esc) over
  lessons, games and pages. Opened with `/` or Ctrl+K, or the "Quick jump" button on Learn.

### 8.7 Practice and lessons (`hooks/useTypingDrill.js`)

Both use one typing engine, `useTypingDrill({target, completeWhen, onFinish})`. It records every key with its
timing, counts accuracy over **all** keys pressed (so a corrected typo still lowers it), computes WPM, and calls
`onFinish` with a summary.

- `utils/keyStats.js` stores per-key hit/miss/slow counts in the browser. Practice's "My weak keys" focus uses
  them; `utils/drillText.js` builds the drill text for each focus.
- The course lives in the database and is loaded by `context/CurriculumContext.jsx` from `GET /lessons`. `data/curriculum.js`
  holds the **built-in copy** (8 levels, 26 lessons) used until the server answers or if it cannot be reached, plus
  `setCurriculum()`, the lookup helpers and `generateLessonTarget()`. Pages call `useCurriculum()` so they redraw when
  the server copy arrives. Admins edit lessons at `/admin/lessons`.
  `utils/lessonGrade.js` defines the pass mark and the 1–3 star rule. `utils/keyboardMap.js` maps keys to fingers.
- A finished lesson is saved with `POST /lesson-progress` (players only; visitors see a sign-up nudge).

### 8.8 Theme (`utils/theme.js`, `hooks/useTheme.js`, `index.css`)

The choice (`light`, `dark`, `system`) is saved in `localStorage['typequest-theme']` and applied as
`data-theme` on `<html>`. `index.css` defines every colour as a CSS variable for both themes (cream paper and
dark ink; or warm near-black and cream ink), plus helper variables for shadows, rules and tints. Almost all CSS
uses those variables, so a theme change is instant everywhere. In "system" mode the app follows the device live.

### 8.9 Sound (`utils/soundEngine.js`, `hooks/useSound.js`)

There are no audio files. Every sound is synthesized with the Web Audio API from three building blocks: filtered
noise (typewriter clacks, swooshes, explosions), tones with pitch sweeps (thocks, lasers, thuds) and bells (a
few sine partials). Sounds include key, space, enter, error, word-cleared (climbing a pentatonic scale as a chain
grows), laser, explosion, slash, miss, life lost, countdown tick, go, pause, resume, stars, win, new best and
lose. Fast typing is throttled so clacks do not pile up. Settings (on/off, volume, typewriter key sounds) are
stored in `localStorage` and shared by every page through `useSyncExternalStore`. Browsers keep audio locked
until the first click or key press, so the engine unlocks itself then.

### 8.10 Other utilities

- `utils/errorReporter.js` – sends uncaught errors to `POST /client-errors` (text, page address, source only).
- `utils/wakeServer.js` – pings `/actuator/health` when the site opens so a sleeping
  free-tier backend wakes up while the visitor reads the page; `hooks/useSlowHint.js` shows a "server is waking
  up" hint on the login and register forms after 5 seconds, and the Spell Snake game appears below it.
- `utils/snakeGame.js` – the rules of Spell Snake with no drawing and no timers (see 8.6b).
- `hooks/useCaretInView.js` – keeps the line being typed inside the four-line passage window by sliding the
  text with a CSS transform on every keystroke.
- `services/api.js` also revives server timestamps: the server stores UTC times without a zone, so the
  browser adds `Z` and shows them in the player's own time zone (the JVM also runs in UTC).
- `utils/password.js` – the browser copy of the password rule (12 characters, 72 bytes) plus the strength score; guidance only, the server decides.
- `utils/pageTitle.js` – route to tab title map used by `TitleManager`.
- `utils/progression.js` – level maths, rank titles, week activity and history summaries.
- `hooks/useAsync.js` – small loading/error/data helper for list pages.
- `hooks/useSmallScreen.js` – true when the screen is 700 px wide or less (decides whether phone games are listed).
- `utils/auditLabels.js` – readable names for admin audit actions, used by the admin **Activity** page (`pages/admin/AdminAudit.jsx`, route `/admin/audit`).

### 8.11 Styles (`styles/` and top-level CSS)

`index.css` (tokens, themes, grain) · `App.css` (app shell, sidebar, dashboard) · `mobile-nav.css` (phone tab bar and Menu sheet) · `Auth.css` · `Pages.css`
(history, leaderboard, reward banner) · `admin.css` · `settings.css` · `welcome.css` · `dialog.css` ·
`keycap.css`, `arcade.css`, `scenes.css`, `game-preview.css`, `phone-games.css`, `passage.css`, `paper-play.css`, `practice.css`, `learn.css`, `keyboard.css` (games,
practice, lessons). Fonts: Fraunces (headings), Bricolage Grotesque (interface), Courier Prime (typewriter text).

---

## 9. Main flows, step by step

### 9.1 Register, confirm, sign in, stay signed in

```mermaid
sequenceDiagram
    participant U as Browser
    participant A as API
    participant M as Mail
    U->>A: POST /auth/register
    A->>M: confirmation link (24 h)
    U->>A: POST /auth/verify-email (token from the link)
    U->>A: POST /auth/login
    A-->>U: access token (15 min) + refresh token (7 days)
    Note over U: access token kept in memory,<br/>refresh token in localStorage or sessionStorage
    U->>A: any request + Bearer token
    A-->>U: 401 when the access token expired
    U->>A: POST /auth/refresh
    A-->>U: new access token + NEW refresh token (old one revoked)
    U->>A: retry the original request
```

Registering never blocks on email: if the mail server is down, the player can resend from Settings.

If the address is already registered, the answer is the same neutral "check your email" message, and the real owner gets an "already registered" email instead, so nobody can use the form to find out who has an account.

### 9.2 Forgot password

`POST /auth/forgot-password` always gives the same answer. If the account exists, older reset links are
retired and a new single-use link is emailed. `POST /auth/reset-password` checks the token, sets the new password,
revokes **all** refresh tokens and clears any lockout.

### 9.3 Finishing a game

1. The game screen builds `{wpm, accuracy, correctCharacters, incorrectCharacters, durationSeconds, gameType, difficulty}`.
2. **Visitor** → nothing is sent; the result card shows "This one isn't saved" with sign-up links.
3. **Player** → `POST /games/typing-challenge`. The server validates ranges, then checks the numbers are
   *plausible*: duration ≤ 1 hour, at least one correct character, reported WPM no more than about 5% above what
   the characters and duration imply, reported accuracy within 2 points of the characters. (A determined cheater
   can still fake plausible numbers; this stops trivial XP farming.)
4. It computes the score, saves the game, awards XP (a player gets XP for at most 100 games in any 24 hours;
   further games are still saved but earn 0 XP, which stops XP farming), counts total games, checks achievements, adds their
   bonus XP, and replies with earned XP, totals, level-up and unlocked achievements.
5. `PlayerContext` reloads the profile so XP and level update everywhere.

### 9.4 Changing email

Settings → `POST /account/change-email` (current password required) → a link goes to the **new** address →
`POST /auth/verify-email` swaps the address. Until then the old address keeps working.
If the new address belongs to someone else, the answer is the same and that owner is notified by email.

### 9.5 Admin disabling a user

`PATCH /admin/users/{id}` with `disabled: true` sets the flag and revokes the user's refresh tokens. Login is
refused afterwards, and their existing access token stops working when it expires (up to 15 minutes).

---

## 10. Security design

- **Passwords**: BCrypt, 12–72 bytes, one policy for sign-up, reset and change.
- **Login protection**: identical error for "no such user" and "wrong password"; 5 wrong passwords lock the
  account for 15 minutes; the row is locked in the database so parallel attempts cannot dodge the counter.
- **Sign-up does not reveal who has an account**: registering with an address that already exists gets the same
  answer as a new address (no account is created; the real owner gets an email saying someone tried, with a
  sign-in link). Changing your email in Settings behaves the same. Usernames are public on the leaderboard, so
  "username taken" is still shown.
- **Admin audit log**: every admin change (player edits, XP reset, unlock, deleted scores, passages, achievements,
  lessons) is written to `admin_audit_log` and shown at `/admin/audit`. There is no edit or delete endpoint for it,
  and a failed log write never blocks the admin's action.
- **Tokens**: short access tokens (15 min, HS256); refresh tokens are random, stored only as SHA-256, **rotated**
  on every use, revoked on logout, password change/reset and disabling. Email and reset tokens are random,
  single-use, time-limited and stored only as hashes.
- **Rate limits per IP** (15-minute window): login and forgot-password 5, register 20, reset-password 10,
  verify-email 20, client-errors 30; game submissions 120 per user. Over the limit → HTTP 429. Behind a proxy
  set `TYPEQUEST_TRUSTED_PROXY_HOPS` so the real IP is used and a forged `X-Forwarded-For` cannot dodge it.
- **CORS**: only the origins you list. Tokens travel in the `Authorization` header, not cookies, so there is no
  CSRF surface.
- **Roles**: admin endpoints are protected twice, by route (`@PreAuthorize`) and by the role in the signed token.
  The frontend's `isAdmin` only hides links.
- **Browser headers**: the frontend (`frontend/vercel.json`) sends a **Content-Security-Policy** (scripts only from
  the site itself plus one hashed inline theme script, API calls only to the configured backend, no framing),
  `Strict-Transport-Security`, `Permissions-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`
  and a strict `Referrer-Policy`. The API replies with `Content-Security-Policy: default-src 'none';
  frame-ancestors 'none'` and `Referrer-Policy: no-referrer` on top of Spring Security's defaults.
  `frontend/scripts/check-csp.mjs` fails the build if the inline script hash no longer matches.
- **Dependencies**: Dependabot opens weekly update pull requests, and CI runs `npm audit --audit-level=high`, so a
  known high or critical vulnerability turns the build red until the package is updated.
- **XP farming**: XP is capped at 100 games per player per 24 hours (see 9.3).
- **Errors**: no stack traces or Java messages leave the server. Browser crash reports have newlines stripped
  before they reach the log.
- **Privacy**: data is used only to run the account; deleting an account removes everything linked to it.
- **Secrets**: never commit `.env`. Anything pasted into a chat or log should be rotated (database password,
  SMTP key, JWT secret).

---

## 11. Testing and CI

`./mvnw test` runs over 110 tests, including:

| Area | Examples |
|---|---|
| Auth | registration rules, login, lockout after 5 failures, concurrent attempts (`AuthServiceTest`, `AuthServiceRegisterTest`, `AccountLockoutIntegrationTest`, `AuthControllerTest`) |
| Tokens | rotation, revocation, reuse rejection (`RefreshTokenServiceTest`) |
| Email flows | verification and change (`EmailVerificationServiceTest`), reset (`PasswordResetServiceTest`) |
| Account / admin | `AccountServiceTest`, `AdminServiceTest`, `CurriculumServiceTest` (course grouping, lesson edit rules), `PasswordPolicyTest` |
| Email templates | `EmailTemplatesTest` (button, expiry text, escaping of links, plain-text version) |
| Rate limiting | `RateLimitServiceTest`, `RateLimitInterceptorTest`, `ClientIpResolverTest`, `RateLimitIntegrationTest` |
| Admin audit / sign-up | `AuditServiceTest`; neutral sign-up answer and "already registered" notice in `AuthServiceRegisterTest` and `EmailVerificationServiceTest` |
| Games / security headers | `GameServiceTest` (daily XP cap), `SecurityHeadersIntegrationTest` (API response headers) |
| Errors / app | `GlobalExceptionHandlerTest`, `TypequestApplicationTests` (context starts) |

`.github/workflows/ci.yml` runs on every push and pull request: starts MySQL 8.4, runs `./mvnw -B verify` on
Java 25, then, for the frontend, `npm ci`, `npm run lint`, `npm test` (Vitest unit tests in `src/**/*.test.js`: Spell Snake rules, lesson drafts,
streaks, time formatting, the rules of the five games, phone-game logic, audit labels; 60 tests), `npm run build`, `node scripts/check-csp.mjs` (the
Content-Security-Policy still allows the inline theme script) and `npm audit --audit-level=high`; finally it checks
that both Docker images still build. If the audit step fails, run `npm audit fix` inside `frontend/`, commit the
updated `package-lock.json`, and push.

Run the same checks yourself before releasing: `./mvnw test`, then in `frontend/`: `npm run lint`, `npm test`, `npm run build`, `node scripts/check-csp.mjs` and `npm audit --audit-level=high`.

---

## 12. Deploying

- **Free, no domain**: follow **[DEPLOY-FREE.md](DEPLOY-FREE.md)** – Vercel (frontend), Render (backend),
  a free MySQL-compatible database (the live site uses TiDB Cloud Starter), Brevo (email). Where that guide says
  Aiven, use the TiDB values from section 4 instead.
- **Your own server**: **[DEPLOY.md](DEPLOY.md)** – `docker compose up`, Caddy for HTTPS, nightly backups.

Every deployment needs the same four things: the JWT secret, the database, the CORS list, and the two
frontend-address variables used in emails.

---

## 13. Troubleshooting

| Symptom | Cause and fix |
|---|---|
| Browser console: *blocked by CORS policy* / login says "Failed to fetch" | The website address is not in `TYPEQUEST_CORS_ALLOWED_ORIGINS`. Add it (Vercel previews: use a pattern such as `https://typequest-*-you.vercel.app`). |
| Backend log: *Malformed database URL, failed to parse the main URL sections* or *Driver … claims to not accept jdbcUrl* | `DB_URL` does not start with `jdbc:mysql://`. Use `jdbc:mysql://HOST:PORT/DBNAME?sslMode=REQUIRED`, not the provider's `mysql://user:pass@…` URI. |
| Login fails with *Table 'typequest.u1_0' doesn't exist* (or similar alias name) on TiDB | A JPA `@Lock(PESSIMISTIC_WRITE)` query produced `for update of <alias>`, which TiDB does not understand. Use a native `SELECT * FROM <table> WHERE ... FOR UPDATE` query instead (as the lock methods in section 5.3 now do). |
| `mysql` import: *Unsupported charset cp850* | The Windows client sent its console charset. Add `--default-character-set=utf8mb4`. Re-running the import is safe: the dump drops each table first. |
| `mysql`/`mysqldump`: *CA certificate is required if ssl-mode is VERIFY_CA or VERIFY_IDENTITY* | The command-line client has no CA file. For a one-off dump or import use `--ssl-mode=REQUIRED` (still encrypted). The Java API verifies TiDB with its own trust store, so `sslMode=VERIFY_IDENTITY` in `DB_URL` works. |
| `mysql`: *ERROR 1045 Access denied* with TiDB | Wrong or retyped password, or a username without its prefix. Reset the password in TiDB Cloud (Connect) and paste it. |
| Render: *Port scan timeout* | The app did not finish starting (often an earlier error in the log, or a too-slow start on a tiny CPU). Read the lines above it. |
| First request takes a minute | Free hosts sleep after idle time. The site wakes the server when opened; a monitor pinging `/actuator/health` every 5 minutes avoids it. |
| Friends are asked to sign in to Vercel | Deployment Protection on a deployment-specific URL. Share the production domain, or turn off Vercel Authentication. |
| Registration succeeds but no email arrives | On Render's free plan SMTP is blocked: set `BREVO_API_KEY` (see DEPLOY-FREE.md). Also check that `MAIL_FROM` is a sender verified in Brevo, and the spam folder. Players can resend from Settings. |
| Backend will not start: *Schema-validation: missing column / wrong type* | `JPA_DDL_AUTO=validate` found tables that differ from the Java classes (for example a code change without a migration, or a hand-edited table). The log names the table and column. Add a `V2__…sql` migration that fixes it. In an emergency set `JPA_DDL_AUTO=update` for one start, then add the migration. |
| Backend will not start: *Flyway … checksum mismatch* | An already-applied migration file was edited. Never edit a `V*.sql` that has run; restore it from git and put the change in a new file. |
| *Too many requests* | The per-IP rate limit. Wait 15 minutes. Behind a proxy make sure `TYPEQUEST_TRUSTED_PROXY_HOPS` is right. |
| Admin area missing | The account's role is not `ROLE_ADMIN`. Set the admin env variables, or `UPDATE users SET role = 'ROLE_ADMIN' WHERE email = '…';` |
| No sound | Browsers need a click or key press first; check Settings → Sound and the device volume. |

---

## 14. Ideas for later

- Move the refresh token to an `HttpOnly` cookie. This works reliably only when the website and the API share
  one domain (for example `app.example.com` and `api.example.com`); across `vercel.app` and `onrender.com`
  some browsers block such cookies.
- Offline support with a service worker, and end-to-end browser tests.
- Server-measured typing (a server-side referee) to make cheating much harder.
- Multiplayer races and daily challenges.

---

## 15. Author

**Adam** is a developer who built TypeQuest end to end: the Spring Boot API, the MySQL schema, the React
front end, the tests and the free-tier deployment. This project is where he practises writing clear,
secure and well-tested full-stack code.

- GitHub: [@Adam-104](https://github.com/Adam-104)
- LinkedIn: [linkedin.com/in/alamuriadam](https://www.linkedin.com/in/alamuriadam)
- Email: [alamuriadam300@gmail.com](mailto:alamuriadam300@gmail.com)

Found a bug or have an idea? Open an issue on the
[GitHub repository](https://github.com/Adam-104/typequest/issues).

## License

Released under the [MIT License](LICENSE). You may use, copy and change the code, as long as the licence
notice stays with it.

## Changelog

**December 2026: phone games**
- Key Match, Word Builder, Finger Trainer and Quick Fire for phone screens; Ninja is slower on phones; the rule
  banner, previews and small-screen fixes for the five main games.

**December 2026: five different games**
- Word Survival (tower), Space Mission (laser shooter with bosses), Ninja Word Strike (arcs, bombs, chain) and
  Typing Racer (4-car track with nitro) now each have their own mechanics and scene. The shared word engine was
  replaced by per-game rules in `utils/games/` plus a small shared session hook.

**December 2026: backend hardening**
- Sign-up and email change no longer reveal whether an address is registered; the owner is emailed instead.
- Admin audit log (`V4__admin_audit_log.sql`, `GET /api/admin/audit-log`, "Activity" tab in the admin area).

**December 2026: Learn page**
- Streak (lessons count too), weekly goal and weak-keys cards; pages and games now load on demand (first JavaScript
  about 20% smaller); Vitest unit tests run in CI; deploy guide updated for TiDB.
- Search box, "pick up where you left off" card and Recent activity list on the Learn page; lesson progress is
  saved while typing so an unfinished lesson can be continued or restarted; quick jump with `/` or Ctrl+K;
  pause (Space) and sound effects in Spell Snake.

**December 2026: security, accessibility and waiting-time improvements**
- **Spell Snake** waiting game on the loading screen, login and register while the free server wakes up, with a
  "Continue" banner so a player is never thrown out of a game; slowed down and walls wrap around after testing.
- A clearer "server is waking up" message.
- **Security**: Content-Security-Policy and more headers on the site and the API, a daily XP cap (100 games per
  24 hours), Dependabot, and `npm audit` plus a CSP check in CI. Vulnerable `vite` and `react-router` versions
  were updated, which had turned CI red.
- **Accessibility**: skip link, better text contrast, reduced-motion support.
- **Typing window**: the passage shows four lines and slides so the current line stays visible, instead of making
  the learner scroll.
- **Time zones**: game times are shown in the player's own time zone (server times are UTC).

**December 2026: database moved from Aiven to TiDB Cloud**
- Aiven ended its free MySQL plan, so production now runs on TiDB Cloud Starter (MySQL-compatible, TLS on port 4000).
- Existing data was migrated with `mysqldump` and `mysql` (17 users and 92 game results carried over).
- Lock queries (`findByEmailForUpdate`, `findByTokenHashForUpdate` in the refresh-token, password-reset and
  email-token repositories) changed from JPA `PESSIMISTIC_WRITE` to native `SELECT ... FOR UPDATE`, because TiDB
  rejects Hibernate's `for update of <alias>`. Behaviour is the same; method names and services are unchanged.
- `DB_URL`, `DB_USERNAME` and `DB_PASSWORD` on Render now point at TiDB. Docs updated: tech table, configuration,
  database, deploying, troubleshooting and performance notes.

## Performance

- `scripts/api-benchmark.mjs` measures the live API (cold start, login, p50/p95 per endpoint, ten users at once):
  `node scripts/api-benchmark.mjs https://typequest-api.onrender.com you@example.com YourPassword`
  (use a normal player account; the API returns the login token as `token`, and the script reads both names).
- *The figures in this section were measured while the database was on Aiven (Bangalore). The database is now on TiDB Cloud in Singapore; re-run the benchmark for current numbers.*
- First benchmark (free Render plan, database on Aiven): health check about 0.7 s, `/api/lessons` about 2.2 s, login about 2.2 s, ten simultaneous users about 2 requests/sec. Two simple reads costing about 1.4 s more than the health check points at database round-trip latency, and the regions confirmed it: the API ran in Render's Oregon region while the Aiven database is in Bangalore. The fix is to run the API in Render's Singapore region (see "Moving the API to another region" in [DEPLOY-FREE.md](DEPLOY-FREE.md)) and to add the MySQL driver options below.
- After moving the API to Render's Singapore region (next to the Bangalore database): health check about 0.15 s, `/api/lessons` about 0.4 s, leaderboard about 0.16 s, other signed-in reads about 0.3 to 0.4 s, and 20 to 30 requests/sec with ten users at once, with no failures. A read that runs inside a `@Transactional(readOnly = true)` method costs about 0.16 s more than a single query without one (extra begin/commit round trips to the database), which the MySQL driver options below reduce. Adding `useLocalTransactionState=true` (it stops the driver sending a separate `COMMIT` after every read) cut those reads by about 70 to 95 ms each: lesson-progress count 320 to 237 ms, `/api/users/me` 403 to 309 ms, achievements 319 to 233 ms, history 310 to 240 ms, lessons 401 to 319 ms, leaderboard 160 to 113 ms.
- The login rate limit works as designed: a third login within a short time from the same address returns 429.
- Optional `DB_URL` options that cut the number of statements the MySQL driver sends per request (add to the end of `DB_URL` on Render; measured on Aiven, re-check on TiDB): `cacheServerConfiguration=true&elideSetAutoCommits=true&useLocalSessionState=true&alwaysSendSetIsolation=false&readOnlyPropagatesToServer=false&useLocalTransactionState=true`.
- `V4__admin_audit_log.sql` creates `admin_audit_log` (the admin activity history) with an index on the time.
- `V3__performance_indexes.sql` adds indexes for the leaderboard (`users`), the per-player history and chart, and the admin games list (`game_results`).
- The biggest delay is the free Render plan sleeping after about 15 minutes idle; an UptimeRobot ping on `/actuator/health` keeps it awake.