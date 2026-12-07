import { createFileRoute } from "@tanstack/react-router";
import { CustomerHomePreview } from "@/features/customer-home-preview/CustomerHomePreview";

export const Route = createFileRoute("/customer-preview")({
  ssr: false,
  component: CustomerHomePreview,
});
