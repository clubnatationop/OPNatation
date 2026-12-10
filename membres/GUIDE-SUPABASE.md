# Connecting the members area to Supabase — step by step

Time needed: about 45 minutes the first time. You need: your Supabase project, the site folder on your
computer (with `membres/` inside it, next to `index.html` and `static/`), and Python.

---

## Step 1 — Get your project's address and public key

1. Open <https://supabase.com/dashboard> and click your project.
2. Click the **Connect** button at the top of the page (or go to **Project Settings → API Keys**).
3. Copy two values:
   - **Project URL**: looks like `https://abcdefghijklmnop.supabase.co`
     (also under **Project Settings → Data API**).
   - **Publishable key**: starts with `sb_publishable_`.
     - If you only see an `anon` key under **Legacy API Keys**, you can click **Create new API keys** — it is safe
       and keeps the old keys working — or just use the `anon` key (starts with `eyJ`). Both work.
   - **Do NOT copy the secret key** (`sb_secret_…` or `service_role`). It bypasses every security rule.
4. Open `membres/config.js` in a text editor (Notepad, VS Code…) and paste them between the quotes:

   ```js
   window.OP_CONFIG = {
     supabaseUrl: "https://abcdefghijklmnop.supabase.co",
     supabaseKey: "sb_publishable_xxxxxxxxxxxxxxxxxxxx",
   };
   ```

   No slash at the end of the URL. Save the file.

> Why the key can be public: it only lets a browser *ask*. The database rules created in step 2 decide what each
> person may read or write. Without logging in, it can't read anything.

---

## Step 2 — Create the database (one paste)

1. Open `membres/supabase/schema.sql` in your text editor.
2. Scroll to the **very bottom**. Replace the placeholders with **your own email and name**:

   ```sql
   values ('olivier@exemple.com', 'Olivier Terio', 'CA', true, '{ca}')
   ```

   Use the **same email as your Supabase account** for now (see step 4 for why).
3. In Supabase, click **SQL Editor** in the left sidebar (icon `>_`), then **New query** (or the **+** tab).
4. Select everything in `schema.sql` (Ctrl + A), copy, paste into the editor.
5. Click **Run** (bottom right, or Ctrl + Enter).
   - If a box warns that the query contains *destructive operations* (it mentions `drop`), click
     **Run this query**. The `drop … if exists` lines only remove older copies of the same rules so the script
     can be re-run safely.
6. Expected result at the bottom: **Success. No rows returned**.

**Check that it worked:**

- **Table Editor** (left sidebar): you should see 7 tables: `announcements`, `channel_members`, `channels`,
  `invitations`, `messages`, `profiles`, `reads`. None should show a red **RLS disabled** / **Unrestricted** tag.
- Click `channels`: two rows, **Général** and **Conseil d'administration**.
- Click `invitations`: one row, your email.
- **Storage** (left sidebar): a bucket named **fichiers**, marked private.

If you made a mistake (wrong email…), fix the file and run it again. It's safe to run several times.

---

## Step 3 — Authentication settings

### 3a. Email login enabled

**Authentication → Sign In / Providers** (sometimes under *Authentication → Configuration*):

- **Email** provider: **Enabled**.
- **Allow new users to sign up**: **ON**.
  This sounds risky but isn't: the database refuses any address that isn't in the `invitations` table, so
  only people you invite can get in.
- *Confirm email*: leave as it is; login links already prove the person owns the address.

### 3b. Allowed addresses

**Authentication → URL Configuration**:

- **Site URL**: `http://localhost:8000/membres/` while testing.
  (Later, when it's online: `https://natationop.com/membres/`.)
- **Redirect URLs** → **Add URL**, add both:
  - `http://localhost:8000/**`
  - `https://natationop.com/**`
- Click **Save**.

If the login link sends you to the wrong page, it's almost always this setting.

---

## Step 4 — First login (you, as administrator)

1. Open a terminal in the **site folder** (the one containing `index.html`, `static/` and `membres/`):
   - Windows: open the folder in File Explorer, click the address bar, type `cmd`, press Enter.
2. Run:

   ```
   python -m http.server 8000
   ```

   (On some PCs it's `py -m http.server 8000`.) Leave that window open.
3. In your browser go to **<http://localhost:8000/membres/>**.
   The yellow **Mode démo** bar must be gone. If it's still there, `config.js` wasn't saved or the browser
   used an old copy: press **Ctrl + F5**.
4. Enter your email → **Recevoir mon lien**.
5. Open the email from Supabase (check spam), click the link **on the same computer**.
6. You land in the members area, logged in, with **Administration** in the menu.

> **Important limitation of the free built-in email sender:** it only delivers to addresses that are members
> of your Supabase organization (your own account email), and only a couple of emails per hour. That's why
> step 2 used your Supabase email. To invite anyone else, do step 5.

---

## Step 5 — Real email sending (needed before inviting anyone)

You plug in an email service through **SMTP**. Two simple choices:

### Option A — Gmail (quickest for testing)

1. Your Google account needs 2-step verification turned on.
2. Go to <https://myaccount.google.com/apppasswords>, create an app password named "Supabase", copy the
   16-character password.
3. In Supabase: **Authentication → Emails → SMTP Settings** → **Enable custom SMTP**:
   - Sender email: your Gmail address
   - Sender name: `Club de natation Opti-Plus`
   - Host: `smtp.gmail.com`
   - Port: `587`
   - Username: your Gmail address
   - Password: the 16-character app password
4. **Save**.

### Option B — Brevo (better for the real launch)

A free transactional-email service. Create an account at brevo.com, verify a sender address (ideally
`administration@natationop.com`), then copy the SMTP host, port, login and key from
*Brevo → SMTP & API → SMTP* into the same Supabase screen.

### Then raise the limit

**Authentication → Rate Limits** → *Rate limit for sending emails*: set it to around **100 per hour** and save.
(After enabling custom SMTP the default is about 30 per hour.)

### French email text (optional)

**Authentication → Emails → Templates → Magic Link**. Change the subject to *Votre lien de connexion — Opti-Plus*
and translate the body. Keep `{{ .ConfirmationURL }}` exactly as it is: it's the link. If the editor is locked
on your free plan, skip this; the default English email works.

---

## Step 6 — Test with a second person

1. In the members area: **Administration → Inviter un membre**. Use a second email you own (a Gmail, your
   partner's…). Role **Parent**, no private channels. **Envoyer l'invitation**.
2. It appears under **Invitations en attente**.
3. Open a **private / incognito window** (Ctrl + Shift + N), go to `http://localhost:8000/membres/`. Click the
   link received in the second mailbox. (Or simply enter that address on the login page.)
4. You are now logged in as a parent in that window. Check:
   - No **Conseil d'administration** channel, no **Administration** menu, no form to publish an announcement.
   - Post a message in **Général**: it appears in your admin window without reloading.
5. Back in the admin window, under **Administration**, tick the **Conseil d'administration** box on that
   person's row: refresh the parent window — the channel now appears.

---

## Updates

When a new feature needs database changes, it comes with a `supabase/migration-…sql` file. Run it once like
step 2 (SQL Editor → New query → paste → Run). It's safe to run again.

- `migration-2-dossiers.sql`: file explorer with folders (Fichiers tab).

## Step 7 — Putting it online (when the board says yes)

1. Copy the `membres/` folder (with your filled `config.js`) and the `.github/` folder into the repo, commit.
2. In Supabase **URL Configuration**: set **Site URL** to `https://natationop.com/membres/`.
3. Keep the project awake (free projects pause after a week without activity, e.g. in summer):
   GitHub → the repo → **Settings → Secrets and variables → Actions → Variables** tab → **New repository
   variable**, add `SUPABASE_URL` and `SUPABASE_KEY` (the publishable key). Then **Actions** →
   *Garder Supabase éveillé* → **Run workflow** once to test: it should turn green.
4. Add a link to the members area in the site menu (I can do that).
5. Update the privacy policy (Loi 25) before inviting families.

---

## Troubleshooting

| What you see | Cause and fix |
|---|---|
| Yellow "Mode démo" bar still shows | `config.js` is empty or not saved, or the browser cached it: Ctrl + F5. |
| « Cette adresse n'a pas été invitée par le club. » | That email isn't in `invitations`. Check the spelling in Table Editor → invitations. |
| No email arrives | Check spam. Without custom SMTP (step 5), only your Supabase account email receives anything. **Authentication → Logs** shows the error. |
| « Trop de demandes de connexion » / rate limit | Too many emails in the hour. Wait, or raise the limit (step 5). |
| Link opens but you're not logged in, or goes to localhost:3000 | Redirect URLs not set (step 3b). The link must be opened in the same browser as the site. |
| Logged in, but the page says error / empty | Re-run `schema.sql` (step 2); look at the browser console (F12 → Console) and send me the red message. |
| "Invalid API key" | You copied the wrong value (e.g. the URL into the key), or extra spaces. Re-copy with the copy button. |
| You need to make yourself admin again | Table Editor → `profiles` → your row → set `admin` to `true`. |
| Project is "Paused" | Dashboard → **Restore project**. Then set up step 7.3. |
