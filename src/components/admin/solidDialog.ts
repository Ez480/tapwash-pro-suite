import type { CSSProperties } from "react";

// The default dialog panel is see-through glass. Admin detail dialogs need a solid panel
// (inline style beats the glass utility) and a dimmed area around it.
export const solidDialogStyle: CSSProperties = {
  background: "var(--color-card)",
  backdropFilter: "none",
  WebkitBackdropFilter: "none",
  boxShadow: "0 0 0 100vmax rgba(2, 6, 23, 0.5), 0 24px 60px rgba(2, 6, 23, 0.35)",
};
