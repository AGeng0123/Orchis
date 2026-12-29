// ---------------------------------------------------------------
// backend/server.js
// ---------------------------------------------------------------
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import agents from "./agents/index.js";

dotenv.config();

const app = express();
app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:3000" }));
app.use(express.json());

/**
 * FreeAI helper – wraps the public FreeAI endpoint.
 * The real URL/format may differ; adjust to the actual FreeAI API.
 */
async function freeAIChat({ model, messages }) {
  const resp = await fetch("https://api.freeai.io/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.FREEAI_API_KEY}`, // ← your secret
    },
    body: JSON.stringify({ model, messages }),
  });
  if (!resp.ok) {
    const txt = await resp.text();
    throw new Error(`FreeAI ${resp.status}: ${txt}`);
  }
  return resp.json();
}

/* ------------------- Agent CRUD ------------------- */

app.get("/api/agents", (req, res) => res.json(agents.list()));
app.post("/api/agents", (req, res) => {
  const { name, systemPrompt, model } = req.body;
  if (!name) return res.status(400).json({ error: "name required" });
  agents.create({ name, systemPrompt, model });
  res.json({ ok: true, agent: agents.get(name) });
});
app.delete("/api/agents/:name", (req, res) => {
  agents.delete(req.params.name);
  res.json({ ok: true });
});
app.post("/api/agents/:name/switch-model", (req, res) => {
  const { model } = req.body;
  agents.setModel(req.params.name, model);
  res.json({ ok: true, model: agents.get(req.params.name).model });
});

/* ------------------- Orchestration ------------------- */

// User sends a message → system finds the “orchestrator” agent (or creates one)
app.post("/api/chat", async (req, res) => {
  const { text, agentId = "orchestrator" } = req.body;
  const agent = agents.get(agentId);
  if (!agent) return res.status(404).json({ error: "agent not found" });

  // Preserve conversation history per‑agent in memory (use DB/Redis in prod)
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

    // Echo reply back; you could also dispatch to other agents here
    res.json({ reply, agentId, history });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

/* ------------------- Autonomous polling ------------------- */

// Simple background job that lets an agent “think” every N ms
let polls = {};
app.post("/api/agents/:name/start-poll", (req, res) => {
  const { interval = 5000 } = req.body; // ms
  if (polls[req.params.name]) clearInterval(polls[req.params.name]);
  polls[req.params.name] = setInterval(async () => {
    const a = agents.get(req.params.name);
    if (!a) return clearInterval(polls[req.params.name]);
    // Example: ask the agent to reflect on its last message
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
          console.error(e);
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

const PORT = process.env.BACKEND_PORT || 4000;
app.listen(PORT, () => console.log(`Orchis backend listening on ${PORT}`));
