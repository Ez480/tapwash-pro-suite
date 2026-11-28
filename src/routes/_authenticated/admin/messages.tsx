import { createFileRoute } from "@tanstack/react-router";
import { Mail, MailOpen, Phone, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { CustomerChatsAdmin } from "@/components/app/CustomerChat";

export const Route = createFileRoute("/_authenticated/admin/messages")({ component: AdminMessages });

function AdminMessages() {
  const { pick } = useI18n();
  const [tab, setTab] = useState<"chat" | "contact">("chat");
  const tabClass = (on: boolean) => "rounded-full px-4 py-2 text-sm font-bold " + (on ? "bg-primary text-primary-foreground" : "border bg-card text-muted-foreground");
  return <div className="space-y-4">
    <h1 className="text-2xl font-bold">{pick("Customer service", "خدمة العملاء")}</h1>
    <div className="flex gap-2"><button type="button" className={tabClass(tab === "chat")} onClick={() => setTab("chat")}>{pick("Customer chats", "محادثات العملاء")}</button><button type="button" className={tabClass(tab === "contact")} onClick={() => setTab("contact")}>{pick("Contact form messages", "رسائل نموذج التواصل")}</button></div>
    {tab === "chat" ? <CustomerChatsAdmin /> : <ContactMessages />}
  </div>;
}

function ContactMessages() {
  const { pick, fmtDate } = useI18n();
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const load = async () => { setLoading(true); const { data } = await supabase.from("customer_messages").select("*").order("created_at", { ascending: false }); setMessages(data ?? []); setLoading(false); };
  useEffect(() => { void load(); const channel = supabase.channel("admin-customer-messages").on("postgres_changes", { event: "*", schema: "public", table: "customer_messages" }, () => void load()).subscribe(); return () => { void supabase.removeChannel(channel); }; }, []);
  const markRead = async (id: string) => { const { error } = await supabase.from("customer_messages").update({ is_read: true }).eq("id", id); if (!error) setMessages(prev => prev.map(m => m.id === id ? { ...m, is_read: true } : m)); };
  const unread = messages.filter(m => !m.is_read).length;
  return <section className="panel p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="flex items-center gap-2 text-2xl font-bold"><Mail className="size-6 text-primary" />{pick("Customer messages", "رسائل العملاء")}{unread > 0 && <Badge variant="destructive">{unread} {pick("new", "جديد")}</Badge>}</h2><p className="mt-1 text-sm text-muted-foreground">{pick("Messages sent from the customer contact form appear here with customer details.", "كل رسائل العملاء من نموذج التواصل تظهر هنا مع بيانات العميل بالتفصيل.")}</p></div><Button variant="outline" onClick={() => void load()} disabled={loading}><RefreshCw className="me-1 size-4" />{pick("Refresh", "تحديث")}</Button></div><div className="mt-5 space-y-3">{messages.length === 0 ? <p className="text-sm text-muted-foreground">{pick("No messages yet.", "لا توجد رسائل حتى الآن.")}</p> : messages.map(m => <article key={m.id} className={`rounded-2xl border p-5 ${m.is_read ? "bg-card" : "bg-primary/5 border-primary/30"}`}><div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex flex-wrap items-center gap-2"><h3 className="text-lg font-bold">{m.customer_name || pick("Customer", "عميل")}</h3>{!m.is_read && <Badge>{pick("New", "جديد")}</Badge>}</div><div className="mt-2 grid gap-1 text-sm text-muted-foreground sm:grid-cols-2 sm:gap-x-6"><span><Phone className="me-1 inline size-4" />{m.customer_phone || "—"}</span><span><Mail className="me-1 inline size-4" />{m.customer_email || "—"}</span></div></div><span className="text-xs text-muted-foreground">{m.created_at ? fmtDate(m.created_at) : "—"}</span></div><div className="mt-4 whitespace-pre-wrap rounded-xl border bg-background/70 p-4 text-sm leading-7">{m.message}</div>{!m.is_read && <Button className="mt-3" size="sm" variant="outline" onClick={() => void markRead(m.id)}><MailOpen className="me-1 size-4" />{pick("Mark as read", "تحديد كمقروءة")}</Button>}</article>)}</div></section>;
}
