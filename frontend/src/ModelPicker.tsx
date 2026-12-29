import React from "react";
import { Select } from "react-bootstrap";

export interface ModelPickerProps {
  selectedModel: string;
  onChange: (model: string) => void;
}

export const ModelPicker: ModelPickerProps = ({ selectedModel, onChange }) => (
  <Select
    onChange={(e) => onChange(e.target.value)}
    defaultValue={selectedModel}
  >
    <Select.Item value="gpt-4">gpt‑4</Select.Item>
    <Select.Item value="gpt-3.5-turbo">gpt‑3.5‑turbo</Select.Item>
    <Select.Item value="claude-3-opus">Claude 3 Opus</Select.Item>
    {/* add any other FreeAI‑supported models you have access to */}
  </Select>
);
