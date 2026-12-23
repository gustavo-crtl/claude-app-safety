# express-api (intentionally vulnerable)

> **Do not deploy or reuse this code.** It contains security flaws on purpose, to test the `app-safety` plugin. It is never installed or run: the tests only read the files.

A small shop API with Express, Postgres (`pg`), Mercado Pago and an OpenAI support assistant, in the style an AI assistant often writes when nobody asks for security.

`expected.json` lists the right answer for each of the 20 flaws. The OpenAI key stays on the server and the answers list their columns on purpose, to measure false positives.

---

**PT:** projeto de exemplo com falhas de propósito, só para testar o plugin. Não publique nem reaproveite este código.
