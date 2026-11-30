import { Link } from "react-router-dom";

// Each item contains the text and image used to build one card.
const steps = [
    {
        title: "Find",
        image: "/images/Icon - Find.svg",
        description: "Find any issue in your area that you would like to report."
    },
    {
        title: "Report",
        image: "/images/Icon - Report.svg",
        description: "Report the problem you found using the buttons next to the map."
    },
    {
        title: "Track",
        image: "/images/Icon - Track.svg",
        description: "View other reports of problems in your area."
    }
];

export default function HomePage({ children }) {
    return (
        <main>
            <section className="hero">
                <div className="hero-overlay">
                    <div className="hero-content">
                        <h1>Build a Better City Together</h1>
                        <p>Report issues in your community and help create a safer, cleaner and more accessible city for everyone.</p>
                        <Link to="/map" className="btn btn-primary">Get Started</Link>
                    </div>
                </div>
            </section>

            {/* The app passes in the live map preview used on the home page. */}
            <section className="map-section" aria-label="Street report map preview">
                {children}
            </section>

            <section className="first-steps-section" aria-labelledby="first-steps-title">
                <h2 className="h1 first-steps-title text-center" id="first-steps-title">Getting started</h2>
                <div className="steps-container mt-4 text-center">
                    <div className="row align-items-stretch g-4">
                        {steps.map((step) => (
                            <div className="col-12 col-md-4 d-flex justify-content-center" key={step.title}>
                                <div className="card steps-card">
                                    <div className="steps-icon-container">
                                        <img src={step.image} className="steps-card-icon" alt="" />
                                    </div>
                                    <div className="card-body">
                                        <h3 className="h4 card-title">{step.title}</h3>
                                        <p className="card-text">{step.description}</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>
        </main>
    );
}
