import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { apiRequest } from "../api.js";

export function AuthPage({ register = false, onSignedIn }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const location = useLocation();
  const navigate = useNavigate();
  const returnTo = location.state?.returnTo;
  const allowedPages = ["/map", "/account", "/my-reports"];
  let heading = "Sign in";
  let authPath = "/auth/login";
  let passwordAutocomplete = "current-password";
  let passwordHelpId;
  let passwordMinLength;
  let alternatePrompt = "New to FixMyStreet? ";
  let alternatePath = "/register";
  let alternateLabel = "Create an account";
  if (register) {
    heading = "Create an account";
    authPath = "/auth/register";
    passwordAutocomplete = "new-password";
    passwordHelpId = "password-help";
    passwordMinLength = 8;
    alternatePrompt = "Already have an account? ";
    alternatePath = "/login";
    alternateLabel = "Sign in";
  }

  let submitLabel = heading;
  if (busy) {
    submitLabel = "Please wait…";
  }

  async function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      const result = await apiRequest(authPath, {
        method: "POST",
        body: fields
      });
      onSignedIn(result.user);
      // Only known app routes are valid return destinations.
      if (allowedPages.includes(returnTo)) {
        navigate(returnTo, { replace: true });
      } else {
        navigate("/account", { replace: true });
      }
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page-section">
      <div className="card page-card account-card">
        <h1>{heading}</h1>
        <p className="page-intro">Use your account to place pins and manage your reports.</p>
        {error && <p className="alert alert-danger" role="alert">{error}</p>}
        <form onSubmit={submit}>
          <fieldset disabled={busy}>
            {register && (
              <div className="mb-3">
                <label className="form-label" htmlFor="auth-name">Name</label>
                <input className="form-control" id="auth-name" name="name" autoComplete="name" minLength={2} maxLength={60} required />
              </div>
            )}
            <div className="mb-3">
              <label className="form-label" htmlFor="auth-email">Email</label>
              <input className="form-control" id="auth-email" name="email" type="email" autoComplete="username" maxLength={254} required />
            </div>
            <div className="mb-3">
              <label className="form-label" htmlFor="auth-password">Password</label>
              <input className="form-control" id="auth-password" name="password" type="password" autoComplete={passwordAutocomplete}
                aria-describedby={passwordHelpId} minLength={passwordMinLength} maxLength={72} required />
              {register && <div id="password-help" className="form-text">Use at least 8 characters.</div>}
            </div>
            <button className="btn btn-primary" type="submit">{submitLabel}</button>
          </fieldset>
        </form>
        <p className="mb-0 mt-4">
          {alternatePrompt}
          <Link to={alternatePath} state={{ returnTo }}>{alternateLabel}</Link>
        </p>
      </div>
    </main>
  );
}

export function AccountPage({ user, onUserChange, onSessionExpired }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const navigate = useNavigate();

  async function updateProfile(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await apiRequest("/auth/me", {
        method: "PATCH", body: fields
      });
      // Clear password inputs after a successful save.
      form.reset();
      onUserChange(result.user);
      setMessage("Your account changes were saved.");
    } catch (requestError) {
      if (requestError.status === 401) onSessionExpired();
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await apiRequest("/auth/logout", { method: "POST" });
      onUserChange(null);
      navigate("/login", { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page-section">
      <div className="card page-card account-card">
        <h1>My account</h1>
        <p className="page-intro">Update your profile or review reports you have submitted.</p>
        {error && <p className="alert alert-danger" role="alert">{error}</p>}
        {message && <p className="alert alert-success" role="status">{message}</p>}
        {/* A new saved name or email gives the form new starting values. */}
        <form key={user.email + ":" + user.name} onSubmit={updateProfile}>
          <fieldset disabled={busy}>
            <div className="mb-3">
              <label htmlFor="profile-name" className="form-label">Name</label>
              <input id="profile-name" name="name" className="form-control" autoComplete="name" defaultValue={user.name} minLength={2} maxLength={60} required />
            </div>
            <div className="mb-3">
              <label htmlFor="profile-email" className="form-label">Email</label>
              <input id="profile-email" name="email" className="form-control" type="email" autoComplete="email" defaultValue={user.email} maxLength={254} required />
            </div>
            <div className="mb-3">
              <label htmlFor="current-password" className="form-label">Current password</label>
              <input id="current-password" name="currentPassword" className="form-control" type="password" autoComplete="current-password"
                aria-describedby="current-password-help" maxLength={72} />
              <div id="current-password-help" className="form-text">Required to change your email or password.</div>
            </div>
            <div className="mb-3">
              <label htmlFor="new-password" className="form-label">New password (optional)</label>
              <input id="new-password" name="newPassword" className="form-control" type="password" autoComplete="new-password" minLength={8} maxLength={72} />
            </div>
            <button className="btn btn-primary" type="submit" disabled={busy}>Save changes</button>
          </fieldset>
        </form>
        <div className="d-flex flex-wrap gap-2 mt-4 border-top pt-4">
          <Link className="btn btn-outline-primary" to="/my-reports">My reports</Link>
          <button className="btn btn-outline-secondary" type="button" disabled={busy} onClick={signOut}>Sign out</button>
        </div>
      </div>
    </main>
  );
}
