# Deploy TypeQuest for free

Frontend on Vercel, backend on Render, a free MySQL-compatible database on TiDB Cloud (the live site uses it). No domain and no credit card.
You get addresses like `https://typequest.vercel.app` with HTTPS included.

**Free-tier trade-offs (read once):**
- Render's free service sleeps after 15 minutes without visitors. The first request
  after that takes 30 to 60 seconds. Everything works; it is only slow once.
- It has 512 MB of memory. The Dockerfile is tuned for that, but a busy day could still
  run it out of memory. If that happens often, that is the moment to pay for a bigger plan.
- TiDB Cloud Starter has a free usage quota and may pause a cluster that is not used for a while.
  The first request after a pause is slow; if the cluster says it is paused, resume it from its dashboard.
  (Aiven, used earlier, ended its free MySQL plan in December 2026.)
- Free plans change. Check each site's current limits before you rely on them.

## 1. Push the code to GitHub
Your repo is `Adam-104/typequest`. Commit and push the project, with `frontend/` inside it.
Never commit a real `.env` file.

## 2. Database (TiDB Cloud Starter)
1. Sign up at tidbcloud.com and create a **Starter** cluster. Pick the region closest to your Render
   region (Singapore for `typequest-api-sg`).
2. Open **Connect**, generate a password, and note the **Host**, **Port** (4000), **User** and **Password**.
   TiDB usernames carry a prefix, for example `abc123.root`. Use the full name.
3. Create the empty database once: `CREATE DATABASE typequest;` (SQL Editor in the TiDB console, or any MySQL client).
4. Your `DB_URL` is:
   `jdbc:mysql://HOST:4000/typequest?sslMode=VERIFY_IDENTITY`
   (Use the host from the Connect dialog. Do not paste a `mysql://` URI; Java cannot read it and the app will
   fail to start.) `DB_USERNAME` is the full prefixed user and `DB_PASSWORD` the password.
5. Flyway creates the tables on the first start. Moving existing data from another MySQL is described in
   section 4 of the README ("Moving a database").

## 3. Email (Brevo, free 300 emails a day)
1. Sign up at brevo.com and verify your own email address as the sender (Senders & IP).
2. **Important: Render's free plan blocks the SMTP ports (25, 465, 587), so SMTP mail times out there.**
   Use Brevo's HTTP API instead: SMTP & API → **API keys → Generate a new API key**. Copy it (it starts with
   `xkeysib-`) and set `BREVO_API_KEY` in Render. `MAIL_FROM` = your verified sender address.
   `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME` and `MAIL_PASSWORD` are then not needed.
3. Locally (or on a paid host) you can leave `BREVO_API_KEY` empty and use SMTP (`MAIL_*`) as before.

## 4. Backend (Render)
1. Sign up at render.com with GitHub. **New → Blueprint**, pick the repo
   (it reads `render.yaml`). Or **New → Web Service → Docker → Free**.
2. Fill the values it asks for:
   - `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` from step 2
   - `BREVO_API_KEY` and `MAIL_FROM` from step 3
   - `TYPEQUEST_ADMIN_EMAIL` and `TYPEQUEST_ADMIN_PASSWORD` (12+ characters): your admin login
   - `TYPEQUEST_CORS_ALLOWED_ORIGINS`, `PASSWORD_RESET_BASE_URL`,
     `EMAIL_VERIFICATION_BASE_URL`: leave a placeholder for now, set them in step 6.
3. Deploy. The first build takes several minutes.
   Your API address is shown at the top, like `https://typequest-api.onrender.com`.
   Check `https://typequest-api.onrender.com/actuator/health`. It should say `UP`.

## 5. Frontend (Vercel)
1. Sign up at vercel.com with GitHub. **Add New → Project**, pick the repo.
2. Set **Root Directory** to `frontend`. The framework is Vite.
3. Environment variables:
   - `VITE_API_BASE_URL` = your Render address (no slash at the end)
   - `VITE_CONTACT_EMAIL` = an email people can write to (shown on the privacy page)
4. Deploy. You get `https://something.vercel.app`.

## 6. Connect them
Back in Render, set (use your real Vercel address):
- `TYPEQUEST_CORS_ALLOWED_ORIGINS` = `https://something.vercel.app`
- `PASSWORD_RESET_BASE_URL` = `https://something.vercel.app/reset-password`
- `EMAIL_VERIFICATION_BASE_URL` = `https://something.vercel.app/verify-email`

Save; Render redeploys.

## 7. Check it
Open the Vercel address: register, confirm the email, play a game, log out and in again,
then log in with the admin email and open `/admin`.

## Keeping it awake (optional)
A free monitor such as UptimeRobot can open `/actuator/health` every 5 minutes so the
first visitor does not wait. Render's 750 free hours a month cover one service running all month.
This project does not use one: the pings would use up the free hours, and the waiting-screen game (Spell Snake)
makes the one slow start bearable.

## Later
When you have a domain, add it in Vercel and Render, then update the three URLs in step 6.

## Troubleshooting

**"Failed to fetch" and a CORS error in the browser console.**
The backend only accepts the website addresses listed in `TYPEQUEST_CORS_ALLOWED_ORIGINS`.
Vercel gives every deployment its own address (like `typequest-abc123-yourname.vercel.app`) on top
of your main address. List the main one, and a pattern for the others:

```
https://typequest-xxxx.vercel.app,https://typequest-*-yourname.vercel.app
```

(`*` matches any text, so each new deployment is accepted.) Save in Render and wait for the redeploy.

**Friends are asked to log in to Vercel.**
That is Vercel's *Deployment Protection*, and it applies to the deployment-specific addresses.
Share your **production domain** instead: Vercel → your project → Settings → Domains.
If it is still protected, turn off *Vercel Authentication* in Settings → Deployment Protection.

**The app is very slow the first time.**
Free Render services sleep after 15 minutes. The site wakes the server as soon as someone opens it (one request
to `/actuator/health`), and while the server starts the loading, login and register screens show a "waking up"
notice with a small game (Spell Snake) to play. A monitor that pings the API every few minutes would avoid the
wait, but it uses up your free Render hours, so this project does not use one.
Tables are managed by Flyway (`src/main/resources/db/migration`). The first deploy with Flyway marks your existing
database as version 1 without changing it. Once the app has started successfully with that deploy, set
`JPA_DDL_AUTO` to `validate` in Render (Environment) and redeploy: Hibernate then only checks the tables.
If validate ever refuses to start, the log names the column that differs from the code.

**Never share a database URI or password.** If one appears in a log or a chat, reset the password in TiDB Cloud (Connect) and update `DB_PASSWORD` on Render.

## Moving the API to another region (Singapore)

Why: the original database was in Bangalore. An API in Oregon pays about a quarter of a second for every database round trip, so a simple page took over 2 seconds in the first benchmark. Singapore is the closest Render region to the database (TiDB Cloud runs in Singapore too). Render cannot move an existing service, so you create a second one and switch over. Do not change `region` in `render.yaml` for the existing service.

1. Render: **New +**, **Web Service**, pick `Adam-104/typequest`. Name `typequest-api-sg`, **Region: Singapore**, Runtime **Docker**, Instance type **Free**, Health Check Path `/actuator/health`.
2. **Environment**: copy every variable from the old `typequest-api` service (same names, same values). Keep the same `TYPEQUEST_JWT_SECRET` so signed-in players stay signed in. Set `JPA_DDL_AUTO` to `validate`. Optionally add these to the end of `DB_URL`, joined with `&`:
   `cacheServerConfiguration=true&elideSetAutoCommits=true&useLocalSessionState=true&alwaysSendSetIsolation=false&readOnlyPropagatesToServer=false&useLocalTransactionState=true`
3. Wait for the deploy, then open `https://<new-address>/actuator/health`. It should say `UP`.
4. Measure it before switching:
   `node scripts/api-benchmark.mjs https://<new-address> you@example.com YourPassword`
   Compare with the Oregon numbers. `/api/lessons` should be much faster.
5. Switch the frontend: in Vercel set `VITE_API_BASE_URL` to the new address (no slash at the end), then **Redeploy** (the value is baked in at build time). `TYPEQUEST_CORS_ALLOWED_ORIGINS`, `PASSWORD_RESET_BASE_URL` and `EMAIL_VERIFICATION_BASE_URL` point at the website, so they do not change.
6. When the site works on the new API, suspend or delete the old `typequest-api` service.

Free hours: Render gives the free plan about 750 instance hours a month for the whole workspace. Two services kept awake at the same time would use them twice as fast, so do not keep both awake. Suspend the old one soon after the switch.

