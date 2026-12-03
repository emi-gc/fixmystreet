import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page-section">
      <div className="card page-card">
        <h1>Page not found</h1>
        <p>That address doesn’t match a page on FixMyStreet.</p>
        <Link className="btn btn-primary align-self-start" href="/">Back to home</Link>
      </div>
    </main>
  );
}
