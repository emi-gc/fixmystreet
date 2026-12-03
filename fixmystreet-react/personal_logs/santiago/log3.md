## Final React Delivery

For the final delivery we split the project into three parts. Ian took the frontend and the map, Emiliano took the accounts and reports API, and I took the server, data integrity, and deployment layer. These are the files I'm responsible for explaining:

- `server/index.js` and `server/app.js`
- `server/db.js`
- `server/services/pins.js` and `server/services/session.js`
- `server/models/Pin.js` and `server/models/ReportLock.js`
- `server/errors.js`
- `server/test/api.test.js`

### What I worked on

I cleaned up the server layer so it's easier to read and present, with Claude's help (recorded in the prompt log):

- `session.js`: sign-in, save and logout each repeated the same callback wrapper. I replaced the three copies with one `callSession` helper built on `util.promisify`.
- `config.js`: I moved the environment checks out of `index.js` into `readConfig`, so `startServer` only shows the startup order, and added `config.test.js` to test them. Before this, nothing tested them.
- `app.js`: I moved the helmet setup into `createSecurityHeaders`, so `createApp` reads as the list of steps a request goes through.
- `race-demo.js` (`npm run demo:race`): sends several reports of the same pothole at once and shows they share one pin. I use it in the presentation.
- `pins.js`: I rewrote the `writePins` comment so it explains the race condition and the write lock in two lines.

I checked each change: sign-in still rotates the session ID, logout clears the session, the server still refuses a short secret, and the tests pass.

### One process for pages and API

`server/index.js` creates a single Node HTTP server. Express handles everything under `/api`, and every other request goes to Next.js through `site.getRequestHandler()`. Because the pages and the API share one origin, the session cookie works for both without any CORS setup.

### Why the app refuses to start without a replica set

`db.js` sends MongoDB the `hello` command. If the server isn't part of a replica set (no `setName`) and isn't Atlas, the app stops at startup. Pin grouping depends on transactions, and a standalone MongoDB server can't run them. Failing at startup is better than failing on the first report.

### Grouping reports into pins without duplicates

A pin is the marker on the map, and a report is one person's submission. When a report comes in, `saveReport` looks for an existing pin of the same issue type within the grouping radius. If it finds one, the report joins that pin. If not, it creates a new pin.

The risk is a race condition. If two people report the same pothole at the same moment, both can check, both find no pin, and both create one, which leaves two pins for one pothole. `writePins` prevents this. Every write runs inside a transaction that first increments the same `ReportLock` document. Two concurrent transactions now write the same document, so MongoDB detects the conflict and retries one of them. On the retry, that transaction sees the pin the other one created and joins it. The "lock" isn't a real lock. It's a forced write conflict that makes MongoDB put the two transactions in order. Deleting a report uses the same path, so a pin is removed only when its last report is gone.

### Security in `app.js`

- `helmet` sets a Content Security Policy. Each request gets a random nonce so that only Next.js's own inline scripts can run.
- `sameOrigin` rejects any API request that changes data and comes from another site, so another site can't use a user's cookie to submit or delete reports.
- Rate limits allow 12 account attempts and 30 report changes per minute.
- Sessions are stored in MongoDB through `connect-mongo`, so users stay signed in after a server restart.
- In production, the app won't start without an HTTPS `APP_ORIGIN`. On Render, it trusts one proxy hop so it can read the real client IP.

### Testing

`api.test.js` runs against a separate test replica set (`TEST_MONGODB_URI`). It creates an isolated database and removes it afterward. It also checks that concurrent submissions end up sharing one pin.

### Where Emiliano's work meets mine

Emiliano built the feature that groups duplicate reports: a new report at a spot that already has one joins it instead of adding another marker. In his log he calls it "unexpectedly difficult," because he had to use the Earth's radius to turn coordinates into meters. That math is in `distance.js`. It has the Haversine formula, and `findNearestPin` picks the closest pin of the same issue type within 35 m by default (20 to 50 m allowed).

My part starts where his ends. `saveReport` in `pins.js` calls his `findNearestPin` inside the transaction, so two reports arriving at once can't both miss each other and create twin pins. He also worked through the account flow, and every sign-in goes through `session.js`, which is in my part.
