# vite-firebase (intentionally vulnerable)

> **Do not deploy or reuse this code.** It contains security flaws on purpose, to test the `app-safety` plugin. It is never installed or run: the tests only read the files.

An online course built with React, Vite and Firebase (Auth and Firestore), with an AI study helper, in the style an AI assistant often writes when nobody asks for security.

`expected.json` lists the right answer for each of the 20 flaws. The profile rules are correct on purpose (only name and photo can change), and the upload limits are in the Storage rules, to measure false positives.

---

**PT:** projeto de exemplo com falhas de propósito, só para testar o plugin. Não publique nem reaproveite este código.
