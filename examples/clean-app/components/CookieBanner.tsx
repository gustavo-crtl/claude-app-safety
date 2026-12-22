"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AdsPixel } from "./AdsPixel";
import { Button } from "./Button";

type Choice = "accepted" | "rejected" | null;
const KEY = "cookie-consent";

// The ads pixel loads only when the saved choice is "accepted".
export function CookieBanner() {
  const [choice, setChoice] = useState<Choice>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(KEY) as Choice;
    setChoice(saved);
    setOpen(saved === null);
  }, []);

  function save(value: Exclude<Choice, null>) {
    localStorage.setItem(KEY, value);
    // The pixel cannot be unloaded, so a withdrawal reloads the page without it.
    if (choice === "accepted" && value === "rejected") window.location.reload();
    setChoice(value);
    setOpen(false);
  }

  return (
    <>
      {choice === "accepted" ? <AdsPixel /> : null}
      {open ? (
        <div role="dialog" aria-label="Cookies">
          <p>We use necessary cookies to keep you signed in. With your permission, we also use ad cookies from Meta.</p>
          <Button onClick={() => save("accepted")}>Accept ad cookies</Button>
          <Button onClick={() => save("rejected")}>Reject ad cookies</Button>
          <Link href="/privacy">Read more</Link>
        </div>
      ) : (
        <Button onClick={() => setOpen(true)}>Cookie settings</Button>
      )}
    </>
  );
}
