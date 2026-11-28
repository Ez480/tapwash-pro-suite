export function normalizeOrderStatus(s: string | null | undefined) {
  const v = String(s ?? "pending").toLowerCase();
  if (["new", "created", "pending", "requested"].includes(v)) return "pending";
  if (["approved", "confirmed", "accepted", "assigned"].includes(v)) return "confirmed";
  if (["on_the_way", "on-the-way", "out_for_delivery"].includes(v)) return "on_the_way";
  if (["arrived", "delivered", "picked_up", "picked-up", "pickup", "collected", "courier_picked_up"].includes(v)) return "arrived";
  if (["in_progress", "in-progress", "washing", "processing", "started"].includes(v)) return "in_progress";
  if (["completed", "complete", "finished", "closed"].includes(v)) return "completed";
  return "pending";
}

export function orderIsClosed(s: string | null | undefined) {
  return ["cancelled", "canceled", "rejected"].includes(String(s ?? "").toLowerCase());
}

export function orderCanCancel(s: string | null | undefined) {
  if (orderIsClosed(s)) return false;
  const n = normalizeOrderStatus(s);
  return n === "pending" || n === "confirmed";
}

export function shortOrderId(id: string) {
  return String(id).slice(0, 8).toUpperCase();
}
