// Customer-page only palette: deep navy / near-black with warm gold accents,
// taken from the home hero grade (#07080b base, #c3a06a gold).
// Scoped to .customer-dashboard and .customer-orders-glass so admin and the
// public pages are untouched. Rendered inside the page so it wins over the
// glass overrides that ship in the global stylesheets.
export function CustomerPalette() {
  return <style>{`
html.dark .customer-dashboard, html.dark .customer-orders-glass{
  --background:#07080b;--foreground:#f4f1ea;--card:#101319;--card-foreground:#f4f1ea;
  --popover:#101319;--popover-foreground:#f4f1ea;
  --primary:#c3a06a;--primary-foreground:#141008;
  --secondary:#1b1f27;--secondary-foreground:#f4f1ea;
  --muted:#171b22;--muted-foreground:#9c968a;
  --accent:#241d12;--accent-foreground:#d9bd8d;
  --border:rgba(255,255,255,.09);--input:rgba(255,255,255,.12);--ring:rgba(195,160,106,.45);
  --ink:#f4f1ea;--ink-foreground:#07080b;
  background:#07080b!important;
  background-image:radial-gradient(120% 62% at 100% 0%,rgba(195,160,106,.10),transparent 62%),radial-gradient(95% 55% at 0% 14%,rgba(34,48,80,.42),transparent 68%)!important;
  color:#f4f1ea;
}
html.dark .customer-dashboard .panel,html.dark .customer-orders-glass .panel,
html.dark .customer-dashboard .rounded-3xl.border,html.dark .customer-orders-glass .rounded-3xl.border,
html.dark .customer-dashboard .rounded-2xl.border,html.dark .customer-orders-glass .rounded-2xl.border,
html.dark .customer-dashboard .rounded-xl.border,html.dark .customer-orders-glass .rounded-xl.border{
  background:linear-gradient(180deg,#12151d,#0b0d13)!important;
  border-color:rgba(195,160,106,.16)!important;
  box-shadow:0 22px 46px -30px rgba(0,0,0,.95),inset 0 1px 0 rgba(255,255,255,.05)!important;
  backdrop-filter:none!important;-webkit-backdrop-filter:none!important;
}
html.dark .customer-dashboard .panel p,html.dark .customer-dashboard .panel span,html.dark .customer-dashboard .panel h3,
html.dark .customer-orders-glass .panel p,html.dark .customer-orders-glass .panel span,html.dark .customer-orders-glass .panel h3{color:#f4f1ea!important}
html.dark .customer-dashboard .panel .text-muted-foreground,html.dark .customer-orders-glass .panel .text-muted-foreground{color:#9c968a!important}
html.dark .customer-dashboard .panel .text-primary,html.dark .customer-orders-glass .panel .text-primary{color:#d9bd8d!important}
html.dark .customer-dashboard .panel .text-primary-foreground,html.dark .customer-orders-glass .panel .text-primary-foreground{color:#141008!important}
html.dark .customer-dashboard .border-b.bg-primary\\/5,html.dark .customer-orders-glass .border-b.bg-primary\\/5{background:rgba(195,160,106,.07)!important;border-color:rgba(195,160,106,.14)!important}
html.dark .customer-dashboard header.app-topbar-glass,html.dark .customer-orders-glass header.app-topbar-glass{background:rgba(7,8,11,.74)!important;border-color:rgba(195,160,106,.14)!important}
html.dark:root:root .customer-dashboard .tw-top-circle,html.dark:root:root .customer-orders-glass .tw-top-circle{
  background:linear-gradient(135deg,rgba(255,255,255,.07),rgba(195,160,106,.12))!important;
  color:#d9bd8d!important;
}
html.dark .customer-dashboard .tw-top-circle svg,html.dark .customer-orders-glass .tw-top-circle svg{color:#d9bd8d!important}
html.dark .customer-dashboard .cd-curtain{background:#07080b!important}
html.dark .customer-dashboard .cd-curtain .b1{background:radial-gradient(circle at 50% 50%,rgba(195,160,106,.34),rgba(120,96,52,.10) 58%,transparent 72%)!important}
html.dark .customer-dashboard .cd-curtain .b2{background:radial-gradient(circle at 50% 50%,rgba(30,44,74,.85),rgba(20,30,54,.14) 58%,transparent 72%)!important}
html.dark .customer-dashboard .cd-curtain .b3{background:radial-gradient(circle at 50% 50%,rgba(24,34,58,.85),rgba(16,24,44,.14) 56%,transparent 70%)!important}
html.dark .customer-dashboard .cd-curtain .b4{background:radial-gradient(circle at 50% 50%,rgba(195,160,106,.22),rgba(120,96,52,.08) 56%,transparent 70%)!important}
html.dark .customer-dashboard .tw-mobile-top .tw-avatar-fallback,html.dark .customer-orders-glass .tw-mobile-top .tw-avatar-fallback{background-image:linear-gradient(135deg,#d9bd8d,#a37f43)!important;color:#141008!important}
html.dark .customer-dashboard .surface-blue,html.dark .customer-orders-glass .surface-blue{background-image:linear-gradient(135deg,#d9bd8d,#a37f43)!important;color:#141008!important}
html.dark .customer-dashboard [class*="bg-blue-600"],html.dark .customer-orders-glass [class*="bg-blue-600"]{background-color:#c3a06a!important;color:#141008!important}
html.dark .customer-dashboard [class*="bg-blue-600"]:hover,html.dark .customer-orders-glass [class*="bg-blue-600"]:hover{background-color:#d0b07c!important}
html.dark .customer-dashboard .tapwash-nfc-card{background-image:none!important;background-color:rgba(195,160,106,.06)!important;border-color:rgba(195,160,106,.18)!important}
/* light mode keeps the light surfaces and takes the gold accent */
html:not(.dark) .customer-dashboard,html:not(.dark) .customer-orders-glass{--primary:#8a6630;--primary-foreground:#fff8ee;--ring:rgba(138,102,48,.4);--accent-foreground:#6d4f22}
`}</style>;
}
