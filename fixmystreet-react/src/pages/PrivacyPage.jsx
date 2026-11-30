import { Link } from "react-router-dom";

export default function PrivacyPage() {
    return (
        <main className="page-section">
            <div className="card page-card">
                <h1>Privacy &amp; accessibility</h1>
                <p className="page-intro">A few things to know when using FixMyStreet.</p>

                <h2>Privacy</h2>
                <p>When you create an account, we save your name, email address and a password hash. A session cookie keeps you signed in. Your name and email stay private when your reports appear on the public map.</p>
                <p>When you submit a report, we save the issue type, description, selected map location and submission date. The public map shows the shared pin location and each report’s description and date. Leave out names, phone numbers and other private information. You can edit or delete your own reports from My reports.</p>
                <p>Your browser requests your location when you press “Use my location.” You can choose a point on the map instead. The location on your submitted report is the point you select for the issue.</p>
                <p>OpenStreetMap supplies the map tiles. When you search for a place, the server sends the search text to Open-Meteo to get matching places. The Poppins font loads from Google Fonts.</p>

                <h2>Accessibility</h2>
                <p>You can use Tab to move between links, buttons and form fields. Form fields have labels, and status messages are available to screen readers. You can also use your browser's zoom controls to make text larger.</p>
                <p className="mb-0">If something is difficult to use, please let us know through our <Link to="/contact">contact page</Link>.</p>
            </div>
        </main>
    );
}
