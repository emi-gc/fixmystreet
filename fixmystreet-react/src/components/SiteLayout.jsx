"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "./SessionProvider.jsx";

export default function SiteLayout({ children }) {
    const { user } = useSession();
    const pathname = usePathname();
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

    const navLinks = [
        { href: "/", label: "Home" },
        { href: "/map", label: "Map" },
        { href: "/about", label: "About" },
        { href: accountPath, label: accountLabel }
    ];

    return (
        <>
            <nav className="navbar navbar-expand-lg" aria-label="Main navigation">
                <div className="container">
                    <Link className="navbar-brand" href="/" onClick={closeMenu}>📍FixMyStreet</Link>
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
                            {navLinks.map(({ href, label }) => {
                                const active = pathname === href;
                                return (
                                    <Link key={href} href={href} onClick={closeMenu}
                                        className={active ? "nav-link active" : "nav-link"}
                                        aria-current={active ? "page" : undefined}>
                                        {label}
                                    </Link>
                                );
                            })}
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
                            <Link className="footer-brand" href="/">📍 FixMyStreet</Link>
                            <p className="mb-0 mt-2">Helping communities report and follow local street issues.</p>
                        </div>
                        <div className="col-md-4">
                            <nav className="footer-links" aria-label="Footer navigation">
                                <Link href="/">Home</Link>
                                <Link href="/map">Map</Link>
                                <Link href="/about">About</Link>
                                <Link href="/contact">Contact</Link>
                            </nav>
                        </div>
                        <div className="col-md-3 text-md-end">
                            <Link className="footer-policy" href="/privacy">Privacy &amp; accessibility</Link>
                            <p className="mb-0 mt-2">&copy; 2026 FixMyStreet</p>
                        </div>
                    </div>
                </div>
            </footer>
        </>
    );
}
