# nextjs-supabase-shop (intentionally vulnerable)

> **Do not deploy or reuse this code.** It contains security flaws on purpose, to test the `app-safety` plugin. It is never installed or run: the tests only read the files.

A tiny shop built with Next.js (App Router), Supabase and Stripe, in the style an AI assistant often writes when nobody asks for security.

`expected.json` lists the right answer for each of the 20 flaws: status, file and line range. Some flaws are protected on purpose (login rate limit and password reset by Supabase Auth, the `/admin` page) to measure false positives.

The fixes for each flaw are in the plugin's reference files and in the report, not here.

---

**PT:** projeto de exemplo com falhas de propósito, só para testar o plugin. Não publique nem reaproveite este código.
