# TunRW Aachen website

A static site for GitHub Pages. Logins, posts and the team page run on Supabase (free plan).

## Setup (about 15 minutes)

1. **Create the project.** Go to supabase.com, sign up, click New project. Pick any name and a strong database password.
2. **Run the setup script.** In Supabase open SQL Editor, click New query, paste all of `supabase-setup.sql`, click Run.
   - The account that signs up with `info.tunrw@gmail.com` becomes admin. Change that email in the script first if you will use another one.
3. **Keep email confirmation on.** Authentication > Providers > Email: "Confirm email" stays enabled. This stops anyone taking the admin email.
4. **Add your site address.** Authentication > URL Configuration: set Site URL to your GitHub Pages address, for example `https://yourname.github.io/yourrepo/`.
5. **Connect the site.** Already done for the TunRW project in `config.js`. Never put a secret key there.
6. **Upload to GitHub.** Put every file and the `assets` folder in your repo. In the repo go to Settings > Pages, choose the main branch and the root folder, save.
7. **Create your admin account.** On the live site click Create account, use the admin email, confirm the email, then log in. You now see the post forms and a Members page.

## Daily use

- **Post events, photos, videos:** Home page, "Post an update". Videos can be up to 50 MB on the free plan.
- **Nawarni episodes:** Nawarni page, "Add an episode", with a YouTube link and a preview picture.
- **Team meetings and info:** Team page, "Add a meeting or team info".
- **Approve people:** Members page. New accounts show as pending, with a number on the Members tab. Choose Team, Visitor or Reject.

## Notes

- Visitors sign up with name, email, phone and password. Supabase stores passwords safely. Never store them yourself.
- Only the admin can post. Only Team and admin can read the Team page. These rules are enforced by the database, not just the page.
- You are not emailed when someone signs up. You see the pending number when you open the site. For emails, add a Supabase Database Webhook on the `profiles` table.
- Images in `assets` are the starting posts. New uploads go to Supabase storage.
