# AI API Failure Predictor

A production-style full-stack observability platform that monitors APIs, detects anomalies, predicts failures, and provides AI-generated root cause analysis — powered by Google Gemini.

---

## Tech Stack

- **Frontend**: React + Vite, Tailwind CSS, Recharts, Socket.io-client, Framer Motion
- **Backend**: Node.js (ESM), Express, MongoDB, Mongoose, Socket.io, node-cron
- **AI**: Google Gemini 1.5 Flash

---

## Setup

### 1. Clone & Install

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Environment Variables

Edit `backend/.env`:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/apilog
GEMINI_API_KEY=your_gemini_api_key_here
CLIENT_URL=http://localhost:5173
```

### 3. Get Gemini API Key

1. Go to https://aistudio.google.com/app/apikey
2. Create a new API key
3. Paste it in `backend/.env`

### 4. Start MongoDB

Make sure MongoDB is running locally on port 27017.

### 5. Run

```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

Open http://localhost:5173

---

## Features

- **Real-time Dashboard** — Live metrics, charts, logs via Socket.io
- **API Management** — Add, edit, delete, pause/resume monitoring
- **Auto Monitoring** — node-cron polls APIs every N seconds
- **Risk Score Engine** — Calculates 0-100 risk score from latency + failures + timeouts
- **AI Analysis** — Gemini explains root cause and suggests fixes (auto-triggered at risk > 50)
- **Alert System** — Critical/warning alerts with toast notifications
- **Simulation Endpoints** — `/simulate/slow`, `/simulate/error`, `/simulate/timeout`
- **Log Export** — CSV export from Logs page

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/services | List all APIs |
| POST | /api/services | Add new API |
| PUT | /api/services/:id | Update API |
| DELETE | /api/services/:id | Delete API |
| PATCH | /api/services/:id/toggle | Pause/Resume |
| GET | /api/logs | Get logs (filterable) |
| GET | /api/alerts | Get alerts |
| POST | /api/ai/analyze | Trigger AI analysis |
| GET | /simulate/slow | Simulates 5s delay |
| GET | /simulate/error | Returns 500 error |
| GET | /simulate/timeout | Simulates timeout |

---

## Demo Flow

1. Open http://localhost:5173
2. Go to **APIs** → Add API (e.g. `https://jsonplaceholder.typicode.com/posts`)
3. Watch **Dashboard** update in real time
4. Add a simulation endpoint (Simulate Error button)
5. Watch alerts fire and AI analysis trigger automatically
6. Go to **AI Insights** to see Gemini's root cause analysis
