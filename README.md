# Wishtree

A static GitHub Pages website with Supabase email/password login, one personal tree per account, signed ornaments, shareable tree links, and private wish messages. No sample trees or accounts. No OpenAI hosting, Sites integration, or server runtime.

## 1. Create the database

On your Mac, copy the SQL to your clipboard:

```sh
cd /Users/shanechoi/wishtree
pbcopy < supabase/setup.sql
```

Open your Supabase project, select **SQL Editor → New query**, paste, and click **Run**. Use the whole file, including `begin` and `commit`. It can safely be run again on the schema it creates. It only touches tables and functions prefixed `wishtree_`.

The schema enables Row Level Security on every table. Only logged-in users can browse trees or write. Tree ownership and wish authorship come from the authenticated user. Each person can leave one wish on each other person's tree. Names and ornaments are visible to logged-in visitors; message text is visible only to the sender and recipient. Either can remove a wish.

## 2. Configure Supabase Auth

In **Authentication → Sign In / Providers**, enable **Email**. Keep email confirmation enabled if you want users to verify their email addresses. For a public launch, configure your own email SMTP provider in Supabase so signup/reset email delivery is available to your visitors.

In **Authentication → URL Configuration**, set:

- **Site URL:** `https://schoi2032.github.io/wishtree/`
- **Redirect URLs:** `https://schoi2032.github.io/wishtree/`, `https://schoi2032.github.io/wishtree/**`, and `http://127.0.0.1:3000/**` for local testing.

## 3. Connect your project

Find your project URL in **Project Settings → Data API**, and your **publishable key** in **Project Settings → API Keys** (a legacy `anon` key also works). These two values are designed to be public. Never use a `service_role`, `sb_secret_`, database password, or personal access token.

Run:

```sh
cd /Users/shanechoi/wishtree
npm run configure
npm start
```

The configure command asks for the project URL and publishable key and writes `config.js`. No installation or build is needed. Open `http://127.0.0.1:3000`, sign up, confirm your email if enabled, and log in. The grove starts empty; create your tree when you're ready. Stop the preview with Control-C.

## 4. Publish the connection

```sh
git add config.js
git commit -m "Connect Wishtree to Supabase"
git push origin main
```

GitHub Pages serves the repository root from the `main` branch. If needed, enable it in **GitHub repository → Settings → Pages → Deploy from a branch → main → / (root) → Save**. Wait for the `pages build and deployment` run to finish.

Your website: **https://schoi2032.github.io/wishtree/**

Tree URLs use hash routes so direct shared links work on GitHub Pages without rewrite rules. Supabase's browser SDK loads from esm.sh; fonts load from Google Fonts. Core landing-page content works without either external service. Live login and database writes require a configured Supabase project.

## Checks

```sh
npm run check
```

Before sharing broadly, test with two separate confirmed accounts: one creates a tree, the other opens its link and sends a wish. Check that a third account can see the ornament but cannot read its message. Confirm logged-out requests cannot read or insert database rows. These live checks require your Supabase configuration and the SQL above.
