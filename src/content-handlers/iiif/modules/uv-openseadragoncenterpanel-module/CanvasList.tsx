import React, { useLayoutEffect, useRef } from "react";
export interface CanvasListItem {
  index: number;
  label: string;
}

interface Props {
  items: CanvasListItem[];
  currentIndices: number[]; // two in 2-up mode
  onSelect: (index: number) => void;
}

const CanvasList: React.FC<Props> = ({ items, currentIndices, onSelect }) => {
  const listRef = useRef<HTMLUListElement>(null);

  // Use layout effect so it's already scrolled to when first rendered rather than jumping (JM todo: we should also be using this in the thumbnail component)
  useLayoutEffect(() => {
    const list = listRef.current;
    const row = list?.querySelector<HTMLButtonElement>(
      `[data-index="${currentIndices[0]}"]`
    );
    if (!list || !row) return;

    const scroller = list.closest<HTMLElement>(".uv-popover__body");
    if (scroller) {
      const rowBox = row.getBoundingClientRect();
      const scrollerBox = scroller.getBoundingClientRect();
      scroller.scrollTop +=
        rowBox.top -
        scrollerBox.top -
        (scroller.clientHeight - rowBox.height) / 2;
    }

    row.focus({ preventScroll: true });
  }, []);

  return (
    <ul className="uv-canvas-list" ref={listRef}>
      {items.map((item) => {
        const isCurrent = currentIndices.includes(item.index);
        return (
          <li key={item.index}>
            <button
              type="button"
              className={
                "uv-canvas-list__item" +
                (isCurrent ? " uv-canvas-list__item--current" : "")
              }
              data-index={item.index}
              aria-current={isCurrent ? "true" : undefined}
              onClick={() => onSelect(item.index)}
            >
              <span className="uv-canvas-list__index">{item.index + 1}</span>
              {item.label && (
                <>
                  <span className="sr-only">, </span>
                  <span className="uv-canvas-list__label">{item.label}</span>
                </>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
};

export default CanvasList;
