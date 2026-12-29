// ---------------------------------------------------------------
// backend/server.js
// ---------------------------------------------------------------
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";
import agents from "./agents/index.js";

dotenv.config();

const app = express();

// Security middleware
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:3000" }));

// Rate limiter
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100 });
app.use(limiter);

// Body parsing
app.use(express.json({ limit: "10kb" }));

/**
 * FreeAI helper – wraps the public FreeAI endpoint.
 * Adjust the URL/model names to match the actual FreeAI API.
 */
async function freeAIChat({ model, messages }) {
  const resp = await fetch("https://api.freeai.io/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.FREEAI_API_KEY}`,
    },
    body: JSON.stringify({ model, messages }),
  });
  if (!resp.ok) {
    const txt = await resp.text();
    throw new Error(`FreeAI ${resp.status}: ${txt}`);
  }
  return resp.json();
}

// ---------- Helper: validate agent data ----------
function validateAgent(data) {
  if (!data || typeof data.name !== "string") return false;
  return true;
}

// ---------- Agent CRUD ----------
app.get("/api/agents", (req, res) => {
  res.json(agents.list());
});

app.post("/api/agents", (req, res) => {
  const { name, systemPrompt, model } = req.body;
  if (!name || typeof name !== "string") {
    return res.status(400).json({ error: "name is required and must be a string" });
  }
  if (systemPrompt && typeof systemPrompt !== "string") {
    return res.status(400).json({ error: "systemPrompt must be a string" });
  }
  if (model && typeof model !== "string") {
    return res.status(400).json({ error: "model must be a string" });
  }
  agents.create({ name, systemPrompt: systemPrompt || "You are a helpful coding assistant.", model: model || "gpt-4" });
  res.json({ ok: true, agent: agents.get(name) });
});

app.delete("/api/agents/:name", (req, res) => {
  const removed = agents.delete(req.params.name);
  if (!removed) return res.status(404).json({ error: "agent not found" });
  res.json({ ok: true });
});

app.post("/api/agents/:name/switch-model", (req, res) => {
  const { model } = req.body;
  if (!model || typeof model !== "string") {
    return res.status(400).json({ error: "model is required and must be a string" });
  }
  agents.setModel(req.params.name, model);
  res.json({ ok: true, model: agents.get(req.params.name).model });
});

// ---------- Orchestration ----------
app.post("/api/chat", async (req, res) => {
  const { text, agentId = "orchestrator" } = req.body;
  if (!text || typeof text !== "string") {
    return res.status(400).json({ error: "text is required and must be a string" });
  }
  const agent = agents.get(agentId);
  if (!agent) return res.status(404).json({ error: "agent not found" });

  let history = agent.history ?? [];
  history.push({ role: "user", content: text });

  try {
    const completion = await freeAIChat({
      model: agent.model,
      messages: [
        { role: "system", content: agent.systemPrompt },
        ...history,
      ],
    });

    const reply = completion.choices[0].message.content;
    history.push({ role: "assistant", content: reply });
    agent.history = history;

    res.json({ reply, agentId, history });
  } catch (e) {
    console.error("Chat error:", e);
    res.status(500).json({ error: e.message || "Unknown error" });
  }
});

// ---------- Autonomous polling ----------
let polls = {};

app.post("/api/agents/:name/start-poll", (req, res) => {
  const { interval = 5000 } = req.body;
  if (typeof interval !== "number" || interval <= 0) {
    return res.status(400).json({ error: "interval must be a positive number" });
  }
  if (polls[req.params.name]) clearInterval(polls[req.params.name]);
  polls[req.params.name] = setInterval(async () => {
    const a = agents.get(req.params.name);
    if (!a) return clearInterval(polls[req.params.name]);
    if (a.history.length) {
      const last = a.history[a.history.length - 1];
      if (last.role === "assistant") {
        try {
          const comp = await freeAIChat({
            model: a.model,
            messages: [
              { role: "system", content: a.systemPrompt },
              { role: "user", content: "Reflect on your last answer and suggest a next step." },
            ],
          });
          a.history.push({
            role: "assistant",
            content: comp.choices[0].message.content,
          });
          console.log(`[autonomous] ${req.params.name}:`, comp.choices[0].message.content);
        } catch (e) {
          console.error(`[autonomous error] ${req.params.name}:`, e);
        }
      }
    }
  }, interval);
  res.json({ ok: true, interval });
});

app.post("/api/agents/:name/stop-poll", (req, res) => {
  clearInterval(polls[req.params.name]);
  delete polls[req.params.name];
  res.json({ ok: true });
});

// Global error handler
app.use((err, _req, res, _next) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ error: err.message || "Internal server error" });
});

const PORT = process.env.BACKEND_PORT || 4000;
app.listen(PORT, () => console.log(`Orchis backend listening on ${PORT}`));
