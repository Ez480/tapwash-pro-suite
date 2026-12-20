import { Link } from "@tanstack/react-router";

export function CustomerNfcGlassCard({ cards, remaining, customerName }: { cards?: any[]; remaining: number | null; customerName?: string | null }) {
  const card = cards?.[0];
  const active = String(card?.status ?? "active").toLowerCase() === "active";

  return (
    <section className="tapwash-nfc-card" dir="ltr">
      <Link
        to="/nfc-reorder"
        search={{ scan: "1" }}
        aria-label="Tap NFC TapWash"
        className="tw-card-face"
      >
        <span className="tw-card-nfc" aria-hidden="true">
          <svg viewBox="0 0 48 48" fill="none">
            <path d="M13 17a20 20 0 0 1 0 14M21 11a29 29 0 0 1 0 26M29 5a38 38 0 0 1 0 38M37 1a46 46 0 0 1 0 46" />
          </svg>
        </span>
        <div className="tw-card-balance">
          <span className="tw-card-name">{customerName?.trim() || "—"}</span>
          <span className="tw-card-label">WASHES LEFT</span>
          <strong>{remaining == null ? "—" : `${remaining.toLocaleString("en-US")} washes left`}</strong>
          <span className="tw-card-state"><i className={active ? "is-active" : "is-suspended"} />{active ? "Active" : "Suspended"}</span>
        </div>
        <span className="tw-card-wordmark" aria-label="TapWash"><i>Tap</i><b>Wash</b></span>
      </Link>
    </section>
  );
}
