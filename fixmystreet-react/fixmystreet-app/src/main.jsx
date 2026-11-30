import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import "bootstrap/dist/css/bootstrap.min.css";
import "leaflet/dist/leaflet.css";
import "./styles.css";
import "./featureStyles.css";
import SiteLayout from "./components/SiteLayout.jsx";
import StreetMap, { usePins } from "./components/StreetMap.jsx";
import HomePage from "./pages/HomePage.jsx";
import AboutPage from "./pages/AboutPage.jsx";
import ContactPage from "./pages/ContactPage.jsx";
import PrivacyPage from "./pages/PrivacyPage.jsx";
import ConfirmationPage from "./pages/ConfirmationPage.jsx";
import MapPage from "./pages/MapPage.jsx";
import { AccountPage, AuthPage } from "./pages/AccountPages.jsx";
import MyReportsPage from "./pages/MyReportsPage.jsx";
import { apiRequest } from "./api.js";


function App () {
    const [user, setUser] = useState(null);
    const [checkingSession, setCheckingSession] = useState(true);
    const [sessionError, setSessionError] = useState("");
    const location = useLocation();

    //Reading session cookie for login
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

    useEffect(() => { checkSession();}, []);
    useEffect(() => { window.scrollTo(0,0); }, [location.pathname]);

    function privatePage(page) {
        if (checkingSession) return <main className="container py-4 text-white"><p role="status">Checking your session…</p></main>;
        if (sessionError) return <main className="container py-4 text-white"><p role="alert">{sessionError} <button className="btn btn-light btn-sm" onClick={checkSession}>Retry</button></p></main>;
        if (!user) return <Navigate to="/login" state={{ returnTo: location.pathname }} replace />;
        return page;
    }

    function handleExpiredSession() {
        setUser(null);
    }
    return (
    <SiteLayout user={user}>
      <Routes>
        <Route path="/" element={<HomeWithMap />} />
        <Route path="/map" element={<MapPage user={user} checkingSession={checkingSession} onSessionExpired={handleExpiredSession} />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/report-submitted" element={<ConfirmationPage />} />
        <Route path="/login" element={<AuthPage key="login" onSignedIn={setUser} />} />
        <Route path="/register" element={<AuthPage key="register" register onSignedIn={setUser} />} />
        <Route path="/account" element={privatePage(<AccountPage key={user?.id} user={user} onUserChange={setUser} onSessionExpired={handleExpiredSession} />)} />
        <Route path="/my-reports" element={privatePage(<MyReportsPage onSessionExpired={handleExpiredSession} />)} />
        <Route path="/mainPage.html" element={<Navigate to="/" replace />} />
        <Route path="/index.html" element={<Navigate to="/map" replace />} />
        <Route path="/about.html" element={<Navigate to="/about" replace />} />
        <Route path="/contact.html" element={<Navigate to="/contact" replace />} />
        <Route path="/privacy.html" element={<Navigate to="/privacy" replace />} />
        <Route path="/report-submitted.html" element={<Navigate to="/report-submitted" replace />} />
        <Route path="*" element={<main className="page-section"><div className="card page-card"><h1>Page not found</h1><p>That address doesn’t match a page on FixMyStreet.</p><Link className="btn btn-primary align-self-start" to="/">Back to home</Link></div></main>} />
      </Routes>
    </SiteLayout>
  );
}

createRoot(document.getElementById("root")).render(<BrowserRouter><App /></BrowserRouter>);
