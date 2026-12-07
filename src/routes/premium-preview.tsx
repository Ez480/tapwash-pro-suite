import { createFileRoute } from "@tanstack/react-router";
import { PremiumPreview } from "@/features/premium-preview/PremiumPreview";

export const Route = createFileRoute("/premium-preview")({
  ssr: false,
  component: PremiumPreview,
});
