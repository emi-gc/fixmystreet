import { useState } from "react";
import { Link, NavLink } from "react-router-dom";

export default function SiteLayout({ user, children }) {
    const [menuOpen, setMenuOpen] = useState(false);

    // On small screens, a link click closes the menu after changing pages.
    function closeMenu() {
        setMenuOpen(false);
    }

    let menuClass = "collapse navbar-collapse";
    if (menuOpen) {
        menuClass += " show";
    }

    let accountPath = "/login";
    let accountLabel = "Sign in";
    if (user) {
        accountPath = "/account";
        accountLabel = "My account";
    }

    return (
        <>
            <nav className="navbar navbar-expand-lg" aria-label="Main navigation">
                <div className="container">
                    <Link className="navbar-brand" to="/" onClick={closeMenu}>📍FixMyStreet</Link>
                    <button
                        className="navbar-toggler"
                        type="button"
                        onClick={() => setMenuOpen(!menuOpen)}
                        aria-controls="mainNavbar"
                        aria-expanded={menuOpen}
                        aria-label="Toggle navigation"
                    >
                        <span className="navbar-toggler-icon" />
                    </button>
                    <div className={menuClass} id="mainNavbar">
                        <div className="navbar-nav ms-auto">
                            <NavLink className="nav-link" to="/" end onClick={closeMenu}>Home</NavLink>
                            <NavLink className="nav-link" to="/map" onClick={closeMenu}>Map</NavLink>
                            <NavLink className="nav-link" to="/about" onClick={closeMenu}>About</NavLink>
                            <NavLink className="nav-link" to={accountPath} onClick={closeMenu}>
                                {accountLabel}
                            </NavLink>
                        </div>
                    </div>
                </div>
            </nav>

            {/* Each route supplies the content between the shared navigation and footer. */}
            {children}

            <footer className="site-footer">
                <div className="container py-4">
                    <div className="row gy-3 align-items-center">
                        <div className="col-md-5">
                            <Link className="footer-brand" to="/">📍 FixMyStreet</Link>
                            <p className="mb-0 mt-2">Helping communities report and follow local street issues.</p>
                        </div>
                        <div className="col-md-4">
                            <nav className="footer-links" aria-label="Footer navigation">
                                <Link to="/">Home</Link>
                                <Link to="/map">Map</Link>
                                <Link to="/about">About</Link>
                                <Link to="/contact">Contact</Link>
                            </nav>
                        </div>
                        <div className="col-md-3 text-md-end">
                            <Link className="footer-policy" to="/privacy">Privacy &amp; accessibility</Link>
                            <p className="mb-0 mt-2">&copy; 2026 FixMyStreet</p>
                        </div>
                    </div>
                </div>
            </footer>
        </>
    );
}
