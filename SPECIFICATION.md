# Kudos System — Specification

> A lightweight internal web app that lets teammates recognise each other's good work, with a public feed, full moderation controls, and role-based access for admins.

---

## 1. What is Kudos

The idea with the app is simple: give people a quick, friendly way to shout out a colleague. But as we worked through it, the scope grew naturally — we added character limits so messages stay meaningful, a login system so kudos are tied to real people, and a full moderation layer so admins can keep things healthy without deleting records permanently.

Here's everything that made it into the app, in plain terms.

---

## 2. User Stories

### For everyone (logged-in users)

1. **Give kudos** — Pick a colleague from a dropdown, write them a message of appreciation (up to 500 characters), choose a reaction emoji, and hit send. It goes straight into the database and appears on the feed immediately.

2. **See the feed** — The main dashboard shows a live, reverse-chronological feed of all visible kudos — who sent it, who received it, the message, the emoji, and how long ago it was posted.

3. **Character limit with feedback** — As you type, a progress bar fills up and turns amber within 50 characters of the limit, then red at 500. Pasted text that's too long gets trimmed automatically with a note on how many characters were cut. An empty message blocks submission entirely.

4. **Log in or create an account** — New users register with a name, work email, and password (min. 6 characters). Returning users sign in with their email and password. Sessions survive page reloads.

### For admins only

5. **Hide a kudos** — If a message is spam, repetitive, or inappropriate, an admin can hide it. It vanishes from the public feed but stays in the database with a full audit record attached. This is fully reversible.

6. **Delete a kudos permanently** — For serious cases, admins can soft-delete a record. It gets a deletion timestamp and disappears from all views, but the data is never actually removed — it stays in the database for audit.

7. **Restore a hidden kudos** — Hidden kudos can be flipped back to visible with one click, which also clears the moderation metadata that was written when it was hidden.

8. **Filter and search the mod panel** — Admins can cut the full kudos list down by status (All, Visible, Hidden, or Deleted) and search by recipient name, sender name, or message content.

9. **View all registered users** — A dedicated Users tab shows every registered account with their role, when they joined, and when they last logged in.

---

## 3. Acceptance Criteria

### Kudos submission

- Recipient must be chosen from the registered user list — sending to yourself isn't allowed
- An empty message blocks submission and shows a clear inline error
- Anything over 500 characters is hard-capped, paste overflow is trimmed automatically, and the user is told how many characters were removed
- After a successful send, the kudos appears at the top of the feed immediately and a confirmation banner confirms it was stored

### Public feed

- Only kudos marked as visible and not deleted appear here
- Always sorted newest first
- Each card shows the recipient's avatar and name, who sent it, a relative timestamp, the message, and the emoji

### Authentication

- Email must be a valid address format
- Passwords must be at least 6 characters at registration
- Wrong credentials surface a plain-language error message
- Duplicate emails on registration are caught and rejected
- Sessions persist on page reload; logging out clears them completely

### Moderation

- The mod panel is invisible to regular users — only admins can see or reach it
- Every Hide or Delete action requires a reason to be selected before it goes through
- An optional free-text note can be added for extra context
- Every action is logged with who did it, when, which reason they chose, and any note they left
- Soft-deleted records are never actually erased — they just carry a deletion timestamp

---

## 4. Database Schema

Two tables power the whole app — one for people, one for kudos.

### The users table

Each row is one registered person.

- **id** — Auto-generated unique identifier.
- **name** — Their full display name, shown throughout the app.
- **email** — Their work email, used to log in. Has to be unique across the whole system.
- **password_hash** — In production this is a bcrypt hash; in the demo it's stored as plaintext for simplicity.
- **role** — Either `user` or `admin`, with a database-level CHECK constraint so nothing else can sneak in.
- **created_at** — Set automatically the moment they register.
- **last_login** — Refreshed on every successful sign-in so admins can see who's been active recently.

### The kudos table

Each row is a single kudos post, with all the info needed to show it, moderate it, and audit what happened to it.

- **id** — Auto-generated unique identifier.
- **to** — The recipient's name.
- **from** — The sender's name.
- **from_id** — A link back to the sender's user record.
- **message** — The appreciation message itself. Cannot be blank and cannot exceed 500 characters — enforced both in the UI and by a database CHECK constraint.
- **emoji** — The reaction emoji the sender picked.
- **created_at** — When it was submitted.
- **is_visible** — True by default. Flipped to false when an admin hides it, which removes it from the public feed.
- **moderated_by** — Name of the admin who actioned this, if anyone has.
- **moderated_at** — Exact timestamp of that action.
- **moderation_reason** — The reason selected from the predefined list.
- **moderation_note** — Any free-text note the admin added.
- **deleted_at** — Empty means the record is alive. A timestamp here means it's been soft-deleted.

### Key SQL queries

```sql
-- Public feed — what regular users see
SELECT * FROM kudos
WHERE is_visible = TRUE AND deleted_at IS NULL
ORDER BY created_at DESC;

-- Hide a kudos
UPDATE kudos
SET is_visible = FALSE,
    moderated_by = :admin_name,
    moderated_at = now(),
    moderation_reason = :reason,
    moderation_note = :note
WHERE id = :id;

-- Soft-delete a kudos
UPDATE kudos
SET deleted_at = now(),
    is_visible = FALSE,
    moderated_by = :admin_name,
    moderated_at = now(),
    moderation_reason = :reason,
    moderation_note = :note
WHERE id = :id;

-- Restore a hidden kudos
UPDATE kudos
SET is_visible = TRUE,
    moderated_by = NULL,
    moderated_at = NULL,
    moderation_reason = NULL,
    moderation_note = NULL
WHERE id = :id AND deleted_at IS NULL;
```

---

## 5. API Endpoints

### Authentication

- `POST /auth/login` — Takes an email and password, returns the user record and a session token if the credentials match.
- `POST /auth/register` — Takes a name, email, and password. Creates a new account with the `user` role by default.
- `POST /auth/logout` — Signs the current user out and clears their session.

### Kudos

- `GET /kudos` — Open to all logged-in users. Returns every visible, non-deleted kudos in reverse chronological order. Powers the public feed.
- `POST /kudos` — For logged-in users. Validates the message (non-empty, 500 chars max) then writes the record to the database.
- `GET /kudos/all` — Admin only. Returns everything — visible, hidden, and deleted — for the moderation panel.
- `PATCH /kudos/:id/hide` — Admin only. Sets `is_visible` to false and writes the moderation metadata.
- `PATCH /kudos/:id/restore` — Admin only. Sets `is_visible` back to true and clears the moderation fields.
- `DELETE /kudos/:id` — Admin only. Soft-deletes by writing a timestamp to `deleted_at` alongside the moderation metadata.

### Users

- `GET /users` — Admin only. Returns all registered users with their role, join date, and last login timestamp.

---

## 6. Frontend Components

```
App
├── AuthScreen                  Login + Register with tab toggle, demo credentials
│   └── Field                   Reusable label + error wrapper
│
├── Navbar                      Logo, Feed / Mod nav buttons, session pill, logout
│
├── Feed View (users & admins)
│   ├── KudosCard               Single kudos — avatar, names, timestamp, message, emoji
│   ├── GiveKudosForm           Recipient dropdown, 500-char textarea with progress bar,
│   │                           emoji picker, submit with validation
│   └── Stats Bar               Total kudos and visible count
│
├── Moderation Panel (admin only)
│   ├── Stats Row               Total / Visible / Hidden / Deleted counts
│   ├── Filter Bar              Status filter tabs and search input
│   ├── ModRow                  Full kudos row with audit strip, status badge, action buttons
│   ├── ModModal                Confirm modal — reason dropdown, optional note, action button
│   ├── DB Schema               Collapsible block with the full SQL schema for reference
│   └── UserTable               Registered user list; stacked cards on mobile, full layout on desktop
│
└── Shared Atoms
    ├── Avatar                  Initials circle with a consistent colour derived from the name
    ├── Pill                    Coloured status badge — green, amber, red, blue, or gray
    ├── Btn                     Unified button component with a named variant system
    └── Field                   Label + input wrapper with inline error and hint support
```

### How it responds to different screen sizes

A `useWidth` hook watches the browser width in real time and adjusts the layout whenever it crosses the 640px breakpoint.

On mobile, the feed becomes a single column, the Give Kudos form hides behind a toggle button, stats drop into a 2-column grid, the user list turns into stacked cards rather than a table, and the navbar slims down to fit smaller screens.

On desktop, the feed and the Give Kudos form sit side by side with the form in a sticky sidebar, the user list becomes a proper table, and the navbar shows full text labels.

---

## 7. What We Built — Step by Step

Here's the order things came together across this build:

1. **Core kudos feed** — The starting point: a public feed of kudos cards and a form to send one. Included a colleague dropdown, a message field, an emoji picker, and a live stats counter.

2. **Moderation panel** — An admin-only view for hiding, restoring, and permanently deleting kudos. Every action requires a reason, goes through a confirmation modal, and writes a full audit record to the database. Admins can also filter by status and search across the whole list.

3. **Message validation** — The kudos form got stricter: a 500-character hard cap, a live colour-coded progress bar, automatic trimming of pasted overflow, and a block on empty submissions. The same rules are baked into the database as a CHECK constraint so nothing bypasses the UI.

4. **Login and registration** — A full auth screen with Sign in and Create account tabs, email and password validation, role-based access, persistent sessions, and a demo credentials panel so anyone can quickly try both user and admin accounts.

5. **Responsive layout** — The whole app was adapted for any screen size using a live width hook. Mobile gets a condensed, touch-friendly layout. Desktop gets the wider two-column view with a sticky sidebar form and full-width tables.

---

## 8. Moderation Reasons

When hiding or deleting a kudos, admins must pick one of these reasons:

- Inappropriate content
- Spam
- Repetitive
- Off-topic
- Harassment
- Other

---

## 9. Who Can Do What

**Regular users** can view the public feed and send kudos to colleagues. The moderation panel doesn't exist for them — they can't see it or navigate to it.

**Admins** can do everything a regular user can, and on top of that they can access the moderation panel to hide, restore, or delete kudos with a full audit trail on every action. They can also browse the complete list of registered users along with each person's role and recent activity.

---

*Last updated: May 2026*
