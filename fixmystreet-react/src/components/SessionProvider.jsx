"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { apiRequest } from "../api.js";

const SessionContext = createContext(null);

export function SessionProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [sessionError, setSessionError] = useState("");

  const sessionRequest = useRef(null);

  async function checkSession() {
    sessionRequest.current?.abort();
    const request = new AbortController();
    sessionRequest.current = request;
    const { signal } = request;
    setCheckingSession(true);
    setSessionError("");
    try {
      const data = await apiRequest("/auth/me", { signal });
      if (!signal?.aborted) setUser(data.user);
    } catch (error) {
      if (!signal?.aborted) setSessionError(error.message);
    } finally {
      if (!signal?.aborted) setCheckingSession(false);
    }
  }

  useEffect(() => {
    checkSession();
    return () => sessionRequest.current?.abort();
  }, []);

  function updateUser(nextUser) {
    sessionRequest.current?.abort();
    setCheckingSession(false);
    setSessionError("");
    setUser(nextUser);
  }

  return (
    <SessionContext.Provider value={{ user, setUser: updateUser, checkingSession, sessionError, checkSession }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  return useContext(SessionContext);
}
