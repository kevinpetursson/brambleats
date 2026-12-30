# Brambleats initial setup

Local first pass notes. Do not create live projects, buy the domain, or deploy unless you decide to later.

## Names to use later

| Place | Name |
| --- | --- |
| Product | Brambleats |
| Spoken form | bramble eats |
| Intended domain | brambleats.ca |
| Optional extra domain | brambleeats.ca |
| Git repo | brambleats |
| Vercel project | brambleats |
| Supabase project | brambleats |
| Storage bucket | recipe-photos |

This public-web name screen is not legal trademark clearance.

## Local Git

The repo lives in this folder. Day-to-day:

```bash
git status
git add .
git commit -m "Describe why the change exists"
```

Do not add a remote or push unless asked.

## Local app

```bash
npm install
copy .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). With blank Supabase keys, the app runs in labeled demo mode.

Demo accounts, all using any password in demo mode:

- `cook@demo.brambleats.ca` — Member
- `reviewer@demo.brambleats.ca` — Helper, Recipe reviewer only
- `moderator@demo.brambleats.ca` — Helper, Community moderator only
- `steward@demo.brambleats.ca` — Helper, Store steward only
- `support@demo.brambleats.ca` — Helper, Support helper only
- `lead@demo.brambleats.ca` — Lead
- `admin@demo.brambleats.ca` — Admin
- `owner@demo.brambleats.ca` — Owner

Staff permissions are listed in [ROLES.md](ROLES.md).

## Supabase, later

1. Create a project named `brambleats`.
2. Copy the project URL and publishable key into `.env.local` as `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
3. Keep `SUPABASE_SERVICE_ROLE_KEY` server-only.
4. Run the SQL in `supabase/migrations`, then `supabase/seed.sql`.
5. Turn on Email auth. Add Google later with the Google client ID and secret in Supabase Auth providers.
6. Leave Apple as a later provider slot.
7. Create a public Storage bucket named `recipe-photos` for recipe images.
8. Set custom SMTP before real invite or reset mail.

## First Owner, later

After the first real sign-up, assign Owner in SQL. Keep Owner to one or two people.

```sql
insert into staff_roles (user_id, level)
values ('USER_UUID_HERE', 'owner');
```

Replace `USER_UUID_HERE` with the Auth user id.

## Vercel, later

1. Create a Vercel project named `brambleats`.
2. Add the same env vars. Keep the service-role key server-only.
3. Point the project at this Git repo when a remote exists.
4. Add `brambleats.ca` only after the domain is registered.

## Domain, later

Register `brambleats.ca`. Optionally also register `brambleeats.ca`. Point DNS at Vercel after the project exists.

## Future apps and sign-in

- Android first, then Apple native apps, using the versioned JSON API under `/api/v1`.
- Add Apple sign-in after email and Google are working.
