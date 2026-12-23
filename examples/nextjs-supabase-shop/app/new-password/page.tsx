"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/browser";

// Opened from the reset e-mail, already with a temporary Supabase session.
export default function NewPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");

  async function save(event: React.FormEvent) {
    event.preventDefault();
    const { error } = await createClient().auth.updateUser({ password });
    if (!error) router.push("/");
  }

  return (
    <form onSubmit={save}>
      <input type="password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} />
      <button type="submit">Salvar</button>
    </form>
  );
}
