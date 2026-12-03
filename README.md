# FixMyStreet

FixMyStreet lets neighbors report street problems, see nearby issues on a map, and manage their own reports.

The current app is in `fixmystreet-react/`. Next.js handles the pages, and the same server runs the Express API. The root-level HTML version is kept for class comparison.

## Run locally

You’ll need Node.js 22.12 or newer and a MongoDB Atlas deployment or MongoDB replica set.

```sh
cd fixmystreet-react
npm install
```

Create `fixmystreet-react/.env` if you don’t already have one. Set `MONGODB_URI` to your MongoDB connection string. To generate a value for `SESSION_SECRET`, run this command and copy its output into the file.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

```sh
npm run dev
```

Open http://localhost:3000. If your `.env` sets `PORT`, use that port.

## Find your way around

- `src/app/` defines the page URLs. For example, `src/app/map/page.jsx` serves `/map`.
- `src/screens/` holds the page content and forms. `src/components/` holds shared UI, including the Leaflet map.
- `server/routes/` defines the `/api` endpoints. `server/models/` defines the MongoDB records.
- `public/images/` holds the site images.

## Test and run a production build

Run `npm test` for the server tests. Set `TEST_MONGODB_URI` to a test replica set to run the API integration test. That test creates and removes an isolated database.

```sh
npm run build
npm start
```

For production, set `APP_ORIGIN` to the public HTTPS URL and run the app on a Node.js host. If the host terminates HTTPS at a reverse proxy, set `TRUST_PROXY` to the number of trusted proxy hops. Render uses one hop by default.
