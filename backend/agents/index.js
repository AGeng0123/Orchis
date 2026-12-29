// ---------------------------------------------------------------
// backend/agents/index.js
// ---------------------------------------------------------------
const agents = new Map();

export function list() {
  return Array.from(agents.values());
}

export function get(name) {
  return agents.get(name) || null;
}

export function create({ name, systemPrompt = "You are a helpful coding assistant.", model = "gpt-4" }) {
  agents.set(name, { name, systemPrompt, model, history: [] });
}

export function delete_(name) {
  agents.delete(name);
}

export function setModel(name, model) {
  const a = agents.get(name);
  if (a) a.model = model;
}
