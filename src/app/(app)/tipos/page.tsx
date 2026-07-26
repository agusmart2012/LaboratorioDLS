"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { Download, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Modal } from "@/components/Modal";
import { useToast } from "@/components/Toast";
import { formatCurrency } from "@/lib/constants";

type WorkType = {
  id: string;
  name: string;
  description: string | null;
  basePrice: number | null;
  estimatedDays: number | null;
  active: boolean;
  _count?: { jobs: number };
};

const emptyForm = {
  name: "",
  description: "",
  basePrice: "",
  estimatedDays: "",
  active: true,
};

export default function TiposPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<WorkType[]>([]);
  const [q, setQ] = useState("");
  const [showInactive, setShowInactive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<WorkType | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (showInactive) params.set("active", "false");
    const res = await fetch(`/api/work-types?${params}`);
    const data = await res.json();
    setItems(Array.isArray(data) ? data : []);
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

  function openEdit(wt: WorkType) {
    setEditing(wt);
    setForm({
      name: wt.name,
      description: wt.description ?? "",
      basePrice: wt.basePrice != null ? String(wt.basePrice) : "",
      estimatedDays: wt.estimatedDays != null ? String(wt.estimatedDays) : "",
      active: wt.active,
    });
    setOpen(true);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    const url = editing ? `/api/work-types/${editing.id}` : "/api/work-types";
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

    toast(editing ? "Tipo actualizado" : "Tipo agregado", "success");
    setOpen(false);
    load();
  }

  async function onDelete(wt: WorkType) {
    if (!confirm(`¿Eliminar o desactivar "${wt.name}"?`)) return;
    const res = await fetch(`/api/work-types/${wt.id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast(data.error || "Error al eliminar", "error");
      return;
    }
    toast(data.message || "Tipo eliminado", "success");
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tipos de trabajo</h1>
          <p className="text-slate-500 text-sm mt-1">
            Catálogo de trabajos del laboratorio (coronas, carillas, prótesis...)
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="/api/export?type=tipos"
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
            Agregar tipo
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar tipo de trabajo..."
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

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading && (
          <div className="col-span-full text-center text-slate-400 py-10">Cargando...</div>
        )}
        {!loading && items.length === 0 && (
          <div className="col-span-full bg-white rounded-2xl border border-dashed border-slate-200 py-12 px-6 text-center">
            <p className="text-slate-700 font-medium">Todavía no hay tipos de trabajo</p>
            <p className="text-slate-500 text-sm mt-1 max-w-md mx-auto">
              El catálogo empieza vacío. Agregá manualmente cada tipo que uses en tu laboratorio
              (por ejemplo corona, carilla, prótesis).
            </p>
            <button
              onClick={openCreate}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 text-white text-sm hover:bg-teal-700"
            >
              <Plus size={16} />
              Agregar mi primer tipo
            </button>
          </div>
        )}
        {items.map((wt) => (
          <div
            key={wt.id}
            className={`bg-white rounded-2xl border p-5 ${
              wt.active ? "border-slate-100" : "border-slate-200 opacity-70"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-semibold text-slate-900">{wt.name}</h3>
                <p className="text-sm text-slate-500 mt-1 line-clamp-2">
                  {wt.description || "Sin descripción"}
                </p>
              </div>
              <div className="flex gap-1 shrink-0">
                <button
                  onClick={() => openEdit(wt)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
                >
                  <Pencil size={15} />
                </button>
                <button
                  onClick={() => onDelete(wt)}
                  className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              <span className="bg-teal-50 text-teal-700 px-2 py-1 rounded-lg font-medium">
                {formatCurrency(wt.basePrice)}
              </span>
              {wt.estimatedDays != null && (
                <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded-lg">
                  ~{wt.estimatedDays} días
                </span>
              )}
              <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded-lg">
                {wt._count?.jobs ?? 0} trabajos
              </span>
              {!wt.active && (
                <span className="bg-red-50 text-red-600 px-2 py-1 rounded-lg">Inactivo</span>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Editar tipo de trabajo" : "Agregar tipo de trabajo"}
      >
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Nombre *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
              placeholder="Ej: Corona de zirconio"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Descripción</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={3}
              className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Precio base (ARS)
              </label>
              <input
                type="number"
                min="0"
                step="100"
                value={form.basePrice}
                onChange={(e) => setForm({ ...form, basePrice: e.target.value })}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Días estimados
              </label>
              <input
                type="number"
                min="0"
                value={form.estimatedDays}
                onChange={(e) => setForm({ ...form, estimatedDays: e.target.value })}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
              />
            </div>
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
