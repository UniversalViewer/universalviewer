import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import Button, { TooltipAlign, TooltipPlacement } from "./Button";

interface PopoverProps {
  label: string;
  trigger: React.ReactNode;
  triggerClassName?: string;
  className?: string;
  placement?: TooltipPlacement;
  align?: TooltipAlign;
  dismissOnOutside?: boolean;
  children: React.ReactNode | ((close: () => void) => React.ReactNode);
}

export default function Popover({
  label,
  trigger,
  triggerClassName,
  className,
  placement = "bottom",
  align = "center",
  dismissOnOutside = true,
  children,
}: PopoverProps) {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  // Closing deliberately (esc, or choosing something) returns focus to the trigger
  const close = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

  // On open, move focus into the panel, unless content has already taken it with autoFocus
  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    if (panel && !panel.contains(document.activeElement)) {
      panel.focus();
    }
  }, [open]);

  // Click outside closes
  useEffect(() => {
    if (!open || !dismissOnOutside) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (!anchorRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown, true);
    return () =>
      document.removeEventListener("pointerdown", handlePointerDown, true);
  }, [open, dismissOnOutside]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return;

    if (e.key === "Escape") {
      e.stopPropagation();
      close();
      return;
    }

    // Keep keys typed in the panel away from UV's keyboard shortcuts (e.g. arrows for paging)
    if (panelRef.current?.contains(e.target as Node)) {
      e.stopPropagation();
    }
  };

  // Tabbing out of the trigger and panel closes it
  const handleBlur = (e: React.FocusEvent) => {
    if (!open || !dismissOnOutside) return;
    const next = e.relatedTarget as Node | null;
    if (next && !anchorRef.current?.contains(next)) {
      setOpen(false);
    }
  };

  const panelClasses = [
    "uv-popover",
    `uv-popover--${placement}`,
    `uv-popover--align-${align}`,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      ref={anchorRef}
      className="uv-popover-anchor"
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
    >
      <Button
        ref={triggerRef}
        className={triggerClassName}
        label={label}
        tooltipPlacement={placement}
        tooltipAlign={align}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((o) => !o)}
      >
        {trigger}
      </Button>

      {open && (
        <div
          ref={panelRef}
          id={panelId}
          className={panelClasses}
          role="dialog"
          aria-label={label}
          tabIndex={-1}
        >
          <div className="uv-popover__body">
            {typeof children === "function" ? children(close) : children}
          </div>
        </div>
      )}
    </div>
  );
}
