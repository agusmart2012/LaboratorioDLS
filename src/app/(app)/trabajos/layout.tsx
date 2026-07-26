import { Suspense } from "react";

export default function TrabajosLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <Suspense fallback={<div className="text-slate-500">Cargando trabajos...</div>}>{children}</Suspense>;
}
