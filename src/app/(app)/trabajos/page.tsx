"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Download, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Modal } from "@/components/Modal";
import { useToast } from "@/components/Toast";
import {
  JOB_STATUSES,
  PRIORITIES,
  formatCurrency,
  formatDate,
} from "@/lib/constants";
import { StatusBadge, PriorityBadge } from "@/components/StatusBadge";

type Doctor = { id: string; name: string; clinic: string | null };
type WorkType = {
  id: string;
  name: string;
  basePrice: number | null;
  estimatedDays: number | null;
};

type Job = {
  id: string;
  code: string;
  patientName: string;
  description: string | null;
  status: string;
  priority: string;
  receivedAt: string;
  dueDate: string | null;
  deliveredAt: string | null;
  price: number | null;
  toothNumbers: string | null;
  shade: string | null;
  notes: string | null;
  doctorId: string;
  workTypeId: string;
  doctor: Doctor;
  workType: WorkType;
};

const emptyForm = {
  patientName: "",
  doctorId: "",
  workTypeId: "",
  description: "",
  status: "PENDIENTE",
  priority: "NORMAL",
  dueDate: "",
  price: "",
  toothNumbers: "",
  shade: "",
  notes: "",
};

function toInputDate(value: string | null | undefined) {
  if (!value) return "";
  return new Date(value).toISOString().slice(0, 10);
}

export default function TrabajosPage() {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [workTypes, setWorkTypes] = useState<WorkType[]>([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState(searchParams.get("status") || "");
  const [doctorId, setDoctorId] = useState("");
  const [priority, setPriority] = useState("");
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Job | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const loadMeta = useCallback(async () => {
    const [dRes, wtRes] = await Promise.all([
      fetch("/api/doctors"),
      fetch("/api/work-types"),
    ]);
    const [d, wt] = await Promise.all([dRes.json(), wtRes.json()]);
    setDoctors(Array.isArray(d) ? d : []);
    setWorkTypes(Array.isArray(wt) ? wt : []);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status) params.set("status", status);
    if (doctorId) params.set("doctorId", doctorId);
    if (priority) params.set("priority", priority);
    const res = await fetch(`/api/jobs?${params}`);
    const data = await res.json();
    setJobs(Array.isArray(data) ? data : []);
    setLoading(false);
  }, [q, status, doctorId, priority]);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const exportUrl = useMemo(() => {
    const params = new URLSearchParams({ type: "trabajos" });
    if (status) params.set("status", status);
    if (doctorId) params.set("doctorId", doctorId);
    return `/api/export?${params}`;
  }, [status, doctorId]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setOpen(true);
  }

  function openEdit(job: Job) {
    setEditing(job);
    setForm({
      patientName: job.patientName,
      doctorId: job.doctorId,
      workTypeId: job.workTypeId,
      description: job.description ?? "",
      status: job.status,
      priority: job.priority,
      dueDate: toInputDate(job.dueDate),
      price: job.price != null ? String(job.price) : "",
      toothNumbers: job.toothNumbers ?? "",
      shade: job.shade ?? "",
      notes: job.notes ?? "",
    });
    setOpen(true);
  }

  function onWorkTypeChange(workTypeId: string) {
    const wt = workTypes.find((w) => w.id === workTypeId);
    const next = { ...form, workTypeId };
    if (!editing && wt) {
      if (wt.basePrice != null && !form.price) {
        next.price = String(wt.basePrice);
      }
      if (wt.estimatedDays != null && !form.dueDate) {
        const d = new Date();
        d.setDate(d.getDate() + wt.estimatedDays);
        next.dueDate = d.toISOString().slice(0, 10);
      }
    }
    setForm(next);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    const url = editing ? `/api/jobs/${editing.id}` : "/api/jobs";
    const method = editing ? "PUT" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      toast(err.error || "Error al guardar", "error");
      return;
    }

    toast(editing ? "Trabajo actualizado" : "Trabajo creado", "success");
    setOpen(false);
    load();
  }

  async function onDelete(job: Job) {
    if (!confirm(`¿Eliminar el trabajo ${job.code}?`)) return;
    const res = await fetch(`/api/jobs/${job.id}`, { method: "DELETE" });
    if (!res.ok) {
      toast("Error al eliminar", "error");
      return;
    }
    toast("Trabajo eliminado", "success");
    load();
  }

  async function quickStatus(job: Job, newStatus: string) {
    const res = await fetch(`/api/jobs/${job.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...job, status: newStatus }),
    });
    if (!res.ok) {
      toast("No se pudo actualizar el estado", "error");
      return;
    }
    toast(`Estado → ${newStatus}`, "success");
    load();
  }

  const isOverdue = (job: Job) =>
    job.dueDate &&
    new Date(job.dueDate) < new Date() &&
    !["ENTREGADO", "CANCELADO"].includes(job.status);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Trabajos</h1>
          <p className="text-slate-500 text-sm mt-1">
            Gestión de casos del laboratorio
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href={exportUrl}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200 text-sm hover:bg-slate-50"
          >
            <Download size={16} />
            Exportar Excel
          </a>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-teal-600 text-white text-sm hover:bg-teal-700"
          >
            <Plus size={16} />
            Nuevo trabajo
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar código, paciente, doctor..."
            className="w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-xl text-sm bg-white"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm bg-white"
        >
          <option value="">Todos los estados</option>
          {JOB_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        <select
          value={doctorId}
          onChange={(e) => setDoctorId(e.target.value)}
          className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm bg-white"
        >
          <option value="">Todos los doctores</option>
          {doctors.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm bg-white"
        >
          <option value="">Todas las prioridades</option>
          {PRIORITIES.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-left">
              <tr>
                <th className="px-4 py-3 font-medium">Código</th>
                <th className="px-4 py-3 font-medium">Paciente</th>
                <th className="px-4 py-3 font-medium">Doctor</th>
                <th className="px-4 py-3 font-medium">Tipo</th>
                <th className="px-4 py-3 font-medium">Estado</th>
                <th className="px-4 py-3 font-medium">Prioridad</th>
                <th className="px-4 py-3 font-medium">Entrega</th>
                <th className="px-4 py-3 font-medium">Precio</th>
                <th className="px-4 py-3 font-medium text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-slate-400">
                    Cargando...
                  </td>
                </tr>
              )}
              {!loading && jobs.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-slate-400">
                    No hay trabajos con esos filtros
                  </td>
                </tr>
              )}
              {jobs.map((job) => (
                <tr
                  key={job.id}
                  className={`hover:bg-slate-50/80 ${
                    isOverdue(job) ? "bg-red-50/40" : ""
                  }`}
                >
                  <td className="px-4 py-3 font-medium text-teal-700">{job.code}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{job.patientName}</div>
                    {job.toothNumbers && (
                      <div className="text-xs text-slate-400">Piezas: {job.toothNumbers}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    <div>{job.doctor.name}</div>
                    {job.doctor.clinic && (
                      <div className="text-xs text-slate-400">{job.doctor.clinic}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{job.workType.name}</td>
                  <td className="px-4 py-3">
                    <select
                      value={job.status}
                      onChange={(e) => quickStatus(job, e.target.value)}
                      className="text-xs border border-slate-200 rounded-lg px-2 py-1 bg-white max-w-[140px]"
                    >
                      {JOB_STATUSES.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <PriorityBadge priority={job.priority} />
                  </td>
                  <td className="px-4 py-3">
                    <span className={isOverdue(job) ? "text-red-600 font-medium" : "text-slate-600"}>
                      {formatDate(job.dueDate)}
                    </span>
                  </td>
                  <td className="px-4 py-3">{formatCurrency(job.price)}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <button
                        onClick={() => openEdit(job)}
                        className="p-2 rounded-lg hover:bg-slate-100 text-slate-600"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        onClick={() => onDelete(job)}
                        className="p-2 rounded-lg hover:bg-red-50 text-red-600"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? `Editar ${editing.code}` : "Nuevo trabajo"}
        wide
      >
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Paciente *
              </label>
              <input
                required
                value={form.patientName}
                onChange={(e) => setForm({ ...form, patientName: e.target.value })}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Doctor *
              </label>
              <select
                required
                value={form.doctorId}
                onChange={(e) => setForm({ ...form, doctorId: e.target.value })}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
              >
                <option value="">Seleccionar...</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                    {d.clinic ? ` — ${d.clinic}` : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Tipo de trabajo *
              </label>
              <select
                required
                value={form.workTypeId}
                onChange={(e) => onWorkTypeChange(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
              >
                <option value="">Seleccionar...</option>
                {workTypes.map((wt) => (
                  <option key={wt.id} value={wt.id}>
                    {wt.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Fecha de entrega
              </label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Estado</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
              >
                {JOB_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Prioridad</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
              >
                {PRIORITIES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Precio</label>
              <input
                type="number"
                min="0"
                step="100"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Piezas dentales
              </label>
              <input
                value={form.toothNumbers}
                onChange={(e) => setForm({ ...form, toothNumbers: e.target.value })}
                placeholder="Ej: 16, 17, 26"
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Color / shade</label>
              <input
                value={form.shade}
                onChange={(e) => setForm({ ...form, shade: e.target.value })}
                placeholder="Ej: A2, BL2"
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Descripción</label>
            <input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Notas</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              rows={3}
              className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
            />
          </div>

          {editing && (
            <div className="text-xs text-slate-400 flex items-center gap-2">
              <StatusBadge status={editing.status} />
              Código: {editing.code}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-teal-600 text-white text-sm hover:bg-teal-700 disabled:opacity-60"
            >
              {saving ? "Guardando..." : "Guardar"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
