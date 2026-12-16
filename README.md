# Session Demo Builder

A minimal black & white Next.js app for building and exporting `session-demo-backup` chat zips
(the same format as `session-demo-chats.zip`: `backup.json` + `media/` + `avatars/`).

## Run

```bash
npm install
npm run dev     # http://localhost:3000
# or production:
npm run build && npm run start
```

## Use

- **Chats tab** — pick a chat in the sidebar; `+ Chat` creates one, `✕` deletes it.
- **Messages** — `+ Incoming` / `+ Outgoing` adds a message; click any bubble to edit it:
  direction, kind (text / media / call), body, timestamp, read state, read receipts,
  deleted flag, call type + duration, and attachments (image / voice note / PDF with
  file name, caption, dimensions, voice-note duration; source = built-in sample, your own
  uploaded file, or a CDN URL reference).
- **Contacts tab** — add/delete contacts, edit name, nickname, approved / approved me,
  avatar (initials, uploaded image, or URL).
- **Topbar** — set the `exportedAt` timestamp, then **Download zip** builds
  `session-demo-chats.zip` server-side and downloads it.
- Work is auto-saved to browser localStorage.

## Layout of the code

```
app/page.js             main UI (state, tabs, export button)
app/api/export/route.js POST /api/export -> zip
components/             ChatPanel, MessageEditor, ContactsPage, atoms
lib/model.js            shared browser-safe data model + seed data
lib/exporter.js         server zip builder (adm-zip)
data/templates.js       built-in sample media bytes (png / m4a / pdf)
```
