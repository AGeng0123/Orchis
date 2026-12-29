// ---------------------------------------------------------------
// frontend/src/api.ts
// ---------------------------------------------------------------
export const apiBase = import.meta.env.VITE_API_BASE || "http://localhost:4000";

export async function apiRequest(endpoint: string, body?: any) {
  const url = new URL(endpoint, apiBase).href;
  const opts: RequestInit = {
    method: body ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      // the browser will NOT see FREEAI_API_KEY – the backend uses it
    },
    body: body ? JSON.stringify(body) : undefined,
  };
  const resp = await fetch(url, opts);
  if (!resp.ok) {
    const txt = await resp.text();
    throw new Error(`API ${resp.status}: ${txt}`);
  }
  return resp.json();
}

/* ---------- Agent CRUD ---------- */
export async function listAgents() { return apiRequest("/api/agents"); }
export async function createAgent(data: { name: string; systemPrompt?: string; model?: string }) {
  return apiRequest("/api/agents", data);
}
export async function deleteAgent(name: string) {
  return apiRequest(`/api/agents/${name}`, {});
}
export async function switchModel(name: string, model: string) {
  return apiRequest(`/api/agents/${name}/switch-model`, { model });
}

/* ---------- Chat & autonomous ---------- */
export async function sendMessage(text: string, agentId = "orchestrator") {
  return apiRequest("/api/chat", { text, agentId });
}
export async function startPoll(name: string, interval = 5000) {
  return apiRequest(`/api/agents/${name}/start-poll`, { interval });
}
export async function stopPoll(name: string) {
  return apiRequest(`/api/agents/${name}/stop-poll`, {});
}
