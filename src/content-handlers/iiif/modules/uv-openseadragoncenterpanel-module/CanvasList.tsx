import React, { useLayoutEffect, useRef } from "react";
export interface CanvasListItem {
  index: number;
  label: string;
}

interface Props {
  label: string; // the grid's accessible name
  items: CanvasListItem[];
  currentIndices: number[]; // two in 2-up mode
  onSelect: (index: number) => void;
}

// https://www.w3.org/WAI/ARIA/apg/patterns/grid/
// Single column ARIA grid: one tab stop, arrow keys move between rows.

const CanvasList: React.FC<Props> = ({
  label,
  items,
  currentIndices,
  onSelect,
}) => {
  const gridRef = useRef<HTMLDivElement>(null);

  // Use layout effect so it's already scrolled to when first rendered rather than jumping (JM todo: we should also be using this in the thumbnail component)
  useLayoutEffect(() => {
    const grid = gridRef.current;
    const row = grid?.querySelector<HTMLButtonElement>(
      `[data-index="${currentIndices[0]}"]`
    );
    if (!grid || !row) return;

    const scroller = grid.closest<HTMLElement>(".uv-popover__body");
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

  const handleFocus = (e: React.FocusEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (!target.matches(".uv-canvas-list__item")) return;

    gridRef.current
      ?.querySelectorAll<HTMLButtonElement>(
        '.uv-canvas-list__item[tabindex="0"]'
      )
      .forEach((b) => {
        if (b !== target) b.tabIndex = -1;
      });
    target.tabIndex = 0;
  };

  // Roughly one visible page of rows, keeping one row of overlap for context
  const rowsPerPage = (row: HTMLElement) => {
    const scroller = row.closest<HTMLElement>(".uv-popover__body");
    if (!scroller) return 10;
    return Math.max(
      1,
      Math.floor(scroller.clientHeight / row.offsetHeight) - 1
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const grid = gridRef.current;
    if (!grid) return;

    const buttons = grid.querySelectorAll<HTMLButtonElement>(
      ".uv-canvas-list__item"
    );
    const position = Array.prototype.indexOf.call(buttons, e.target);
    if (position === -1) return;

    const last = buttons.length - 1;
    let next: number;

    switch (e.key) {
      case "ArrowDown":
        next = Math.min(position + 1, last);
        break;
      case "ArrowUp":
        next = Math.max(position - 1, 0);
        break;
      case "PageDown":
        next = Math.min(position + rowsPerPage(buttons[position]), last);
        break;
      case "PageUp":
        next = Math.max(position - rowsPerPage(buttons[position]), 0);
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = last;
        break;
      default:
        return;
    }

    e.preventDefault();
    buttons[next].focus();
  };

  return (
    <div
      className="uv-canvas-list"
      role="grid"
      aria-label={label}
      ref={gridRef}
      onFocus={handleFocus}
      onKeyDown={handleKeyDown}
    >
      {items.map((item) => {
        const isCurrent = currentIndices.includes(item.index);
        return (
          <div className="uv-canvas-list__row" role="row" key={item.index}>
            <div role="gridcell">
              <button
                type="button"
                className={
                  "uv-canvas-list__item" +
                  (isCurrent ? " uv-canvas-list__item--current" : "")
                }
                data-index={item.index}
                tabIndex={item.index === currentIndices[0] ? 0 : -1}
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
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default CanvasList;
