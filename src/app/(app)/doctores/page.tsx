"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { Download, Pencil, Plus, Search, Trash2, UserCheck, UserX } from "lucide-react";
import { Modal } from "@/components/Modal";
import { useToast } from "@/components/Toast";

type Doctor = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  clinic: string | null;
  notes: string | null;
  active: boolean;
  _count?: { jobs: number };
};

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  clinic: "",
  notes: "",
  active: true,
};

export default function DoctoresPage() {
  const { toast } = useToast();
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [q, setQ] = useState("");
  const [showInactive, setShowInactive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Doctor | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (showInactive) params.set("active", "false");
    const res = await fetch(`/api/doctors?${params}`);
    const data = await res.json();
    setDoctors(Array.isArray(data) ? data : []);
    setLoading(false);
  }, [q, showInactive]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setOpen(true);
  }

  function openEdit(d: Doctor) {
    setEditing(d);
    setForm({
      name: d.name,
      email: d.email ?? "",
      phone: d.phone ?? "",
      clinic: d.clinic ?? "",
      notes: d.notes ?? "",
      active: d.active,
    });
    setOpen(true);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    const url = editing ? `/api/doctors/${editing.id}` : "/api/doctors";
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

    toast(editing ? "Doctor actualizado" : "Doctor agregado", "success");
    setOpen(false);
    load();
  }

  async function onDelete(d: Doctor) {
    if (!confirm(`¿Eliminar o desactivar a ${d.name}?`)) return;
    const res = await fetch(`/api/doctors/${d.id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast(data.error || "Error al eliminar", "error");
      return;
    }
    toast(data.message || "Doctor eliminado", "success");
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Doctores</h1>
          <p className="text-slate-500 text-sm mt-1">
            Administrá el listado de odontólogos y clínicas
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="/api/export?type=doctores"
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
            Agregar doctor
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por nombre, clínica, email..."
            className="w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-xl text-sm bg-white"
          />
        </div>
        <label className="inline-flex items-center gap-2 text-sm text-slate-600 bg-white border border-slate-200 rounded-xl px-3 py-2">
          <input
            type="checkbox"
            checked={showInactive}
            onChange={(e) => setShowInactive(e.target.checked)}
          />
          Incluir inactivos
        </label>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-left">
              <tr>
                <th className="px-5 py-3 font-medium">Nombre</th>
                <th className="px-5 py-3 font-medium">Clínica</th>
                <th className="px-5 py-3 font-medium">Contacto</th>
                <th className="px-5 py-3 font-medium">Trabajos</th>
                <th className="px-5 py-3 font-medium">Estado</th>
                <th className="px-5 py-3 font-medium text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-400">
                    Cargando...
                  </td>
                </tr>
              )}
              {!loading && doctors.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-400">
                    No hay doctores. Agregá el primero.
                  </td>
                </tr>
              )}
              {doctors.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50/80">
                  <td className="px-5 py-3 font-medium text-slate-900">{d.name}</td>
                  <td className="px-5 py-3 text-slate-600">{d.clinic || "—"}</td>
                  <td className="px-5 py-3 text-slate-600">
                    <div>{d.email || "—"}</div>
                    <div className="text-xs text-slate-400">{d.phone || ""}</div>
                  </td>
                  <td className="px-5 py-3">{d._count?.jobs ?? 0}</td>
                  <td className="px-5 py-3">
                    {d.active ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 text-xs font-medium">
                        <UserCheck size={14} /> Activo
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-slate-500 text-xs font-medium">
                        <UserX size={14} /> Inactivo
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end gap-1">
                      <button
                        onClick={() => openEdit(d)}
                        className="p-2 rounded-lg hover:bg-slate-100 text-slate-600"
                        title="Editar"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        onClick={() => onDelete(d)}
                        className="p-2 rounded-lg hover:bg-red-50 text-red-600"
                        title="Eliminar"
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
        title={editing ? "Editar doctor" : "Agregar doctor"}
      >
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Nombre *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Teléfono</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Clínica</label>
            <input
              value={form.clinic}
              onChange={(e) => setForm({ ...form, clinic: e.target.value })}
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
          <label className="inline-flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
            />
            Activo
          </label>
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
