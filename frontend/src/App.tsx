import React, { useState, useEffect } from "react";
import { Container, Button, Input, Select, Row, Col, ListGroup } from "react-bootstrap";
import { listAgents, createAgent, deleteAgent, switchModel, sendMessage, startPoll, stopPoll } from "./api";
import { ModelPicker } from "./ModelPicker";
import { AgentList } from "./AgentList";
import { ChatWindow } from "./ChatWindow";

export default function App() {
  const [agents, setAgents] = useState<string[]>([]);
  const [selected, setSelected] = useState<string>("orchestrator");
  const [messages, setMessages] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [model, setModel] = useState("gpt-4");

  useEffect(() => {
    fetchAgents();
  }, []);

  async function fetchAgents() {
    const data = await listAgents();
    setAgents(data.map((a: any) => a.name));
    if (!agents.includes(selected)) setSelected(agents[0] || "orchestrator");
  }

  const handleSend = async () => {
    if (!input.trim()) return;
    const reply = await sendMessage(input, selected);
    setMessages((m) => [...m, `You: ${input}`, `${selected}: ${reply.reply}`]);
    setInput("");
    // optionally update model picker if the agent switched model
    setModel(reply.agent === selected ? reply.model : model);
  };

  const startAuto = async () => {
    await startPoll(selected, 5000);
  };

  return (
    <Container fluid>
      <h1>Orchis – Coding Agents Orchestrator</h1>

      <Row className="mb-3">
        <Col>
          <Select
            onChange={(e) => setSelected(e.target.value)}
            defaultValue={selected}
          >
            {agents.map((a) => <Select.Item key={a} value={a}>{a}</Select.Item>)}
          </Select>
        </Col>
        <Col>
          <Button onClick={startAuto}>Start autonomous</Button>
          <Button onClick={stopPoll}>Stop autonomous</Button>
        </Col>
      </Row>

      <ModelPicker selectedModel={model} onChange={setModel} />

      <ChatWindow messages={messages} />

      <Row className="mt-3">
        <Col size={8}>
          <Input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a message…"
          />
        </Col>
        <Col size={2}>
          <Button onClick={handleSend}>Send</Button>
        </Col>
      </Row>

      <AgentList agents={agents} onDelete={deleteAgent} onCreate={createAgent} />
    </Container>
  );
}
