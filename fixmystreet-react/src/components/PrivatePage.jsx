"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "./SessionProvider.jsx";

export default function PrivatePage({ children }) {
  const { user, checkingSession, sessionError, checkSession } = useSession();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!checkingSession && !sessionError && !user) {
      router.replace(`/login?returnTo=${encodeURIComponent(pathname)}`);
    }
  }, [checkingSession, sessionError, user, pathname, router]);

  if (checkingSession) {
    return <main className="container py-4 text-white"><p role="status">Checking your session…</p></main>;
  }
  if (sessionError) {
    return (
      <main className="container py-4 text-white">
        <p role="alert">{sessionError} <button className="btn btn-light btn-sm" onClick={() => checkSession()}>Retry</button></p>
      </main>
    );
  }
  return user ? children : null;
}
