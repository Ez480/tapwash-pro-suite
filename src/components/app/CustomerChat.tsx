import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Loader2, MessageCircle, Search, Send } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { formatTime } from "@/lib/format";

type Msg = { id: string; customer_id: string; thread_key: string; sender_role: "customer" | "admin"; body: string; created_at: string; read_at: string | null };
const TABLE = "customer_support_messages";

export function ChatTicks({ read }: { read: boolean }) {
  const color = read ? "#34b7f1" : "#9aa3b2";
  return <svg width="18" height="11" viewBox="0 0 18 11" fill="none" className="inline-block align-middle" aria-hidden="true">
    <path d="M1 5.5L4 8.5L10 1.5" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M7 8.5L8 9.5L15 1.5" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

export function ChatAvatar({ url, name, size = 40 }: { url?: string | null | undefined; name: string; size?: number }) {
  const style = { width: size, height: size };
  if (url) return <img src={url} alt="" style={style} className="shrink-0 rounded-full bg-muted object-cover" />;
  return <span style={style} className="flex shrink-0 items-center justify-center rounded-full bg-primary/15 font-bold text-primary">{(name || "?").trim().charAt(0).toUpperCase()}</span>;
}

type ThreadProps = { customerId: string; threadKey: string; isAdmin: boolean; title: string; subtitle?: string | undefined; avatarUrl?: string | null | undefined; onBack?: (() => void) | undefined; firstMessage?: string | undefined };

export function CustomerChatThread(p: ThreadProps) {
  const { pick } = useI18n();
  const db = supabase as any;
  const me = p.isAdmin ? "admin" : "customer";
  const [messages, setMessages] = useState<Msg[]>([]);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const seeded = useRef(false);

  const insertMessage = async (text: string) => {
    const { data: auth } = await supabase.auth.getUser();
    const { error } = await db.from(TABLE).insert({ customer_id: p.customerId, thread_key: p.threadKey, sender_id: auth.user?.id, sender_role: me, body: text });
    if (error) throw error;
  };

  const load = async () => {
    const { data, error } = await db.from(TABLE).select("*").eq("customer_id", p.customerId).eq("thread_key", p.threadKey).order("created_at", { ascending: true });
    if (error) { setFailed(true); setLoading(false); return; }
    setFailed(false);
    const rows = (data ?? []) as Msg[];
    setMessages(rows);
    setLoading(false);
    const unread = rows.filter((m) => m.sender_role !== me && !m.read_at).map((m) => m.id);
    if (unread.length) await db.from(TABLE).update({ read_at: new Date().toISOString() }).in("id", unread);
    if (!p.isAdmin && p.firstMessage && rows.length === 0 && !seeded.current) {
      seeded.current = true;
      try { await insertMessage(p.firstMessage); await load(); } catch (e) { seeded.current = false; }
    }
  };

  useEffect(() => {
    seeded.current = false;
    setLoading(true);
    void load();
    const channel = supabase.channel("cs-thread-" + p.customerId + "-" + p.threadKey + "-" + me)
      .on("postgres_changes", { event: "*", schema: "public", table: TABLE, filter: "customer_id=eq." + p.customerId }, () => void load())
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [p.customerId, p.threadKey, me]);

  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages]);

  const send = async () => {
    const text = body.trim();
    if (!text || busy) return;
    setBusy(true);
    try { await insertMessage(text); setBody(""); await load(); }
    catch (e) { toast.error(e instanceof Error ? e.message : pick("Could not send message.", "تعذر إرسال الرسالة.")); }
    finally { setBusy(false); }
  };

  const days = useMemo(() => {
    const out: { key: string; label: string; items: Msg[] }[] = [];
    for (const m of messages) {
      const d = new Date(m.created_at);
      const key = d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
      let g = out[out.length - 1];
      if (!g || g.key !== key) { g = { key, label: d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }), items: [] }; out.push(g); }
      g.items.push(m);
    }
    return out;
  }, [messages]);

  return <section className="flex h-[calc(100dvh-9rem)] min-h-[420px] flex-col overflow-hidden rounded-2xl border bg-card">
    <div className="flex items-center gap-3 border-b px-3 py-2.5">
      {p.onBack && <button type="button" onClick={p.onBack} aria-label={pick("Back", "رجوع")} className="flex size-9 shrink-0 items-center justify-center rounded-full border text-foreground hover:bg-muted"><ArrowRight className="size-5 ltr:rotate-180" /></button>}
      <ChatAvatar url={p.avatarUrl} name={p.title} />
      <div className="min-w-0 flex-1"><h3 className="truncate font-bold">{p.title}</h3>{p.subtitle && <p className="truncate text-xs text-muted-foreground">{p.subtitle}</p>}</div>
    </div>
    <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto bg-muted/20 p-3">
      {loading ? <div className="flex justify-center py-12"><Loader2 className="size-5 animate-spin text-muted-foreground" /></div>
        : failed ? <p className="py-12 text-center text-sm text-muted-foreground">{pick("Chat is not ready yet.", "الشات لسه مش جاهز.")}</p>
        : days.length === 0 ? <p className="py-12 text-center text-sm text-muted-foreground">{pick("No messages yet.", "لا توجد رسائل حتى الآن.")}</p>
        : days.map((g) => <div key={g.key} className="space-y-2">
          <div className="flex justify-center"><span className="rounded-full border bg-background/90 px-3 py-1 text-[11px] font-semibold text-muted-foreground">{g.label}</span></div>
          {g.items.map((m) => {
            const mine = m.sender_role === me;
            return <div key={m.id} className={"flex " + (mine ? "justify-end" : "justify-start")}>
              <article className={"max-w-[85%] rounded-2xl px-3 py-2 shadow-sm " + (mine ? "rounded-ee-md border border-primary/25 bg-primary/15 text-foreground" : "rounded-es-md border bg-card text-foreground")}>
                <p className="whitespace-pre-wrap break-words text-sm leading-6">{m.body}</p>
                <p className="mt-1 flex items-center justify-end gap-1 text-[10px] text-muted-foreground"><span>{formatTime(m.created_at)}</span>{mine && <ChatTicks read={Boolean(m.read_at)} />}</p>
              </article>
            </div>;
          })}
        </div>)}
    </div>
    <form className="flex items-center gap-2 border-t bg-background p-3" onSubmit={(e) => { e.preventDefault(); void send(); }}>
      <input value={body} onChange={(e) => setBody(e.target.value)} placeholder={pick("Write a message...", "اكتب رسالة...")} disabled={busy || failed} className="h-11 min-w-0 flex-1 rounded-full border bg-background px-4 text-sm outline-none focus:border-primary" />
      <button type="submit" disabled={busy || failed || !body.trim()} aria-label={pick("Send", "إرسال")} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-50"><Send className="size-5 rtl:-scale-x-100" /></button>
    </form>
  </section>;
}

type Summary = { customerId: string; threadKey: string; last: Msg; unread: number };

export function CustomerChatsAdmin() {
  const { pick } = useI18n();
  const db = supabase as any;
  const [messages, setMessages] = useState<Msg[]>([]);
  const [people, setPeople] = useState<Record<string, { full_name: string | null; phone: string | null; avatar_url: string | null }>>({});
  const [selected, setSelected] = useState<{ customerId: string; threadKey: string } | null>(null);
  const [query, setQuery] = useState("");
  const [ready, setReady] = useState(false);

  const load = async () => {
    const { data, error } = await db.from(TABLE).select("*").order("created_at", { ascending: false }).limit(1500);
    if (error) { setReady(true); return; }
    const rows = (data ?? []) as Msg[];
    setMessages(rows);
    const ids = Array.from(new Set(rows.map((m) => m.customer_id)));
    if (ids.length) {
      const { data: profs } = await db.from("profiles").select("id,full_name,phone,avatar_url").in("id", ids);
      const map: Record<string, { full_name: string | null; phone: string | null; avatar_url: string | null }> = {};
      for (const row of (profs ?? []) as any[]) map[row.id] = row;
      setPeople(map);
    }
    setReady(true);
  };

  useEffect(() => {
    void load();
    const channel = supabase.channel("cs-admin-overview")
      .on("postgres_changes", { event: "*", schema: "public", table: TABLE }, () => void load())
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, []);

  const threads = useMemo(() => {
    const map = new Map<string, Summary>();
    for (const m of messages) {
      const key = m.customer_id + "|" + m.thread_key;
      let s = map.get(key);
      if (!s) { s = { customerId: m.customer_id, threadKey: m.thread_key, last: m, unread: 0 }; map.set(key, s); }
      if (m.sender_role === "customer" && !m.read_at) s.unread += 1;
    }
    return Array.from(map.values());
  }, [messages]);

  const threadLabel = (key: string) => key.indexOf("order:") === 0 ? pick("Order #", "طلب #") + key.slice(6, 14).toUpperCase() : pick("General chat", "محادثة عامة");
  const visible = threads.filter((t) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const person = people[t.customerId];
    return [person?.full_name, person?.phone, t.last.body, threadLabel(t.threadKey)].some((v) => String(v ?? "").toLowerCase().includes(q));
  });

  if (selected) {
    const person = people[selected.customerId];
    return <CustomerChatThread key={selected.customerId + selected.threadKey} customerId={selected.customerId} threadKey={selected.threadKey} isAdmin
      title={person?.full_name || pick("Customer", "عميل")} subtitle={threadLabel(selected.threadKey) + (person?.phone ? " · " + person.phone : "")} avatarUrl={person?.avatar_url} onBack={() => setSelected(null)} />;
  }

  return <section className="panel p-3">
    <div className="mb-3 flex items-center gap-2"><MessageCircle className="size-5 text-primary" /><h2 className="text-lg font-bold">{pick("Customer service chats", "محادثات خدمة العملاء")}</h2></div>
    <div className="relative mb-3"><Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={pick("Search customers or messages", "ابحث عن عميل أو رسالة")} className="h-10 w-full rounded-xl border bg-background ps-9 pe-3 text-sm outline-none focus:border-primary" /></div>
    <div className="max-h-[70vh] space-y-2 overflow-y-auto">
      {!ready ? <div className="flex justify-center py-10"><Loader2 className="size-5 animate-spin text-muted-foreground" /></div>
        : visible.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">{pick("No customer chats yet.", "لا توجد محادثات عملاء حتى الآن.")}</p>
        : visible.map((t) => {
          const person = people[t.customerId];
          return <button key={t.customerId + t.threadKey} type="button" onClick={() => setSelected({ customerId: t.customerId, threadKey: t.threadKey })} className="flex w-full items-center gap-3 rounded-xl border p-3 text-start transition hover:bg-muted/60">
            <ChatAvatar url={person?.avatar_url} name={person?.full_name || "?"} />
            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-2"><b className="truncate">{person?.full_name || pick("Customer", "عميل")}</b><span className="shrink-0 text-[10px] text-muted-foreground">{formatTime(t.last.created_at)}</span></span>
              <span className="mt-0.5 block truncate text-[11px] font-semibold text-primary">{threadLabel(t.threadKey)}</span>
              <span className="mt-0.5 block truncate text-xs text-muted-foreground">{t.last.body}</span>
            </span>
            {t.unread > 0 && <span className="flex min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white">{t.unread}</span>}
          </button>;
        })}
    </div>
  </section>;
}
