# CoachFlow 🎓

> AI-powered WhatsApp Lead Automation for Indian Coaching Centres

CoachFlow connects to WhatsApp Business through Meta Cloud API, automatically answers student inquiries using GPT-4o-mini, captures leads into a CRM dashboard, and sends timed follow-up messages — all for ₹1,000/month.

---

## Architecture

```
coachflow/
├── backend/          FastAPI + PostgreSQL + APScheduler
└── frontend/         Next.js 14 + Tailwind CSS
```

### Tech Stack

| Layer | Technology |
|---|---|
| Backend API | Python 3.12, FastAPI, SQLAlchemy 2.0 |
| Database | PostgreSQL 16 |
| WhatsApp | Meta WhatsApp Cloud API |
| AI | OpenAI GPT-4o-mini |
| Payments | Razorpay Subscriptions |
| Frontend | Next.js 14, Tailwind CSS, TypeScript |
| Hosting | Railway (recommended) |

---

## Quick Start (Local)

### Prerequisites
- Docker & Docker Compose
- Python 3.12+
- Node.js 20+

### 1. Clone and configure

```bash
git clone <your-repo>
cd coachflow

# Backend env
cp backend/.env.example backend/.env
# → Edit backend/.env with your API keys and Meta webhook settings

# Frontend env
cp frontend/.env.local.example frontend/.env.local
# → Edit frontend/.env.local
```

### 2. Start PostgreSQL

```bash
docker-compose up -d db
```

### 3. Run the backend

```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
python -m uvicorn app.main:app --reload --port 8000
```

API docs available at: http://localhost:8000/docs

### 4. Run the frontend

```bash
cd frontend
npm install
npm run dev
```

App available at: http://localhost:3000

For an existing database created before the Meta Cloud API migration, back it
up first. If Alembic has not tracked that database yet, run
`alembic stamp 0001_initial` once, then `alembic upgrade head` to apply the
credential schema change. Old 360dialog credentials cannot be reused as Meta
access tokens; each tenant must reconnect using Meta credentials.

To receive real messages locally, Meta needs a public HTTPS callback URL
pointing to `/api/webhook`. Configure `META_APP_SECRET` and
`META_WEBHOOK_VERIFY_TOKEN` in `backend/.env`, then set the callback and
`messages` webhook field in the Meta app. Each connected WhatsApp Business
Account also needs an approved `coachflow_followup` English template with body
parameters in the form `Update from {{1}}: {{2}}` for scheduled follow-ups.

---

## Required Accounts (Manual Setup)

| Service | Purpose | Cost |
|---|---|---|
| [OpenAI](https://platform.openai.com) | GPT-4o-mini replies | ~₹0.10/conversation |
| [Meta for Developers](https://developers.facebook.com/apps/) | WhatsApp Cloud API | Meta message fees |
| [Razorpay](https://razorpay.com) | Recurring billing | 2% per transaction |
| [Railway](https://railway.app) | Hosting | ~₹1,200/month |

See `SETUP_GUIDE.html` for step-by-step instructions for each.

---

## Key API Endpoints

```
POST /api/auth/register          → Register + start 30-day trial
POST /api/auth/login             → Login → JWT
GET  /api/auth/me                → Current tenant profile

GET  /api/leads                  → List leads (filter by status/search)
PATCH /api/leads/{id}            → Update lead status/notes
GET  /api/leads/{id}/messages    → Full conversation history

PUT  /api/setup/config           → Save bot config (courses, FAQs, timings)
POST /api/setup/connect-whatsapp → Connect Meta Cloud API credentials

POST /api/billing/subscribe      → Create Razorpay subscription
POST /api/billing/webhook        → Razorpay lifecycle events

GET  /api/reports/dashboard-stats → Stats cards
GET  /api/reports/weekly         → Weekly summary

GET/POST /api/webhook            → Verify Meta callback / receive WhatsApp events
```

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `SECRET_KEY` | JWT signing key (min 32 chars) |
| `OPENAI_API_KEY` | OpenAI API key |
| `META_GRAPH_API_VERSION` | Meta Graph API version |
| `META_APP_SECRET` | Meta app secret used to validate webhook signatures |
| `META_WEBHOOK_VERIFY_TOKEN` | Verify token configured on the Meta app webhook |
| `META_FOLLOWUP_TEMPLATE_NAME` | Approved follow-up template available in each connected WABA |
| `META_FOLLOWUP_TEMPLATE_LANGUAGE` | Language code for the approved follow-up template |
| `RAZORPAY_KEY_ID` | Razorpay public key |
| `RAZORPAY_KEY_SECRET` | Razorpay secret key |
| `RAZORPAY_PLAN_ID` | Razorpay plan ID (₹1,000/month) |
| `RAZORPAY_WEBHOOK_SECRET` | Razorpay webhook HMAC secret |
| `FRONTEND_URL` | Frontend origin for CORS |

### Frontend (`frontend/.env.local`)

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_API_URL` | Backend API URL |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Razorpay public key (same as backend) |

---

## Deployment (Railway)

```bash
# 1. Push to GitHub
# 2. railway.app → New Project → Deploy from GitHub
# 3. Add PostgreSQL plugin
# 4. Set environment variables
# 5. Set start command:
#    Backend:  uvicorn app.main:app --host 0.0.0.0 --port $PORT
#    Frontend: node server.js
```

---

## License

MIT — build freely, sell openly.

## Whatsapp details for app setup

WHATSAPP CREDS FOR COACHFLOW

Phone no. +1 (555) 648-1451
Phone no. ID: 1497412210120826
App ID: 4457865341097749
Token: EAAQZAPXRABtEBTMbI9K04KMjoMhikKjeBFlsEs9iZCsymnB5PYeDYCSb0bVoOSNekOSq6ELuNWpmeBROlRasa5cVD7qZBQTsHZBYp55YbCK0kkUb5CDpZCOHo5rfJZAf0G8C1iA9r2MncBnn7nKMkEnOWyZCTiVIXsJTfxnDHIsfYZA1kLqSeSTrdarjZA5R9nUKQCIQtGr9P95dK2wQJHEdlOwdSZCCa6nIz7SGZABfANdQpVpRZBmAYYlrU2ZCl5k4qI6jgkh7EbUYelwCTGPkzA6XFCgZDZD