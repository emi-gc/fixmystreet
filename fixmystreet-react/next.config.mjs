import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const legacyPages = {
  "/mainPage.html": "/",
  "/index.html": "/map",
  "/about.html": "/about",
  "/contact.html": "/contact",
  "/privacy.html": "/privacy",
  "/report-submitted.html": "/report-submitted"
};

export default {
  poweredByHeader: false,
  turbopack: { root: dirname(fileURLToPath(import.meta.url)) },
  async redirects() {
    return Object.entries(legacyPages).map(([source, destination]) => ({
      source, destination, permanent: true
    }));
  }
};
