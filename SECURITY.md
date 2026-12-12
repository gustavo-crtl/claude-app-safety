# Security policy

## Reporting a problem in this tool

If you find a security problem in `app-safety` itself (for example, the
inventory printing a full secret, reading a real `.env` file, or the skill
reaching the network), please do not open a public issue. Use GitHub's
**Report a vulnerability** button in the Security tab of this repository
(private vulnerability reporting).

Please include the version (`plugins/app-safety/.claude-plugin/plugin.json`),
your operating system and Node version, and the smallest project that shows the
problem. Do not send real keys: use fake values.

## What this tool is and is not

- It reads the code in your local folder. It does not scan live sites, does
  not send requests to your app and does not attack third parties.
- It explains how to fix each flaw, never how to exploit it.
- It does not replace a professional security audit, and it may miss issues.
- Independent project, not affiliated with or endorsed by Anthropic.

## Projeto em português

Para reportar uma falha na própria ferramenta, use o botão **Report a
vulnerability** na aba Security do repositório, sem abrir issue pública e sem
enviar chaves reais.
