/** Encabezado de vista: mucho peso tipográfico, una línea de compás en mono arriba. */
export function PageHead({ kicker, title, lead, children }: { kicker: string; title: string; lead?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b pb-4">
      <div className="min-w-0">
        <p className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">{kicker}</p>
        <h1 className="mt-1.5 text-3xl font-semibold tracking-tight md:text-[2.25rem] md:leading-[1.1]">{title}</h1>
        {lead && <p className="mt-1.5 max-w-4xl text-[17px] text-muted-foreground">{lead}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}
