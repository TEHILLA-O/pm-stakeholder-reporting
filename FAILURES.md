# Known limits

These are limits of this build, not incidents from a production run. The studio in the demo is fictional.

- There is no database. New reports live in memory on the server and in `data/runtime.json` on a single machine. On Vercel that file does not survive a new instance. The browser keeps a copy and sends it back on the next visit, so one person's history follows their browser. Two people do not share a live history.
- The sample history (Civic Ledger and Orchard Pay) is seeded so the history screens are not empty. The timestamps are earlier than today. The numbers inside those briefs match the current project record, not a frozen picture from the day they pretend to have been written.
- Weekly chart points are a smooth series stored on each project. They are not reconstructed from a task log.
- PDF files use standard fonts and a plain layout. The print page in the browser is closer to the on screen brief. The pound sign is supported. A round bullet is not, so lists use a middle dot.
- Google Sheets is read only, through an API key, and the sheet has to be readable by that key. There is no Google sign in. The sheet is fetched when you ask, then cached for about a minute.
- CSV import understands the columns documented on the Integrations page. A missing due date is set fourteen days out and reported as a warning. A missing client address becomes `hello@example.com` and is also reported.
- Imported projects are added beside the demo set. They do not replace it.
- Gmail creates drafts only, and only when the client id, secret, and refresh token are all set. Otherwise the draft is stored in the app. There is no send call anywhere in the pipeline, the API, or the n8n workflow.
- The API is open. Do not put it on a public host together with a live Gmail refresh token.
- Model wording is best effort. A bad reply is discarded and the rules text remains. The model is not allowed to change the status, the decisions, the milestones, or the task list.
- Notion and Slack are not connected. This product distributes by email draft, and it reads sheets or CSV.
- Currency is pounds. There is no sign in and no separate workspace per customer.
- The n8n file targets `http://localhost:3000` and ships inactive. You point it at your own URL after import.
