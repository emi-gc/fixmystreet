import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import SiteLayout from "./components/SiteLayout.jsx";
import StreetMap from "./components/StreetMap.jsx";
import HomePage from "./pages/HomePage.jsx";
import AboutPage from "./pages/AboutPage.jsx";
import ContactPage from "./pages/ContactPage.jsx";
import PrivacyPage from "./pages/PrivacyPage.jsx";
import ConfirmationPage from "./pages/ConfirmationPage.jsx";
import MapPage from "./pages/MapPage.jsx";
import { AccountPage, AuthPage } from "./pages/AccountPages.jsx";
import MyReportsPage from "./pages/MyReportsPage.jsx";
import { apiRequest } from "./api.js";

// Keep bookmarks from the HTML version working.
const oldPages = {
  "/mainPage.html": "/",
  "/index.html": "/map",
  "/about.html": "/about",
  "/contact.html": "/contact",
  "/privacy.html": "/privacy",
  "/report-submitted.html": "/report-submitted"
};

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [sessionError, setSessionError] = useState("");
  const location = useLocation();

  // The server reads the session cookie again after a refresh or new visit.
  async function checkSession() {
    setCheckingSession(true);
    setSessionError("");
    try {
      const data = await apiRequest("/auth/me");
      setUser(data.user);
    } catch (error) {
      setSessionError(error.message);
    } finally {
      setCheckingSession(false);
    }
  }

  useEffect(() => { checkSession(); }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [location.pathname]);

  // This redirect guides the UI. The Express routes check access independently.
  function privatePage(page) {
    if (checkingSession) {
      return <main className="container py-4 text-white"><p role="status">Checking your session…</p></main>;
    }
    if (sessionError) {
      return (
        <main className="container py-4 text-white">
          <p role="alert">{sessionError} <button className="btn btn-light btn-sm" onClick={checkSession}>Retry</button></p>
        </main>
      );
    }
    if (!user) {
      return <Navigate to="/login" state={{ returnTo: location.pathname }} replace />;
    }
    return page;
  }

  function clearSession() {
    setUser(null);
  }

  return (
    <SiteLayout user={user}>
      <Routes>
        <Route path="/" element={<HomePage><StreetMap /></HomePage>} />
        <Route path="/map" element={
          <MapPage user={user} checkingSession={checkingSession} onSessionExpired={clearSession} />
        } />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/report-submitted" element={<ConfirmationPage />} />
        <Route path="/login" element={<AuthPage key="login" onSignedIn={setUser} />} />
        <Route path="/register" element={<AuthPage key="register" register onSignedIn={setUser} />} />
        <Route path="/account" element={privatePage(
          <AccountPage key={user?.id} user={user} onUserChange={setUser} onSessionExpired={clearSession} />
        )} />
        <Route path="/my-reports" element={privatePage(<MyReportsPage onSessionExpired={clearSession} />)} />
        {Object.entries(oldPages).map(([oldPath, newPath]) => (
          <Route key={oldPath} path={oldPath} element={<Navigate to={newPath} replace />} />
        ))}
        <Route path="*" element={
          <main className="page-section">
            <div className="card page-card">
              <h1>Page not found</h1>
              <p>That address doesn’t match a page on FixMyStreet.</p>
              <Link className="btn btn-primary align-self-start" to="/">Back to home</Link>
            </div>
          </main>
        } />
      </Routes>
    </SiteLayout>
  );
}

