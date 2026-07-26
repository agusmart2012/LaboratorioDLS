export const JOB_STATUSES = [
  { value: "PENDIENTE", label: "Pendiente", color: "bg-amber-100 text-amber-800 border-amber-200" },
  { value: "EN_PROCESO", label: "En proceso", color: "bg-blue-100 text-blue-800 border-blue-200" },
  { value: "CONTROL_CALIDAD", label: "Control de calidad", color: "bg-purple-100 text-purple-800 border-purple-200" },
  { value: "LISTO", label: "Listo", color: "bg-emerald-100 text-emerald-800 border-emerald-200" },
  { value: "ENTREGADO", label: "Entregado", color: "bg-slate-100 text-slate-700 border-slate-200" },
  { value: "CANCELADO", label: "Cancelado", color: "bg-red-100 text-red-800 border-red-200" },
] as const;

export const PRIORITIES = [
  { value: "BAJA", label: "Baja", color: "bg-slate-100 text-slate-600" },
  { value: "NORMAL", label: "Normal", color: "bg-sky-100 text-sky-700" },
  { value: "ALTA", label: "Alta", color: "bg-orange-100 text-orange-700" },
  { value: "URGENTE", label: "Urgente", color: "bg-red-100 text-red-700" },
] as const;

export function getStatusMeta(status: string) {
  return JOB_STATUSES.find((s) => s.value === status) ?? JOB_STATUSES[0];
}

export function getPriorityMeta(priority: string) {
  return PRIORITIES.find((p) => p.value === priority) ?? PRIORITIES[1];
}

export function formatCurrency(value: number | null | undefined) {
  if (value == null) return "—";
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatDate(date: string | Date | null | undefined) {
  if (!date) return "—";
  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(date));
}
