/** Barra de acciones de una vista. El título vive en el encabezado del panel, no aquí. */
export function PageActions({ children }: { children: React.ReactNode }) {
  return <div className="mb-6 flex flex-wrap items-center justify-end gap-2">{children}</div>;
}
