"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/browser";
import { Button } from "./Button";

// Supabase Auth checks the password and limits sign-in attempts on its side.
export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => setEmail(localStorage.getItem("last-email") ?? ""), []);

  async function signIn() {
    const { error: signInError } = await createClient().auth.signInWithPassword({ email, password });
    if (signInError) return setError("Wrong email or password");
    if (remember) localStorage.setItem("last-email", email);
    else localStorage.removeItem("last-email");
    router.push("/courses");
  }

  return (
    <div>
      <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
      <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
      <label>
        <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} /> Remember my e-mail on this device
      </label>
      <Button onClick={signIn}>Sign in</Button>
      <Link href="/forgot-password">Forgot your password?</Link>
      <p>{error}</p>
    </div>
  );
}
