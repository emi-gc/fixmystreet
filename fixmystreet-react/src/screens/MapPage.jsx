"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import BrowserMap from "../components/BrowserMap.jsx";
import { useSession } from "../components/SessionProvider.jsx";
import PlaceSearch from "../components/PlaceSearch.jsx";
import { apiRequest } from "../api.js";
import { issueTypes } from "../../shared/issueTypes.js";

export default function MapPage() {
  const { user, setUser, checkingSession, sessionError, checkSession } = useSession();
  const [selectedPoint, setSelectedPoint] = useState(null);
  const [userPoint, setUserPoint] = useState(null);
  const [view, setView] = useState(null);
  const [issueType, setIssueType] = useState("");
  const [locationStatus, setLocationStatus] = useState("Pick a spot on the map or use your location to place a report pin.");
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  function choosePoint(latitude, longitude) {
    setSelectedPoint({ latitude, longitude });
    setLocationStatus("Report pin placed. Pick another spot to move it.");
    setError("");
  }

  function locateUser() {
    if (!navigator.geolocation) {
      setLocationStatus("Location is unavailable in this browser. Pick a spot on the map to place a pin.");
      return;
    }
    setLocating(true);
    setLocationStatus("Getting your location…");
    navigator.geolocation.getCurrentPosition((position) => {
      const { latitude, longitude } = position.coords;
      choosePoint(latitude, longitude);
      setUserPoint({ latitude, longitude });
      setView({ latitude, longitude, zoom: 16 });
      setLocationStatus("The blue dot shows your location. The pin marks your report.");
      setLocating(false);
    }, () => {
      setLocationStatus("Could not get your location. Check your browser permissions or pick a spot on the map.");
      setLocating(false);
    }, { timeout: 10000 });
  }

  function removePin() {
    setSelectedPoint(null);
    setLocationStatus("Pin removed. Pick a spot on the map or use your location to place a new pin.");
  }

  async function submitReport(event) {
    event.preventDefault();
    if (!selectedPoint) {
      setError("Place a pin on the map before submitting.");
      return;
    }
    // Read the text fields from the form. The map coordinates live in React state.
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setSaving(true);
    setError("");
    try {
      const result = await apiRequest("/reports", {
        method: "POST",
        body: { ...fields, ...selectedPoint }
      });
      const confirmation = new URLSearchParams({ count: result.pin.reportCount, merged: result.merged ? "1" : "0" });
      router.replace("/report-submitted?" + confirmation);
    } catch (requestError) {
      if (requestError.status === 401) {
        setUser(null);
        setError("Your session ended. Sign in to submit a report.");
      } else {
        setError(requestError.message);
      }
    } finally {
      setSaving(false);
    }
  }

  let draftPin = null;
  let locationDot = null;
  if (user) {
    draftPin = selectedPoint;
    locationDot = userPoint;
  }

  let submitLabel = "Submit report";
  if (saving) {
    submitLabel = "Submitting…";
  }

  return (
    <main>
      <section className="main-map-section" aria-label="Street issues map">
        <div className="main-map-container">
          <PlaceSearch onChoosePlace={(place) => setView({ latitude: place.latitude, longitude: place.longitude, zoom: 14 })} />
          <BrowserMap selectedPoint={draftPin} userPoint={locationDot}
            view={view} allowPicking={Boolean(user) && !saving && !locating} onSelect={choosePoint} />
        </div>
      </section>

      <section className="report-form-section" id="report-form">
        <div className="container py-4 py-md-5">
          <div className="card report-form-card p-3 p-sm-4 shadow-sm">
            <h1 className="h2 mb-4">Submit a problem</h1>
            {error && <p className="alert alert-danger" role="alert">{error}</p>}
            {checkingSession && <p className="mb-0" role="status">Checking your session…</p>}
            {sessionError && (
              <p className="alert alert-danger" role="alert">
                {sessionError} <button type="button" className="btn btn-light btn-sm" onClick={() => checkSession()}>Retry</button>
              </p>
            )}
            {!checkingSession && !sessionError && !user && (
              <>
                <p>Sign in to place a pin and track your reports.</p>
                <div className="report-actions d-flex flex-wrap gap-2">
                  <Link className="btn btn-primary" href="/login?returnTo=/map">Sign in</Link>
                  <Link className="btn btn-outline-primary" href="/register?returnTo=/map">Create account</Link>
                </div>
              </>
            )}
            {user && (
              <form onSubmit={submitReport}>
                <fieldset disabled={saving}>
                  <div className="mb-3">
                    <label htmlFor="issueType" className="form-label">Issue type</label>
                    <select id="issueType" name="issueType" className="form-select" value={issueType}
                      onChange={(event) => setIssueType(event.target.value)} required>
                      <option value="" disabled>Select an issue</option>
                      {issueTypes.map((type) => <option key={type}>{type}</option>)}
                    </select>
                  </div>
                  {issueType === "Other" && (
                    <div className="mb-3">
                      <label htmlFor="otherIssue" className="form-label">Specify the issue</label>
                      <input id="otherIssue" name="otherIssue" className="form-control" maxLength={60}
                        placeholder="Enter the type of issue" required />
                    </div>
                  )}
                  <div className="mb-3">
                    <label htmlFor="description" className="form-label">Description</label>
                    <textarea id="description" name="description" className="form-control" rows={4} maxLength={500} required
                      placeholder="Describe the problem and where it is located." />
                  </div>
                  <p className="form-text mb-3" role="status">{locationStatus}</p>
                  <div className="report-actions d-flex flex-wrap gap-2">
                    <button type="submit" className="btn btn-primary" disabled={locating}>{submitLabel}</button>
                    <button type="button" className="btn btn-outline-primary" disabled={locating} onClick={locateUser}>Use my location</button>
                    <button type="button" className="btn btn-outline-secondary" disabled={!selectedPoint || locating} onClick={removePin}>Remove pin</button>
                  </div>
                </fieldset>
              </form>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
