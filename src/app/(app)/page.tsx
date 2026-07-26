"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  Clock,
  Download,
  Layers,
  Users,
  Bell,
} from "lucide-react";
import { StatusBadge, PriorityBadge } from "@/components/StatusBadge";
import { formatCurrency, formatDate } from "@/lib/constants";

type DashboardData = {
  stats: {
    totalJobs: number;
    pending: number;
    inProgress: number;
    ready: number;
    delivered: number;
    overdue: number;
    dueSoon: number;
    doctorsCount: number;
    workTypesCount: number;
    unreadNotifications: number;
  };
  recentJobs: Array<{
    id: string;
    code: string;
    patientName: string;
    status: string;
    priority: string;
    dueDate: string | null;
    price: number | null;
    doctor: { name: string };
    workType: { name: string };
  }>;
};

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-slate-500">Cargando dashboard...</div>;
  if (!data) return <div className="text-red-600">No se pudo cargar el dashboard.</div>;

  const { stats, recentJobs } = data;
  const cards = [
    {
      label: "Trabajos activos",
      value: stats.pending + stats.inProgress + stats.ready,
      icon: Briefcase,
      color: "bg-teal-50 text-teal-700",
      href: "/trabajos",
    },
    {
      label: "Pendientes",
      value: stats.pending,
      icon: Clock,
      color: "bg-amber-50 text-amber-700",
      href: "/trabajos?status=PENDIENTE",
    },
    {
      label: "Vencidos",
      value: stats.overdue,
      icon: AlertTriangle,
      color: "bg-red-50 text-red-700",
      href: "/trabajos",
    },
    {
      label: "Entrega próxima",
      value: stats.dueSoon,
      icon: Clock,
      color: "bg-orange-50 text-orange-700",
      href: "/trabajos",
    },
    {
      label: "Listos",
      value: stats.ready,
      icon: CheckCircle2,
      color: "bg-emerald-50 text-emerald-700",
      href: "/trabajos?status=LISTO",
    },
    {
      label: "Doctores",
      value: stats.doctorsCount,
      icon: Users,
      color: "bg-sky-50 text-sky-700",
      href: "/doctores",
    },
    {
      label: "Tipos de trabajo",
      value: stats.workTypesCount,
      icon: Layers,
      color: "bg-purple-50 text-purple-700",
      href: "/tipos",
    },
    {
      label: "Notificaciones",
      value: stats.unreadNotifications,
      icon: Bell,
      color: "bg-slate-100 text-slate-700",
      href: "/notificaciones",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-slate-500 text-sm mt-1">Resumen general del laboratorio</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="/api/export?type=trabajos"
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200 text-sm hover:bg-slate-50"
          >
            <Download size={16} />
            Excel trabajos
          </a>
          <Link
            href="/trabajos"
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-teal-600 text-white text-sm hover:bg-teal-700"
          >
            + Nuevo trabajo
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className="bg-white rounded-2xl border border-slate-100 p-4 hover:shadow-md transition"
            >
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center ${card.color}`}
              >
                <Icon size={18} />
              </div>
              <div className="mt-3 text-2xl font-bold text-slate-900">{card.value}</div>
              <div className="text-xs text-slate-500 mt-0.5">{card.label}</div>
            </Link>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Trabajos recientes</h2>
          <Link href="/trabajos" className="text-sm text-teal-600 hover:underline">
            Ver todos
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-left">
              <tr>
                <th className="px-5 py-3 font-medium">Código</th>
                <th className="px-5 py-3 font-medium">Paciente</th>
                <th className="px-5 py-3 font-medium">Doctor</th>
                <th className="px-5 py-3 font-medium">Tipo</th>
                <th className="px-5 py-3 font-medium">Estado</th>
                <th className="px-5 py-3 font-medium">Prioridad</th>
                <th className="px-5 py-3 font-medium">Entrega</th>
                <th className="px-5 py-3 font-medium">Precio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentJobs.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-8 text-center text-slate-400">
                    No hay trabajos aún. Agregá tipos, doctores y luego un trabajo.
                  </td>
                </tr>
              )}
              {recentJobs.map((job) => (
                <tr key={job.id} className="hover:bg-slate-50/80">
                  <td className="px-5 py-3 font-medium text-teal-700">{job.code}</td>
                  <td className="px-5 py-3">{job.patientName}</td>
                  <td className="px-5 py-3 text-slate-600">{job.doctor.name}</td>
                  <td className="px-5 py-3 text-slate-600">{job.workType.name}</td>
                  <td className="px-5 py-3">
                    <StatusBadge status={job.status} />
                  </td>
                  <td className="px-5 py-3">
                    <PriorityBadge priority={job.priority} />
                  </td>
                  <td className="px-5 py-3 text-slate-600">{formatDate(job.dueDate)}</td>
                  <td className="px-5 py-3">{formatCurrency(job.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
