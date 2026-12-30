# Brambleats

Mobile-first meal planning and grocery lists. Spoken form: bramble eats. Intended domain: brambleats.ca.

This first pass runs locally. See [INITIAL_SETUP.md](INITIAL_SETUP.md) for names, env vars, and later Vercel or Supabase steps. Staff permissions are in [ROLES.md](ROLES.md).

## Run locally

```bash
npm install
copy .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Blank Supabase keys start labeled demo mode.

## What works in this pass

- Short first-run setup
- 1–31 day meal plans, decline with a reason, and replacements
- Grocery lists with quantities, pantry subtraction, package rounding, check-off, and print
- Recipe pages, ratings, user recipe submission, and scoped staff review queues

## License

Brambleats is free software under the GNU Affero General Public License v3.0.
See [LICENSE](LICENSE). Anyone who runs a modified copy as a network service
must offer that modified source to its users.
