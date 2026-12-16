# Lift Log: finishing setup

Already done for you: the Supabase database (project "lift-log"), the privacy rules, and the Netlify site (liftlog-amack). The app is already pointed at that database.

## 1. Put the app online (2 minutes)
1. Open https://app.netlify.com/projects/liftlog-amack and go to the **Deploys** tab.
2. Drag the unzipped `lift-log-web` folder onto the box that says "Drag and drop your site output folder here".
3. Your app will be at https://liftlog-amack.netlify.app

## 2. Tell Supabase your web address (1 minute)
In Supabase (project "lift-log"): **Authentication > URL Configuration**
- Site URL: `https://liftlog-amack.netlify.app`
- Redirect URLs: add `https://liftlog-amack.netlify.app/**`

## 3. For the beta, turn off email confirmation
**Authentication > Sign In / Providers > Email**: switch **Confirm email** off. (The free built-in email sender is limited to a few emails an hour.)

## 4. Turn on Google sign-in (about 10 minutes)
1. Go to https://console.cloud.google.com, create a project (any name).
2. **APIs & Services > OAuth consent screen**: choose External, fill in the app name and your email, save. Add yourself as a test user, or publish the app so any friend can use it.
3. **APIs & Services > Credentials > Create credentials > OAuth client ID**: type **Web application**.
4. Under **Authorized redirect URIs** add: `https://zpagpymreenkaczxjild.supabase.co/auth/v1/callback`
5. Copy the **Client ID** and **Client secret** Google gives you.
6. In Supabase: **Authentication > Sign In / Providers > Google**: switch it on, paste both values, save.

## 5. Move your own data over
In the Claude version: Lift tab > Settings > **Back up my data**. In the new app: Profile tab > Account > **Restore from backup**.

## Notes
- As owner of the Supabase project you can read everyone's rows. Tell friends first.
- Keep using Back up my data now and then.
- Programs aren't shared between users yet: send friends the program text to paste in.
