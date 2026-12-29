# Orchis – Coding Agents Orchestrator

A full‑stack orchestrator that lets you create, manage, and collaborate with multiple AI coding agents.

## Features

- **Agent CRUD** – Create, list, delete agents via REST.
- **Model switching** – Change the FreeAI model on‑the‑fly per agent.
- **Autonomous polling** – Agents reflect on their last answer every N seconds.
- **Collaboration** – Agents can talk to you and to each other (extend the `/api/chat` route).
- **Secret‑safe** – The FreeAI API key lives only on the backend.

## Getting started

1. Clone the repo.
2. Set the `FREEAI_API_KEY` environment variable.
3. Install dependencies and run:

```bash
# backend
cd backend
npm install express cors dotenv
node server.js

# frontend
cd frontend
npm install
npm run dev
```

## Architecture

- **Backend** – Node/Express, in‑memory agent store (replace with DB for production).
- **Frontend** – React + Vite, talks to the backend via fetch.

## Next steps

- Add WebSockets for real‑time collaboration.
- Persist agent memory with SQLite or Redis.
- Add file‑sharing and agent‑to‑agent messaging.
