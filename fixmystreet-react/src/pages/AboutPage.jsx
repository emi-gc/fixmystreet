const focusAreas = [
    {
        title: "Easy Reporting",
        description: "Users can describe an issue and mark where it happened on the map."
    },
    {
        title: "Community Awareness",
        description: "Reports help everyone understand which areas need the most attention."
    },
    {
        title: "Better Streets",
        description: "Clear information can help communities push for faster and better repairs."
    }
];

const team = [
    {
        name: "Emiliano Gomez",
        image: "/images/emi2.png",
        description: "CS student responsible for design and website development, with experience in HTML and CSS."
    },
    {
        name: "Ian Uribe",
        image: "/images/Ian.jpg",
        description: "CS student responsible for building the page layout, with experience in HTML and CSS."
    },
    {
        name: "Santiago de la Torre",
        image: "/images/santi.jpg",
        description: "Programmer with experience in JavaScript."
    }
];

export default function AboutPage() {
    return (
        <main className="bg-light">
            <section className="py-5 text-center">
                <div className="container">
                    <h1 className="display-5 fw-bold mb-3">About FixMyStreet</h1>
                    <p className="lead text-muted mx-auto mb-0 about-intro">
                        FixMyStreet is a community reporting website made to help people share local street problems and support cleaner, safer neighborhoods.
                    </p>
                </div>
            </section>

            <section className="py-5 bg-white">
                <div className="container">
                    <div className="text-center mb-4">
                        <h2 className="fw-bold">What We Focus On</h2>
                        <p className="text-muted mb-0">Simple tools that help people care for their streets.</p>
                    </div>
                    <div className="row g-4">
                        {focusAreas.map((area) => (
                            <div className="col-md-4" key={area.title}>
                                <div className="card h-100 shadow-sm text-center">
                                    <div className="card-body">
                                        <h3 className="h5 card-title">{area.title}</h3>
                                        <p className="card-text">{area.description}</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section className="py-5">
                <div className="container">
                    <div className="text-center mb-4">
                        <h2 className="fw-bold">Meet the Team</h2>
                        <p className="text-muted mb-0">The people working behind FixMyStreet.</p>
                    </div>
                    <div className="row g-4 justify-content-center">
                        {/* Adding a person to the array above adds their entire card here. */}
                        {team.map((person) => (
                            <div className="col-md-4" key={person.name}>
                                <div className="card h-100 text-center shadow-sm">
                                    <div className="card-body">
                                        <div className="team-photo rounded-circle mx-auto mb-3 overflow-hidden">
                                            <img src={person.image} className="w-100 h-100 object-fit-cover" alt="" />
                                        </div>
                                        <h3 className="h5 card-title">{person.name}</h3>
                                        <p className="text-muted mb-2">Web Designer</p>
                                        <p className="card-text">{person.description}</p>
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
