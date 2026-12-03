"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest } from "../api.js";
import { useSession } from "../components/SessionProvider.jsx";

export default function MyReportsPage() {
  const { setUser } = useSession();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  // Only one report can be edited or removed at a time.
  const [action, setAction] = useState(null);
  const [busy, setBusy] = useState(false);

  async function loadReports(signal) {
    setLoading(true);
    setLoadError("");
    try {
      const data = await apiRequest("/reports/mine", { signal });
      setReports(data.reports);
    } catch (requestError) {
      if (requestError.status === 401) setUser(null);
      if (requestError.name !== "AbortError") setLoadError(requestError.message);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }

  useEffect(() => {
    const request = new AbortController();
    loadReports(request.signal);
    return () => request.abort();
  }, []);

  function chooseAction(type, reportId) {
    setAction({ type, reportId });
    setError("");
    setMessage("");
  }

  function cancelAction() {
    setAction(null);
    setError("");
  }

  function updateReport(event, id) {
    event.preventDefault();
    const description = new FormData(event.currentTarget).get("description");
    return saveReportChange(id, { method: "PATCH", body: { description } });
  }

  async function saveReportChange(id, options) {
    setBusy(true);
    setError("");
    try {
      const data = await apiRequest(`/reports/${id}`, options);
      // Update the list only after the server confirms the change.
      if (options.method === "DELETE") {
        setReports((current) => current.filter((report) => report.id !== id));
        setMessage("Report removed.");
      } else {
        setReports((current) => current.map((report) => {
          if (report.id === id) {
            return data.report;
          }
          return report;
        }));
        setMessage("Report updated.");
      }
      setAction(null);
    } catch (requestError) {
      if (requestError.status === 401) setUser(null);
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  function renderReportDetails(report) {
    const isSelected = action?.reportId === report.id;
    if (isSelected && action.type === "edit") {
      return (
        <form onSubmit={(event) => updateReport(event, report.id)}>
          <label className="form-label" htmlFor="updated-description">Description</label>
          <textarea id="updated-description" name="description" className="form-control mb-2" rows={3}
            defaultValue={report.description} maxLength={500} disabled={busy} required />
          <div className="d-flex flex-wrap gap-2">
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>Save report</button>
            <button type="button" className="btn btn-outline-secondary btn-sm" disabled={busy} onClick={cancelAction}>Cancel</button>
          </div>
        </form>
      );
    }

    let buttons;
    if (isSelected && action.type === "remove") {
      buttons = (
        <>
          <p className="small mb-2">Remove this report from its public pin?</p>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="btn btn-danger btn-sm" disabled={busy}
              onClick={() => saveReportChange(report.id, { method: "DELETE" })}>Remove report</button>
            <button type="button" className="btn btn-outline-secondary btn-sm" disabled={busy} onClick={cancelAction}>Cancel</button>
          </div>
        </>
      );
    } else {
      buttons = (
        <div className="d-flex flex-wrap gap-2">
          <button type="button" className="btn btn-outline-primary btn-sm" disabled={busy} onClick={() => chooseAction("edit", report.id)}>Edit</button>
          <button type="button" className="btn btn-outline-danger btn-sm" disabled={busy} onClick={() => chooseAction("remove", report.id)}>Remove</button>
        </div>
      );
    }

    return (
      <>
        <p className="report-description mb-2">{report.description}</p>
        {buttons}
      </>
    );
  }

  return (
    <main className="page-section">
      <div className="card page-card">
        <h1>My reports</h1>
        <p className="page-intro">Review or update the reports you submitted.</p>
        {loading && <p role="status">Loading your reports…</p>}
        {loadError && <p role="alert">{loadError} <button className="btn btn-outline-secondary btn-sm" onClick={() => loadReports()}>Retry</button></p>}
        {error && <p className="alert alert-danger" role="alert">{error}</p>}
        {message && <p className="alert alert-success" role="status">{message}</p>}
        {!loading && !loadError && reports.length === 0 && <p>You haven’t submitted any reports yet.</p>}
        <ul className="list-unstyled m-0">
          {reports.map((report) => (
            <li key={report.id} className="report-item border-top py-3">
              <h2 className="h5 mt-0 mb-1">{report.otherIssue || report.issueType}</h2>
              <p className="text-secondary small mb-2">Reported {new Date(report.createdAt).toLocaleDateString()}</p>
              {renderReportDetails(report)}
            </li>
          ))}
        </ul>
        <div className="d-flex flex-wrap gap-2 mt-3">
          <Link href="/map" className="btn btn-primary">Go to map</Link>
          <Link href="/account" className="btn btn-outline-secondary">My account</Link>
        </div>
      </div>
    </main>
  );
}
