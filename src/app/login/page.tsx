"use client";

import { useEffect, useRef, useState } from "react";
import { FieldError } from "@/components/FieldError";
import { Spinner } from "@/components/Progress";
import { Bib } from "@/components/race/Bib";
import { MileMarker } from "@/components/race/MileMarker";

/** Owner sign-in, as packet pickup: a paper bib with the password on it. Visitors never need it. */
export default function Login() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  // Start in the field with a mouse and keyboard; on a phone that would throw the keyboard up over the page.
  useEffect(() => {
    if (window.matchMedia("(pointer: fine)").matches) input.current?.focus();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await fetch("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password }) }).catch(() => null);
    if (!res) {
      setError("Couldn't reach the server. Try again.");
      setBusy(false);
    } else if (res.ok) window.location.href = "/";
    else {
      setError("Wrong password. Try again.");
      setBusy(false);
    }
  }

  return (
    <div className="relative mt-12 mb-8 sm:mt-20">
      <div aria-hidden="true" className="packet-mile">
        <MileMarker label="0" size="md" />
      </div>
      <form onSubmit={submit} className="mx-auto w-full max-w-[440px]">
        <Bib size="lg" band={<h1 className="packet-title">Packet pickup</h1>} bandTone="primary" tear className="packet">
          <span className="block">
            <span className="caption mb-4 block text-muted">Owner sign-in.</span>
            <label className="block">
              <span className="label">Password</span>
              <input
                ref={input}
                className="input"
                type="password"
                name="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "login-error" : undefined}
              />
            </label>
            {error && <FieldError id="login-error" className="mt-3">{error}</FieldError>}
            <button className="btn btn-primary mt-5 w-full" disabled={busy}>
              {busy && <Spinner onAccent />}
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </span>
        </Bib>
        <p className="caption mt-8 text-center text-muted">Visitors can browse everything without signing in.</p>
      </form>
    </div>
  );
}
