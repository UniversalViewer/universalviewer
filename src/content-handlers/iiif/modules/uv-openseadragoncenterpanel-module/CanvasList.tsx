import React from "react";

export interface CanvasListItem {
  index: number;
  label: string;
}

interface Props {
  items: CanvasListItem[];
  onSelect: (index: number) => void;
}

const CanvasList: React.FC<Props> = ({ items, onSelect }) => (
  <ul className="uv-canvas-list">
    {items.map((item) => (
      <li key={item.index}>
        <button
          type="button"
          className="uv-canvas-list__item"
          onClick={() => onSelect(item.index)}
        >
          <span className="uv-canvas-list__index">{item.index + 1}</span>
          {item.label && (
            <span className="uv-canvas-list__label">{item.label}</span>
          )}
        </button>
      </li>
    ))}
  </ul>
);

export default CanvasList;
