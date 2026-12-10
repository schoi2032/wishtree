# Connect Supabase

The website is hosted at https://schoi2032.github.io/wishtree/. Supabase handles email/password accounts, trees, and wishes. The database starts empty.

## 1. Run the SQL

In Terminal on your Mac:

```sh
cd /Users/shanechoi/wishtree
pbcopy < supabase/setup.sql
```

Open your Supabase project, go to **SQL Editor**, create a new query, paste, and click **Run**. Copy the entire script. It creates only the `wishtree_` tables, policies, and function. It does not create sample trees or accounts.

## 2. Set up login

In Supabase **Authentication → Sign In / Providers**, enable the **Email** provider.

In **Authentication → URL Configuration**:

- Set **Site URL** to `https://schoi2032.github.io/wishtree/`.
- Add `https://schoi2032.github.io/wishtree/` and `https://schoi2032.github.io/wishtree/**` to **Redirect URLs**.
- To test locally, also add `http://127.0.0.1:3000/` and `http://127.0.0.1:3000/**`.

For email confirmation and password resets for visitors outside your Supabase team, configure **custom SMTP**. Supabase's default mail service restricts recipients. For a local test, you can instead disable **Confirm email** in the Email provider settings; newly created accounts can then sign in immediately, but password reset emails still need working email delivery.

## 3. Connect the website

Find your project URL in **Project Settings → Data API** (or the project's **Connect** dialog), and your **publishable key** in **Project Settings → API Keys**. A legacy **anon** key also works. These browser credentials are public and are protected by the SQL's Row Level Security. Never use a service-role or secret key.

Run:

```sh
cd /Users/shanechoi/wishtree
npm run configure
```

Paste the project URL when prompted, press Enter, then paste the publishable key and press Enter. This updates `config.js`. You do not need to install packages, the Supabase CLI, or a database password.

## 4. Publish the configuration

```sh
git add config.js
git commit -m "Connect Wishtree to Supabase"
git push origin main
```

Wait for GitHub's **pages build and deployment** action to finish, then reload https://schoi2032.github.io/wishtree/.

Sign up, confirm your email if enabled, log in, and create your first tree. To check sharing, use a second account to open the tree link and leave a wish. Other signed-in visitors can see the ornament and sender's name, but only its sender and the tree owner can read the message.

For a local preview, run `npm start` and open http://127.0.0.1:3000/. Press Control-C to stop it.

Official references: [API keys](https://supabase.com/docs/guides/getting-started/api-keys), [redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls), [email delivery](https://supabase.com/docs/guides/auth/auth-smtp).
