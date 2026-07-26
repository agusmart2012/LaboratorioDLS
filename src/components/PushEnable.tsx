"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff, BellRing, Loader2, Smartphone } from "lucide-react";
import { useToast } from "./Toast";
import {
  disablePushNotifications,
  enablePushNotifications,
  isPushSupported,
  registerServiceWorker,
  sendTestPush,
} from "@/lib/push-client";

type Status = "loading" | "unsupported" | "denied" | "off" | "on";

export function PushEnable({ compact }: { compact?: boolean }) {
  const { toast } = useToast();
  const [status, setStatus] = useState<Status>("loading");
  const [busy, setBusy] = useState(false);
  const [deviceCount, setDeviceCount] = useState(0);

  async function refresh() {
    if (!isPushSupported()) {
      setStatus("unsupported");
      return;
    }
    try {
      await registerServiceWorker();
    } catch {
      /* ignore */
    }
    if (Notification.permission === "denied") {
      setStatus("denied");
      return;
    }
    try {
      const res = await fetch("/api/push/subscribe");
      if (res.ok) {
        const data = await res.json();
        setDeviceCount(data.count ?? 0);
        setStatus(data.subscribed ? "on" : "off");
        return;
      }
    } catch {
      /* ignore */
    }
    setStatus("off");
  }

  useEffect(() => {
    refresh();
  }, []);

  async function onEnable() {
    setBusy(true);
    try {
      await enablePushNotifications();
      toast("Notificaciones push activadas", "success");
      await refresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : "No se pudo activar", "error");
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function onDisable() {
    setBusy(true);
    try {
      await disablePushNotifications();
      toast("Push desactivado", "info");
      await refresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Error", "error");
    } finally {
      setBusy(false);
    }
  }

  async function onTest() {
    setBusy(true);
    try {
      await sendTestPush();
      toast("Push de prueba enviado", "success");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Error en la prueba", "error");
    } finally {
      setBusy(false);
    }
  }

  if (status === "loading") {
    return (
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <Loader2 size={16} className="animate-spin" />
        Comprobando push...
      </div>
    );
  }

  if (compact) {
    if (status === "unsupported" || status === "denied") return null;
    return (
      <button
        onClick={status === "on" ? onDisable : onEnable}
        disabled={busy}
        className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm transition mb-2"
      >
        {busy ? (
          <Loader2 size={16} className="animate-spin" />
        ) : status === "on" ? (
          <BellRing size={16} className="text-teal-300" />
        ) : (
          <Bell size={16} />
        )}
        {status === "on" ? "Push activo" : "Activar push"}
      </button>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
          <Smartphone size={20} />
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="font-semibold text-slate-900">Notificaciones push</h2>
          <p className="text-sm text-slate-500 mt-1">
            Alertas en PC o celular aunque la pestaña no esté abierta.
          </p>

          {status === "unsupported" && (
            <p className="mt-3 text-sm text-amber-700 bg-amber-50 border border-amber-100 rounded-xl px-3 py-2">
              Este navegador no soporta Web Push. Usá Chrome/Edge. En iPhone: iOS 16.4+ y agregar a
              pantalla de inicio.
            </p>
          )}
          {status === "denied" && (
            <p className="mt-3 text-sm text-red-700 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
              Permiso bloqueado. Habilitá notificaciones en el navegador para este sitio.
            </p>
          )}
          {status === "on" && (
            <p className="mt-3 text-sm text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-xl px-3 py-2">
              Activo
              {deviceCount > 1 ? ` · ${deviceCount} dispositivos` : ""}.
            </p>
          )}
          {status === "off" && (
            <p className="mt-3 text-sm text-slate-600 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2">
              Activá push en este dispositivo y aceptá el permiso del navegador.
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            {status === "off" && (
              <button
                onClick={onEnable}
                disabled={busy}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-teal-600 text-white text-sm hover:bg-teal-700 disabled:opacity-60"
              >
                {busy ? <Loader2 size={16} className="animate-spin" /> : <Bell size={16} />}
                Activar en este dispositivo
              </button>
            )}
            {status === "on" && (
              <>
                <button
                  onClick={onTest}
                  disabled={busy}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-teal-600 text-white text-sm hover:bg-teal-700 disabled:opacity-60"
                >
                  {busy ? <Loader2 size={16} className="animate-spin" /> : <BellRing size={16} />}
                  Enviar prueba
                </button>
                <button
                  onClick={onDisable}
                  disabled={busy}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200 text-sm hover:bg-slate-50 disabled:opacity-60"
                >
                  <BellOff size={16} />
                  Desactivar
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
