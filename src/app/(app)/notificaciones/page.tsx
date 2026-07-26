"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  Info,
  CheckCircle2,
} from "lucide-react";
import { useToast } from "@/components/Toast";
import { PushEnable } from "@/components/PushEnable";
import { formatDate } from "@/lib/constants";

type Notification = {
  id: string;
  title: string;
  message: string;
  type: string;
  read: boolean;
  link: string | null;
  createdAt: string;
};

const typeStyles: Record<string, { icon: typeof Info; className: string }> = {
  INFO: { icon: Info, className: "bg-sky-50 text-sky-700" },
  SUCCESS: { icon: CheckCircle2, className: "bg-emerald-50 text-emerald-700" },
  WARNING: { icon: AlertTriangle, className: "bg-amber-50 text-amber-700" },
  DANGER: { icon: AlertTriangle, className: "bg-red-50 text-red-700" },
};

export default function NotificacionesPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/notifications?checkDue=1");
    const data = await res.json();
    setItems(data.notifications ?? []);
    setUnreadCount(data.unreadCount ?? 0);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function markAllRead() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAllRead: true }),
    });
    toast("Todas marcadas como leídas", "success");
    load();
  }

  async function markRead(id: string) {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notificaciones</h1>
          <p className="text-slate-500 text-sm mt-1">
            Alertas de vencimientos, nuevos trabajos y cambios de estado
            {unreadCount > 0 ? ` · ${unreadCount} sin leer` : ""}
          </p>
        </div>
        <button
          onClick={markAllRead}
          disabled={unreadCount === 0}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200 text-sm hover:bg-slate-50 disabled:opacity-50"
        >
          <CheckCheck size={16} />
          Marcar todas leídas
        </button>
      </div>

      <PushEnable />

      <div className="space-y-3">
        {loading && (
          <div className="text-center text-slate-400 py-10">Cargando...</div>
        )}
        {!loading && items.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-100 p-10 text-center">
            <Bell className="mx-auto text-slate-300 mb-3" size={36} />
            <p className="text-slate-500">No hay notificaciones todavía</p>
          </div>
        )}
        {items.map((n) => {
          const style = typeStyles[n.type] ?? typeStyles.INFO;
          const Icon = style.icon;
          const content = (
            <div
              className={`bg-white rounded-2xl border p-4 flex gap-4 transition hover:shadow-sm ${
                n.read ? "border-slate-100 opacity-80" : "border-teal-200 shadow-sm"
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${style.className}`}
              >
                <Icon size={18} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-slate-900 text-sm">{n.title}</h3>
                    <p className="text-sm text-slate-600 mt-0.5">{n.message}</p>
                  </div>
                  {!n.read && (
                    <span className="shrink-0 w-2 h-2 rounded-full bg-teal-500 mt-1.5" />
                  )}
                </div>
                <div className="text-xs text-slate-400 mt-2 flex items-center gap-3">
                  <span>
                    {formatDate(n.createdAt)}{" "}
                    {new Date(n.createdAt).toLocaleTimeString("es-AR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                  {!n.read && (
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        markRead(n.id);
                      }}
                      className="text-teal-600 hover:underline"
                    >
                      Marcar leída
                    </button>
                  )}
                </div>
              </div>
            </div>
          );

          if (n.link) {
            return (
              <Link
                key={n.id}
                href={n.link}
                onClick={() => {
                  if (!n.read) markRead(n.id);
                }}
              >
                {content}
              </Link>
            );
          }

          return <div key={n.id}>{content}</div>;
        })}
      </div>
    </div>
  );
}
