# Golden Bloom

A little garden of kind words. Leave a kind note, take one when you need it.

**Visit it at [goldenbloom.vercel.app](https://goldenbloom.vercel.app)**

Golden Bloom is a body-positivity and self-love website made for a class project. Classmates (and anyone they share it with) can write kind notes to each other, to strangers, or to the person in the mirror.

## What you can do

- **Read** notes in six corners of the garden: Confidence Boost, Bad Day Comfort, Body Love Letters, You Are Not Alone, Mirror Talk and From Me To You. Notes in From Me To You are always anonymous.
- **Open the mailbox** on the home page for a random kind note, as many times as you like.
- **Give hearts and share.** The notes with the most hearts and shares climb into Most Loved.
- **Join** with a first name, a last name, an age, a gender and a password. No email. Log in on any device with your first name, last name and password; the browser remembers you. Signed notes show "Sarah M." (first name and the first letter of the last name).
- **Report** a note that hurts. After three reports it is hidden until a moderator looks at it.

## Keeping it kind

- A kind-words filter (English and French) blocks insults, slurs and body-shaming words, including sneaky spellings.
- Some words, like "ugly", can be kind ("you're not ugly at all"). Notes that use them ask the writer to check, then wait for a moderator.
- Links, emails, phone numbers and @usernames are refused, so nobody can be found through a note.
- Gentle limits stop anyone from flooding the garden with notes, hearts, reports or sign-ups.
- Passwords are stored hashed (bcrypt), never in clear. Wrong guesses are limited per name and per network.
- Age, gender and last name are never shown in full. Leaving the garden removes your notes and hearts and erases your name.

## How it is built

- **Site:** React, TypeScript and Vite, with no UI framework. Fonts: Fraunces, Onest and Shantell Sans (all open source, served from the site itself).
- **Drawings:** every flower, the spiral logo and the icons are drawn with code in `scripts/art`. Run `npm run art` to redraw the SVGs, or `npm run art -- --png` to also redraw the app icons and the link preview picture (needs Chromium).
- **Database:** [Neon](https://neon.com) (Postgres, in Frankfurt), reached through its Data API. The tables live in a private schema that the site cannot read directly; the site only calls the functions in `supabase/migrations` (the folder kept its old name), which check every request. The site uses a short-lived anonymous token, so there is no secret in the code.
- **Hosting:** [Vercel](https://vercel.com), connected to this repository: every push to `main` goes live a minute later. Settings are in `vercel.json`.

## Working on it

```sh
npm ci
npm run dev
```

The dev server uses the real garden by default, so anything you post there is real. To use another database, set `VITE_NEON_HOST` (the Neon endpoint host).

### Tests

| Command | What it checks |
| --- | --- |
| `npm run lint` | Code style and common mistakes |
| `npm test` | Unit tests (dates, links, categories) |
| `npm run build` | Types, and that the site builds |
| `npm run test:db` | The database API, on a local copy of the database |
| `npm run test:e2e` | The site in a real browser (start `npm run dev` first, or set `BASE_URL`) |

The database and browser tests need a local Postgres 16 on port 54322 and a [PostgREST](https://postgrest.org) binary. GitHub Actions sets all of that up and runs every test on each push (see `.github/workflows/ci.yml`). The browser tests that write (joining, planting notes, moderating) only run when `E2E_WRITE=1` is set, so they never touch the real garden.

To check the live site without changing anything:

```sh
BASE_URL=https://goldenbloom.vercel.app node --test e2e/smoke.test.mjs
```

Or from GitHub: **Actions → Live site check → Run workflow** (leave the address empty to test the current code against the real database).

## Looking after the garden

Moderators unlock their tools in **Me → Settings** with the moderator code. If someone forgets their password, a moderator types their name in the **Locked out?** card at the bottom of the moderation page and gets a temporary password to give them. Things only the database owner can do, in the Neon SQL editor:

```sql
-- change the moderator code
select private.set_moderator_passcode('a new secret code');

-- add a word to the filter ('block' refuses the note, 'review' asks the writer and a moderator to check)
insert into private.banned_terms (term, severity, whole_word) values ('word', 'block', true);

-- take a note down by hand
update private.notes set status = 'removed' where id = '…';
```

## Thanks

To Béatrice, Victoria, Sara, Nour, Isaac and Lyana for the very first notes in the garden.
