"use client";

import Link from "next/link";
import { useState } from "react";
import { createClient } from "@/lib/supabase/browser";
import { Button } from "./Button";

// Supabase Auth creates the link, sets its expiry and accepts it only once. The
// redirect must be in the project's list of allowed URLs.
export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  async function send() {
    await createClient().auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/api/auth/callback?next=/new-password`,
    });
    // Same answer whether the account exists or not.
    setMessage("If this e-mail has an account, we sent a link.");
  }

  return (
    <div>
      <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
      <p>We use your e-mail only to send the link. <Link href="/privacy">Privacy policy</Link></p>
      <Button onClick={send}>Send link</Button>
      <p>{message}</p>
    </div>
  );
}
