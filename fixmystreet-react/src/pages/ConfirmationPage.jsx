import { Link, useLocation } from "react-router-dom";

export default function ConfirmationPage() {
    // The report form passes the server's result when it navigates here.
    const { state } = useLocation();
    const hasSubmission = Number.isInteger(state?.reportCount) && state.reportCount > 0;
    let heading = "Street reports";
    let note = "You can return to the map to view reported issues in your neighborhood.";
    if (hasSubmission) {
        heading = "Report submitted";
        if (state.merged) {
            note = `Your report was added to an existing pin nearby. That pin now has ${state.reportCount} reports.`;
        }
    }

    return (
        <main className="page-section">
            <div className="card page-card text-center">
                {hasSubmission && <div className="success-icon" aria-hidden="true">✓</div>}
                <h1>{heading}</h1>
                {hasSubmission && (
                    <p className="page-intro mb-4">Thank you for helping improve your community. Your report has been saved.</p>
                )}
                <p className="success-note mb-4">{note}</p>
                <div className="d-flex flex-wrap justify-content-center gap-2">
                    <Link to="/map" className="btn btn-primary">Back to the map</Link>
                    <Link to="/" className="btn btn-outline-secondary">Go to home page</Link>
                </div>
            </div>
        </main>
    );
}
