"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/browser";

// Login goes through Supabase Auth, which rate-limits sign-in attempts.
export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function signIn(event: React.FormEvent) {
    event.preventDefault();
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setError("E-mail ou senha incorretos.");
    else router.push("/");
  }

  // Supabase Auth creates and checks the reset link.
  async function forgotPassword() {
    const supabase = createClient();
    await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/new-password` });
    setError("Se o e-mail tiver cadastro, enviamos um link.");
  }

  return (
    <form onSubmit={signIn}>
      <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
      <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
      <button type="submit">Entrar</button>
      <button type="button" onClick={forgotPassword}>Esqueci a senha</button>
      {error && <p>{error}</p>}
    </form>
  );
}
