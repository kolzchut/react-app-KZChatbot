import * as React from "react";
import { cn } from "@/lib/utils";
import "./Popover.css";

interface PopoverProps {
  isChatOpen: boolean;
  onClose: () => void;
  labelledById: string;
  children: React.ReactNode;
}

const Popover: React.FC<PopoverProps> = ({ isChatOpen, onClose, labelledById, children }) => {
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  // The element that had focus when the dialog opened (the launcher, or the
  // on-page question box), so focus can go back to it when the dialog closes.
  const openerRef = React.useRef<HTMLElement | null>(null);
  const wasOpenRef = React.useRef(false);

  // Drive the native modal from the open state. showModal() gives us focus
  // containment and page inertness.
  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isChatOpen && !dialog.open) {
      const active = document.activeElement;
      openerRef.current = active instanceof HTMLElement && active !== document.body ? active : null;
      dialog.showModal();
    } else if (!isChatOpen && dialog.open) {
      dialog.close();
    }

    // Return focus to the opener ourselves. The browser's own dialog focus
    // restoration does not cover every close (Escape fires before React
    // re-renders), and when it misses, focus is left on <body>.
    if (!isChatOpen && wasOpenRef.current) {
      const opener = openerRef.current;
      openerRef.current = null;
      if (opener && opener.isConnected) {
        opener.focus();
      }
    }
    wasOpenRef.current = isChatOpen;
  }, [isChatOpen]);

  // Keep Redux in sync when the dialog closes itself (Escape fires `cancel`).
  const handleCancel = () => onClose();

  return (
    <dialog
      ref={dialogRef}
      className="popover-overlay"
      aria-modal="true"
      aria-labelledby={labelledById}
      onCancel={handleCancel}
    >
      {isChatOpen && children}
    </dialog>
  );
};

const PopoverContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & {
    align?: "start" | "center" | "end";
    sideOffset?: number;
  }
>(({ className, children, style, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn(
        "popover-content",
        className,
      )}
      style={{
        ...style
      }}
      {...props}
    >
      {children}
    </div>
  );
});
PopoverContent.displayName = "PopoverContent";

export { Popover, PopoverContent };
