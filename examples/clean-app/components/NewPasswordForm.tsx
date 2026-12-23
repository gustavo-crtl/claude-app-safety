"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/browser";
import { Button } from "./Button";

// Opened from the reset link, which already created a session for this person.
export function NewPasswordForm() {
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  async function save() {
    const { error } = await createClient().auth.updateUser({ password });
    setMessage(error ? "Could not save. Ask for a new link." : "Password changed");
  }

  return (
    <div>
      <input type="password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} />
      <Button onClick={save}>Save</Button>
      <p>{message}</p>
    </div>
  );
}
