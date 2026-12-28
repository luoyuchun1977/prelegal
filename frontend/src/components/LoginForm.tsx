"use client";

import { useRouter } from "next/navigation";
import type { SubmitEvent } from "react";

const INPUT =
  "mt-1 w-full rounded border border-brand-gray px-3 py-2 focus-visible:outline-brand-blue";

/** Placeholder sign-in. The inputs are unnamed and never read, so their values go nowhere. */
export function LoginForm() {
  const router = useRouter();

  function enterPlatform(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    router.push("/platform/");
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-white px-5">
      <form
        onSubmit={enterPlatform}
        noValidate
        className="w-full max-w-sm space-y-5 border-t-4 border-brand-yellow pt-8"
      >
        <h1 className="text-2xl font-bold tracking-tight text-brand-navy">Sign in to Prelegal</h1>
        <label className="block font-medium">
          Email
          <input type="email" autoComplete="off" className={INPUT} />
        </label>
        <label className="block font-medium">
          Password
          <input type="password" autoComplete="off" className={INPUT} />
        </label>
        <button
          type="submit"
          className="w-full rounded bg-brand-purple px-4 py-3 font-semibold text-white hover:bg-brand-navy"
        >
          Sign in
        </button>
        <p className="text-brand-gray">
          Sign-in isn’t active yet. Select Sign in to continue; no details are needed.
        </p>
      </form>
    </main>
  );
}
