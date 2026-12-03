import { connection } from "next/server";
import SiteLayout from "../components/SiteLayout.jsx";
import { SessionProvider } from "../components/SessionProvider.jsx";
import "bootstrap/dist/css/bootstrap.min.css";
import "leaflet/dist/leaflet.css";
import "../styles.css";
import "../featureStyles.css";

export const metadata = {
  title: "FixMyStreet",
  description: "Report street issues and follow local problems with FixMyStreet."
};

export default async function RootLayout({ children }) {
  // Next reads the per-request CSP nonce from the custom server.
  await connection();

  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <div id="root">
          <SessionProvider>
            <SiteLayout>{children}</SiteLayout>
          </SessionProvider>
        </div>
      </body>
    </html>
  );
}
