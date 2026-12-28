# Chargehood v5 Studio

Extract the ZIP and open **Chargehood.html** for the offline demo. All eight features can be explored without an account or an API key. Use the included Node server for a shared marketplace, cross-account reports and road routing. The existing hosted sign-in link is separate from this local build.

## Guided tour

1. Open **Chargehood.html** after extracting the ZIP. Click **Guided tour** in the header, or use **More → Guided tour** on a phone. On a narrow desktop the header button shows a play icon. The server edition also has a tour button on the sign-in screen.
2. Select **Play tour** for automatic playback at 14 seconds per step, or move at your own pace with the buttons under the instructions. The dropdown jumps to any of the eight features. You can try the highlighted controls at any time. Interacting with the sample app pauses playback.
3. **Reset step** recreates the current example. Each of the 16 guided steps starts with its own disposable sample data. **Free exploration** offers a combined practice workspace. **Exit tour** returns to your previous screen.

The tour works offline and never needs account credentials. It runs inside a sandbox with temporary data. Practice edits, simulated payments, uploads and reservations are discarded on step changes or exit. Live connections and external links are disabled inside the tour. Regular workspace timers continue to run while you are viewing it.

The editable tour is in `tour/frame.html`, `tour/demo.js` and `tour/focus.css`. Run `python3 build-standalone.py` after editing the tour or the app. This regenerates both `Chargehood.html` and the on-demand Node module `dist/tour.mjs`. Then run `python3 scripts/build-worker.py` for the bundled Worker.

## Try the eight new features

1. **Charge by deadline** is on Explore. Set a date and time in IST, a battery target and an optional rupee budget. Choose a result to review a fixed slot and confirm it. The search checks all community demo chargers, including the 8% fee, over the next 30 days. It requires one slot long enough for the full charge. The estimated finish can be earlier than the booked slot end.
2. **Virtual queue** appears in the booking form when a start time is full. For a quick demo, book one hour at The Courtyard charger, reopen the same date and duration, and join the queue for that hour. Cancel the original reservation in My bookings. A two-minute claim countdown appears. Holds end at the slot start if sooner. The displayed wait estimates when the occupied bay will be free. An early release is needed to take that specific reservation. Keep the app open for alerts. There are no background push notifications.
3. **Reliability** appears on station cards. Sort either directory by reliability. Tap Reports to see the score breakdown. Successful demo charges and working reports count as positive votes, cancellations and broken or blocked bays as negative votes, and long queues as half a positive vote. Optional ratings add a vote scaled from 0 to 1. One prior vote per side reduces extremes. Price-only updates do not affect the score without a rating. Unrated stations sort last. Scores reflect personal history plus visible reports and are not operator certifications.
4. **Smart partial charging** appears in Trip planner when extra energy is required. Try 120 km and a 15% reserve with the default car. The offline example uses idealised stop locations and compares demo charger speeds and costs. Charging network → Charging autopilot on Node uses an OSRM road matrix and simulated stations. Set the EV charge limit and choose balanced, faster or lower-cost routing. The search considers partial and full departures, constant power, a 50 km/h driving estimate, and five minutes per charging stop. Costs and minutes use unrounded energy. Displayed target percentages round up. Confirm actual stops, availability and range independently.
5. **Green impact** is in the sidebar or More. Complete a simulated session, add 15 demo minutes and pay the demo bill. Inspect the six-month chart and lifetime totals. Edit assumptions to change petrol cost, efficiency, exhaust and grid factors. These are illustrative estimates. Older bookings without a consumption snapshot use the active vehicle.
6. **Recurring reservations** are inside View & book → Repeat on a weekly schedule. Choose 2–8 weeks, optionally adding more weekdays. Dates are checked together before saving. Cancel one reservation or cancel the remaining reserved dates in a series. Apartment access is approved separately for each occurrence. Slots use each listing’s hours and maximum duration. Overnight sessions spanning midnight are outside the demo.
7. **Multi-vehicle garage** is in My garage. Choose Add vehicle, select a sample or fill in the details, and save. Switch with the vehicle buttons. Each vehicle keeps its own battery reading, charge limits, connectors and goal. Existing sessions retain their original energy limits.
8. **Community reports** are available from each station card. Add a status, rating, observed price, note or photo. Photos are resized and compressed. Reports are personal by default. On Node, use the sharing checkbox for the built-in stations to publish to other signed-in users of that server. Delete your own reports from the same panel. The feed returns your posts and the latest 80 shared posts. Public operator data remains separate. Unverified reports never change tariffs or live status.

## Shared queue and data boundaries

Personal demo reservations, reports and queue positions belong to the active workspace. To test a shared queue, use the Node marketplace with two driver accounts and a host. Have the host bid the same charger on two overlapping requests. One driver confirms and the other joins the queue. Release the first booking to see the second driver’s claim button. Keep Marketplace open for updates. A release voids the simulated transaction. Personal resets do not delete shared reports or marketplace history.

The app includes the previous edition’s source and behaviour with v5 changes applied. Existing compatible workspace records upgrade on load. Browser storage for local HTML can differ by file path, so an extracted copy may open as a fresh guest. Back up your earlier folder and database before replacing a running version. No live site is updated by opening this ZIP.



## Sign in and sync

- **Hosted Chargehood** uses the Site's ChatGPT access policy. Authorized visitors sign in with ChatGPT, choose a display name on first use and return with the same identity on each device. The Cloudflare Worker stores each user's demo workspace in D1 using the DB binding and the migration in `drizzle/`. Granting others access to the Site is separate from creating a profile.
- **Node edition** starts with email login and signup. Use the same server URL and credentials on both devices. Existing marketplace accounts work here. Use the HTTPS deployment instructions below for access from other devices. Each server has a separate database. Node credentials do not sign you into the hosted ChatGPT edition.
- **Chargehood.html** remains an offline guest edition. The login link opens the hosted Site. Existing browser data is preserved and never uploaded to a new account automatically.

On either server, the signed-in workspace contains the profile, compressed avatar, vehicle, manual trip, preferences, personal demo listings, bookings, saved place IDs, wallet ledger and light/dark choice. Use the moon or sun in the header. Open **Your profile** to sign out. New workspaces start with ₹500 of simulated credit. Each user's demo copy is independent. The Node marketplace continues to coordinate separate shared requests and reservations.

Saves use a version check and retry ID. Visible tabs check for updates every four seconds. Changes wait while a form is being edited or a modal is open. A conflicting save requires reloading the latest version and repeating the last edit. Keep the page open while saving or reconnecting. The current limit is 900,000 bytes per workspace. Account state is for simulation only. It includes client-supplied values and must never be used to authorize real payments, metering or physical charger access.

## Chargehood Labs

Open **Chargehood.html** for the self-contained demo. The editable browser source is in **dist/**. The build scripts regenerate the standalone HTML and the Site Worker from the editable files.

1. Set the battery level, capacity, power limits and connectors in **My garage**. Adjust **Charge target** on Explore. The target follows the active workspace. Energy needed equals capacity times the change in battery percentage divided by 100. Estimated added range uses the saved consumption. The simulation leaves the manual battery reading unchanged.
2. **Public charging** starts with an offline overview. Pin positions come from station coordinates. Roads and landmarks are illustrative. Dark pins estimate charging time at the fastest confirmed matching plug within the selected filters and vehicle limits. White pins show a station rating when time cannot be estimated. Times exclude taper, charging losses, travel and queues. Select **Google Maps** for the online embed.
3. Select **Compare times** to see estimates for the current results. In **Community demo**, compare charging time, total price including the 8% fee, or earliest estimated finish. Results require one available slot in the next week. Pick an option to prefill the shortest suitable reservation and cap the simulation at the requested kWh. The date and duration controls show future openings in IST and account for port capacity. A shorter slot or less battery headroom reduces the energy delivered.
4. **Calendar** downloads a one-time .ics file with a 15-minute reminder by default. Cancelling the demo reservation does not remove imported events. For Greenview Apartments, choose **Review as host** on the pending booking. The host opens that exact booking and sees the parking instructions. **Confirm & return to driver** unlocks the demo charging session. A declined reservation releases its slot and offers a backup search.
5. **Ask Chargehood** runs local matching without a key. Try “Find Type 2 near Saibaba Colony under ₹100 for 5 kWh” in the community demo. Voice input is optional and may use the browser’s speech service. The separate AI chat is available when configured on the server.
6. **Chargehood Labs** includes the simulated reverse marketplace, ChargeSOS and trip estimates. ChargeSOS only screens fictional hosts using sample distances. It cannot establish reachability or request assistance. Host demand uses an illustrative example until eight completed local host sessions fall in the previous 28 days.

## Your profile

Select the avatar in the top right, **Your profile** in the sidebar, or **More → Your profile** on mobile. **Edit profile** changes your display name, optional city, bio and avatar. Choose an initials colour or select a JPG, PNG or WebP up to 5 MB. The app saves a small square JPEG with the profile. The city is a label and does not change charger coverage.

The summary uses completed local sessions for energy, paid sessions for spending and both directories for favourites. The optional monthly budget counts simulated wallet and UPI payments, including fees, by payment date in IST. Checkout warns before exceeding the budget and still allows a demo payment. Charging preferences set the initial directory, EV filter, community comparison order and reminder for future calendar exports. Reminders can be off or set to 15, 30 or 60 minutes.

Resetting the demo clears the profile, photo and preferences in the active workspace. An account reset affects all synced devices. Offline guest data stays separate.

## Shared charging workspace

The **Charging network** navigation opens the server-backed showcase. Create separate driver and host accounts, publish a request, submit compatible host bids, compare offers and confirm a booking. Updates appear across signed-in browsers within five seconds. Confirmations reserve a time interval atomically and record a simulated transaction. The account tab shows your role and dashboard access.

Charging autopilot uses OSRM road-distance matrices and a weighted route search with battery reserve, connector compatibility, simulated availability, charging cost and stop time. Enter coordinates or use browser geolocation. Charging stops and prices are simulated. The route overview uses returned road geometry. Demand and pricing use hourly historical averages and comparable charger rates. Seeded history is synthetic and labelled accordingly. Hosts can apply recommended prices.

The original public directory, local demo wallet and assistant remain available. Public operator stations are never booked through the simulated network.

### Run locally

Requires Node.js 24+ and Python 3 for rebuilding. No package installation is needed.

```sh
node scripts/dev-server.mjs
# Open http://127.0.0.1:4173
node --test tests/*.test.mjs
```

Choose Charging network → Account. Local seed accounts are `driver@chargehood.test`, `host@chargehood.test` and `host2@chargehood.test`, all with password `Showcase123!`. The driver has a request with two offers. Use separate browser profiles for simultaneous roles. SQLite persists in `.data/chargehood.sqlite`. Set `CHARGEHOOD_DB` to change the path. Set `CHARGEHOOD_SEED=0` to disable seeding on a new database. Delete the database only when intentionally resetting all workspace data.

Copy `.env.example` to `.env.local` for Google Places and OpenAI credentials. The local server reads this file. Both integrations are optional. OpenAI chat requires a server key and incurs provider charges. Google Places refresh requires its own key and billing. OSRM uses the public demo endpoint by default. Set `OSRM_BASE_URL` to your own compatible service for sustained use. Route coordinates are sent to that service. Public service availability is not guaranteed.

### Deploy

Use a Node 24+ host with a persistent writable disk and HTTPS reverse proxy. Set `NODE_ENV=production`, `CHARGEHOOD_PUBLIC_ORIGIN=https://your-domain.example`, `CHARGEHOOD_DB` to a persistent absolute path, and provider keys as server secrets. Start `node scripts/dev-server.mjs` and proxy to its loopback port (default 4173, configurable with `CHARGEHOOD_PORT`). Production disables demo seeding by default. For a private showcase only, explicitly set `CHARGEHOOD_SEED=1` on a fresh database to enable the public demo passwords. Back up SQLite using its online backup facilities or stop the server before copying the database and WAL files. Run one instance per database. Configure HTTPS, rate limiting and monitoring at the proxy.

```sh
python3 build-standalone.py
python3 scripts/build-worker.py
node --test tests/*.test.mjs
```

The shared marketplace uses the Node deployment above. The offline and Site editions hide that navigation. The Node server is a showcase deployment and does not provide real charging control, payment processing, host verification or production identity recovery.

## AI assistant (Phase 1)

The floating **Ask Chargehood AI** assistant appears throughout the configured app with driver and host prompts. Four server-side, read-only tools use the existing charger filters, known price comparison, saved vehicle/trip estimate and demo host dashboard metrics. Real station tariffs and occupancy remain unknown when the directory does not supply them. Recommendations link back to the app's existing map/list or Google Maps directions. The assistant cannot book a charger, change a listing, or execute payments.

To enable chat, configure `OPENAI_API_KEY` as a **Worker server secret** and redeploy. `OPENAI_MODEL` is an optional server-side model override; the default is `gpt-4.1-mini`. The browser calls the Worker at `/api/assistant`; it never receives the API key. If the key is missing, the assistant shows a setup message. Signed-in AI chat history stays in memory for that page session and is excluded from sync. Running the standalone HTML from `file://` supports the rest of the app but cannot call a Worker, so AI chat needs the hosted app or a same-origin Worker deployment.

The Worker authenticates the assistant endpoint using the trusted Sites `oai-authenticated-user-id` header and rejects cross-origin calls. Deploying to another host requires equivalent server-verified authentication. Chat context includes manual vehicle and trip details, directory charger facts, and community demo rates; it is sent to the OpenAI API when a user sends a message. Configure the secret and provider-side usage limits before enabling it.

## Real Bengaluru discovery

- The interactive overview follows search, saved places and charger filters. The optional Google Maps embed uses city search or selected-station coordinates. Google search results are independent of the app’s list.
- Six operator-listed locations: Zeon Orion Mall, RMZ Ecoworld, RMZ Millenia and GT World Mall; Shell Thanisandra and Technology Centre. Every card links its operator source. Reviewed 11 November 2026; this is not an exhaustive city inventory.
- Connector and network filters, compatible-vehicle filter, favourites and Google Maps driving directions.
- Optional Near me ranks listings by straight-line distance. Precise location stays in memory and is not sent to the station API or saved. Directions can separately request location in Google Maps.
- Operator-listed power and connector counts do not imply currently free bays. Shell's generic connector variants are excluded from exact compatibility filtering until confirmed.
- Pricing is unknown unless checked with the operator. Real stations cannot be booked or paid using demo credits.

## Enable live station data

The live integration is implemented but **no provider key is configured**. The app initially shows the reviewed operator directory with “Live status unknown.”

1. In your Google Cloud project, enable Places API (New), billing and an API key restricted to that API. Apply provider quotas/budget monitoring. The requested EV fields use a billed Google Places tier; review the official pricing before enabling.
2. Add the key through your hosting platform's **server secret** setting as `GOOGLE_PLACES_API_KEY`. Never insert it in client code, `Chargehood.html`, a URL, Git or localStorage. `.env.example` documents the name only; this build does not read `.env` automatically.
3. Redeploy the Worker with the secret. On the private hosted app, select **Refresh status**. No paid Places requests run automatically.
4. The API retrieves up to 20 nearby electric-vehicle-charging-station records within 25 km of central Bengaluru, sorted by distance. It is a sample of coverage, not all stations. Provider results replace the displayed directory for that browser visit; reload restores the reviewed directory until refreshed again.

Live occupancy depends on the operator providing `availableCount` and `availabilityLastUpdateTime`. Missing fields remain unknown. Reports older than 10 minutes or implausibly future-dated are stale, and incomplete connector reports are labelled partial. The UI checks expiry every 30 seconds and when the tab becomes visible. “Reported available” filters the same connector types selected by vehicle/connector filters. Open business hours never stand in for occupancy.

The server authenticates using the trusted Sites `oai-authenticated-user-id` header, rejects cross-origin calls, sends the key only to Google in a server header, and returns no-store responses. A per-user in-memory 60-second throttle reduces accidental repeated requests. It is **not a distributed spending cap**; configure Google-side quotas. Deploying elsewhere requires equivalent server-verified authentication; do not trust an arbitrary client-supplied header. Provider data stays in memory; only saved station IDs persist, so saved Google-only entries reappear when returned by a subsequent feed. Provider errors never include the API key.

Official references:
- https://developers.google.com/maps/documentation/places/web-service/get-api-key
- https://developers.google.com/maps/documentation/places/web-service/nearby-search
- https://developers.google.com/maps/documentation/places/web-service/reference/rest/v1/places#evchargeoptions

## Community and payments demo

Choose **Community demo** to access the fictional Coimbatore chargers, illustrative map, private host listings and public-station samples. These listings do not represent the Bengaluru directory.

1. Set up My garage with vehicle connectors, battery and power limits.
2. Reserve a future IST slot at a demo charger, or use station code `CH-P1`.
3. Start the simulated session, advance time, end it and review the bill.
4. Pay with virtual demo credits or simulate UPI success/failure. The wallet starts at ₹500 of virtual credit; no money moves.
5. Check the receipt, wallet ledger and host dashboard. Host receipts require successful demo payment.

Existing offline guest data remains accessible from the same local file. Host listings, capacity conflicts, favourites, short charging slots, trip-energy estimates, manual station codes and optional BarcodeDetector camera scanning remain. Camera frames are processed locally and streams close when the scanner closes. Real UPI payment QR codes are rejected by the station scanner.

Demo energy = simulated kWh × booked rate, plus an 8% booking fee rounded to paise. Vehicle power/battery limits cap the simulation when compatible. It excludes taper, losses and vehicle telemetry. Trip calculations use manual distance/consumption; suggested demo chargers are not matched to an actual route.

There are no real payments, physical charger controls, refunds or payouts. Browser-owned demo records are not transaction-safe across clients. A real community-charging pilot needs server-owned accounts, metering, host verification, operator integration and provider-confirmed payments.

## Verification

Run `node --test tests/*.test.mjs` with Node 24 or later. Tests include the existing suite plus deadline and fee checks, recurrence conflicts, queue capacity and expiry, reliability, impact estimates, garage switching, partial charging, two-driver claims and report ownership. Routes are tested with controlled distances. Optional live data, real payments and deployment are outside these tests.

## Source structure

- `dist/app.js`, `style.css`, `ev-theme.css`, `ride-theme.css`: responsive UI and demo workflows.
- `dist/domain.mjs`: booking, energy, wallet and trip rules.
- `dist/live-data.mjs`: source-linked directory, coordinates and availability rules.
- `worker/api.mjs`, `provider.mjs`: authenticated Google Places proxy and data normalization.
- `tests/*.test.mjs`: automated checks.
- `build-standalone.py`, `scripts/build-worker.py`: dependency-free builds.
- `dist/assets/chargehood-logo.png`: charging-cable logo.

- `server/community.mjs` handles report access and shared queue holds. `server/planning.mjs` calculates partial charging paths.
