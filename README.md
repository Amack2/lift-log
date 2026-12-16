# Lift Log

Coach writes the program, lifter logs it on their phone. Single-file web app (`public/index.html`) that stores data in Supabase.

- `public/` is the website Netlify publishes.
- `schema.sql` is the Supabase table and privacy rules.

## Rebuilding
Source lives in `src/liftlog.html` (the app) and `src/shim.js` (Supabase sign-in layer).
Run `python3 tools/build.py` from the repo root to regenerate `public/index.html`, then commit and push. Netlify publishes `public/`.
