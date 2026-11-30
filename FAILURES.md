# Known limits

These are limits of this build, not incidents from a production run. The studio in the demo is fictional.

- With no `DATABASE_URL`, data lives in memory and in `data/runtime.json` on that one machine. A host such as Vercel does not keep that file, so a new instance starts from the demo seed again. Set `DATABASE_URL` when the data has to survive a cold start. The browser no longer writes its copy back unless an admin is signed in and the server is still on the demo store.
- With Postgres, the first boot copies the demo portfolio in once. Later edits stay. The dates do not keep sliding forward the way the demo store does on each new process. Run `npm run seed` only on an empty database. It will not refresh an existing one. Restore from Settings deletes projects, reports, and drafts, then loads the demo again. The audit log is kept.
- Rate limits are counted in each server process. Two instances do not share a counter. There is no Redis, because that would be another service to run.
- The content security policy allows inline scripts. Next.js injects them, and this app does not attach a per request nonce. Frames, objects, and foreign connections are blocked.
- The optional Sentry hook posts the error name and message when `SENTRY_DSN` is set. It does not send a stack, breadcrumbs, or session replay. It is not the full Sentry SDK.
- Sign in is one shared admin password and a signed http only cookie. There is no email magic link, because that needs a mail provider. The only roles are viewer and admin. Viewers can read. Admins can change data.
- If `AUTH_SECRET` is missing, the cookie key is derived from `ADMIN_PASSWORD`. Changing the password then signs everyone out.
- Reads of the portfolio, reports, and PDFs stay public even after you set a password, so the demo can still be looked at. Integrations and Settings redirect to sign in when a password is set. Do not treat the public pages as a private archive.
- Google Sheets is read only, through an API key, and the sheet has to be readable by that key. There is no Google sign in. The sheet is fetched when you ask, then cached for about a minute. The call retries once on a network failure or a 429 or 5xx response.
- Gmail creates drafts only, and only when the client id, secret, and refresh token are all set. Creating the draft is not retried, so a timeout cannot file two drafts. There is no send call anywhere in the pipeline, the API, or the n8n workflow.
- CSV import accepts text up to 200 KB and rejects a file that is not CSV like. A missing due date is set fourteen days out and reported as a warning. A missing client address becomes `hello@example.com`.
- Model wording is best effort. A bad reply is discarded and the rules text remains. The model is not allowed to change the status, the decisions, the milestones, or the task list. Those calls retry once.
- The sample history is seeded so the history screens are not empty. The timestamps are earlier than today. The numbers inside those briefs match the project record at seed time.
- Weekly chart points are a smooth series stored on each project. They are not reconstructed from a task log.
- PDF files use standard fonts and a plain layout. The print page in the browser is closer to the on screen brief.
- Notion and Slack are not connected. This product distributes by email draft, and it reads sheets or CSV.
- Currency is pounds. There is no separate workspace per customer.
- The n8n file targets `http://localhost:3000`, ships inactive, and sends `PROJECTHUB_API_KEY` when that variable exists on the n8n host. You point the URL at your own app after import.
