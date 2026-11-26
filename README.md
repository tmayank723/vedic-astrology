# Vedic Astrology

A web application for three Vedic astrology calculations:

1. **Vedic Astrology (Kundli)** — generates North Indian D1 Rashi and D9 Navamsa charts, planetary positions, whole-sign houses, Sripati houses, and Nakshatra details.
2. **Panchang** — calculates Vara, Tithi, Nakshatra, Yoga, Karana, sunrise, and sunset for a selected date and location.
3. **Vimshottari Dasha** — calculates the birth Mahadasha balance and Mahadasha/Antardasha timeline from the Moon's Nakshatra.

The app has a React frontend and an Express API. It does not use a database or persist submitted birth details; calculations are performed for each API request.

## Requirements

- Node.js 18 or newer
- npm
- A Google Maps JavaScript API key with the Maps JavaScript API and Places API (New) enabled

## Project structure

```text
.
├── backend/
│   ├── index.js                   # API entry point
│   └── src/
│       ├── app.js                 # Express app, middleware, and API docs
│       ├── openapi.js             # OpenAPI specification
│       ├── routes/
│       │   └── calculations.js    # Request validation and calculation routes
│       ├── vedic.js               # Astronomy and astrology calculations
│       └── vedic.test.js          # Backend tests
├── frontend/
│   ├── src/
│   │   ├── VedicApp.jsx           # Forms and calculation results
│   │   ├── GooglePlaceAutocomplete.jsx
│   │   ├── timezone.js            # IANA time-zone and UTC offset helpers
│   │   ├── app.css
│   │   └── timezone.test.js
│   └── index.html
└── README.md
```

## Local development

### 1. Configure the backend

From the `backend/` directory, install dependencies and create a local environment file:

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

The backend environment variables are:

```dotenv
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
```

Start the API:

```powershell
npm run dev
```

The backend is available at `http://localhost:5000` by default.

### 2. Configure the frontend

Open a second terminal and run:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
```

Set the frontend variables in `frontend/.env`:

```dotenv
VITE_API_URL=http://localhost:5000/api
VITE_GOOGLE_MAPS_API_KEY=replace_with_your_google_maps_key
```

The Google Maps key is used by the browser. Restrict it to the Maps JavaScript API and Places API (New), and add the local/deployed website referrers in Google Cloud Console. Do not commit a private or unrestricted key.

Start the frontend:

```powershell
npm run start
```

Open [http://localhost:5173](http://localhost:5173).

### Address and time-zone behavior

Kundli and Panchang require choosing a result from Google Places; the app uses the selected place's formatted address and coordinates. It detects the place's IANA time zone (for example, `Asia/Kolkata`) and displays that name in the form. The API receives the UTC offset calculated for the entered local date and time, including daylight-saving changes. Vimshottari uses the browser's local IANA time zone.

## Production

Build the frontend:

```powershell
cd frontend
npm run build
```

The production files are written to `frontend/dist/`. To preview that build locally:

```powershell
npm run preview
```

Start the API in production from `backend/`:

```powershell
npm start
```

### Deploy the backend to Vercel

Create a separate Vercel project for the API and set its **Root Directory** to
`backend`. The backend is configured as an ES module and exposes the Express
app through `backend/api/index.js`; `backend/vercel.json` routes API requests
to that serverless function. Add `CLIENT_ORIGIN` in the Vercel project
environment variables, set to the deployed frontend's origin.

Set `PORT` and `CLIENT_ORIGIN` to match the deployment environment. Set `VITE_API_URL` to the deployed API base URL before building the frontend.

## API

The API base URL is `http://localhost:5000/api` by default.

- Interactive Swagger UI: [http://localhost:5000/api/docs/](http://localhost:5000/api/docs/)
- OpenAPI JSON: [http://localhost:5000/api/openapi.json](http://localhost:5000/api/openapi.json)
- `GET /api/health` — returns API status.
- `POST /api/calculations/kundli` — generates D1 and D9 Kundli data.
- `POST /api/calculations/panchang` — generates a daily Panchang.
- `POST /api/calculations/vimshottari` — generates a Vimshottari Dasha timeline.

All calculation requests and responses use JSON. Dates use `YYYY-MM-DD`; times use 24-hour `HH:mm`. The `utcOffsetMinutes` value is an integer offset from UTC in minutes (for example, `330` means UTC+05:30).

### Kundli request

`POST /api/calculations/kundli`

```json
{
  "name": "Aarav",
  "birthDate": "1995-08-12",
  "birthTime": "08:30",
  "utcOffsetMinutes": 330,
  "birthPlace": "Pune, India",
  "latitude": 18.5204,
  "longitude": 73.8567
}
```

The response is returned under `kundli` and includes the ascendant, Moon placement, nine grahas, D1 houses, D9 Navamsa ascendant/planets/houses, chart system, and calculation limitations. Planet data includes sign, degree, house, Sripati house, motion status, Nakshatra, Pada, and Nakshatra lord.

### Panchang request

`POST /api/calculations/panchang`

```json
{
  "date": "2026-11-26",
  "utcOffsetMinutes": 330,
  "location": "Pune, India",
  "latitude": 18.5204,
  "longitude": 73.8567
}
```

The response is returned under `panchang` and includes local sunrise/sunset, Vara, Tithi, Nakshatra and Pada, Yoga, Karana, and Sun/Moon signs.

### Vimshottari request

`POST /api/calculations/vimshottari`

```json
{
  "name": "Aarav",
  "birthDate": "1995-08-12",
  "birthTime": "08:30",
  "utcOffsetMinutes": 330
}
```

`name` is optional for this endpoint. The response is returned under `vimshottari` and includes the Moon sign and Nakshatra, balance at birth, current periods when available, and the Mahadasha/Antardasha timeline.

Invalid input returns a JSON error with HTTP 400. A calculation that cannot be produced for the requested date/location may return HTTP 422; unexpected server errors return HTTP 500.

## Tests

Run backend tests:

```powershell
cd backend
npm test
```

Run frontend time-zone tests:

```powershell
cd frontend
npm test
```

## Calculation notes

- Planetary positions, lunar positions, houses, nodes, sunrise, and sunset use the [`@swisseph/node`](https://www.npmjs.com/package/@swisseph/node) Swiss Ephemeris library for high-precision calculations and better results. The sidereal calculations use the Lahiri ayanamsha.
- D1 and D9 sign houses use the whole-sign system. D1 planetary positions also include Sripati house placements.
- Rahu and Ketu are calculated from the mean lunar node.
- Vimshottari periods use 365.2425-day years; displayed dates are approximate.
- These results are for informational purposes, not professional or scientific predictions.

## Troubleshooting

- **Google address suggestions do not load:** check that `VITE_GOOGLE_MAPS_API_KEY` is set in `frontend/.env`, that the Maps JavaScript API and Places API (New) are enabled, and that the key's website referrer restrictions include the current frontend URL. Restart the frontend after changing its environment file.
- **The API returns an HTML page or an outdated Kundli response:** make sure the current backend is running from this project's `backend/` directory with `npm run dev`. If an older server process is already bound to port 5000, stop that specific process before restarting the current backend.
- **The frontend cannot reach the API:** verify that the backend is running, `VITE_API_URL` points to the API base URL, and `CLIENT_ORIGIN` matches the frontend origin. Restart Vite after changing frontend environment variables.
- **Timezone is blank:** select a Google Places suggestion first. The IANA time zone is detected from the selected coordinates.
