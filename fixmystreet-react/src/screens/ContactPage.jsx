const contacts = [
    { name: "Emiliano Gomez", email: "0282442@up.edu.mx" },
    { name: "Ian Uribe", email: "0284692@up.edu.mx" },
    { name: "Santiago de la Torre", email: "0279430@up.edu.mx" }
];

export default function ContactPage() {
    return (
        <main className="page-section">
            <div className="card page-card">
                <h1>Contact us</h1>
                <p className="page-intro">Have an idea for better streets or a question about the website? Get in touch with our team.</p>
                <div className="list-group mt-3">
                    {contacts.map((person) => (
                        <div className="list-group-item p-3" key={person.email}>
                            <h2 className="h5 mt-0">{person.name}</h2>
                            {/* Using the same value for the address and link keeps them in sync. */}
                            <a href={`mailto:${person.email}`}>{person.email}</a>
                        </div>
                    ))}
                </div>
            </div>
        </main>
    );
}
