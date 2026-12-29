import React from "react";
import { ListGroup, Button } from "react-bootstrap";

export interface AgentListProps {
  agents: string[];
  onDelete: (name: string) => void;
  onCreate: (data: { name: string; systemPrompt?: string; model?: string }) => void;
}

export const AgentList: AgentListProps = ({ agents, onDelete, onCreate }) => (
  <ListGroup>
    <h5>Agents</h5>
    {agents.map((name) => (
      <ListGroup.Item key={name} className="mb-1">
        {name} &nbsp;
        <Button size="sm" onClick={() => onDelete(name)}>❌</Button>
      </ListGroup.Item>
    ))}
    <Button
      size="sm"
      variant="primary"
      onClick={() =>
        onCreate({ name: `NewAgent${agents.length + 1}` })
      }>
      + Add
    </Button>
  </ListGroup>
);
