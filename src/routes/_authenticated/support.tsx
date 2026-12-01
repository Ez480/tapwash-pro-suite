import { createFileRoute } from "@tanstack/react-router";
import { AppTopbar } from "@/components/app/Shell";
import { CustomerChatThread } from "@/components/app/CustomerChat";
import { useSession } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { shortOrderId } from "@/lib/order-status";

export const Route = createFileRoute("/_authenticated/support")({
  validateSearch: (search: Record<string, unknown>) => ({ order: typeof search.order === "string" ? search.order : undefined, pay: typeof search["pay"] === "string" ? search["pay"] : undefined }),
  component: CustomerSupportPage,
});

function CustomerSupportPage() {
  const { user } = useSession();
  const { pick } = useI18n();
  const { order, pay } = Route.useSearch();
  const orderLabel = order ? shortOrderId(order) : "";
  return <div className="min-h-screen bg-background">
    <AppTopbar title={pick("Customer service", "خدمة العملاء")} />
    <main className="mx-auto w-full max-w-2xl px-3 py-4 sm:px-6">
      {user ? <CustomerChatThread
        customerId={user.id}
        threadKey={order ? "order:" + order : "general"}
        isAdmin={false}
        title={order ? pick("Customer service", "خدمة العملاء") + " · " + pick("Order #", "طلب #") + orderLabel : pick("Customer service", "خدمة العملاء")}
        subtitle={pick("TapWash team", "فريق TapWash")}
        avatarUrl="/icons/tapwash-logo.svg"
        {...(order ? { firstMessage: pick("Order number: #", "رقم الطلب: #") + orderLabel + (pay ? pick(". I want to confirm my payment.", " · عايز أأكد الدفع.") : "") } : {})}
        onBack={() => window.history.back()}
      /> : null}
    </main>
  </div>;
}
