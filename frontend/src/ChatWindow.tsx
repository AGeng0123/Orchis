import React from "react";
import { Card, CardBody } from "react-bootstrap";

export interface ChatWindowProps {
  messages: string[];
}

export const ChatWindow: ChatWindowProps = ({ messages }) => (
  <Card>
    <Card.Body>
      {messages.map((m, i) => (
        <Card.Text key={i}>{m}</Card.Text>
      ))}
    </Card.Body>
  </Card>
);
