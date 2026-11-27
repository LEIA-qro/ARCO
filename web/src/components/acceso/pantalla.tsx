"use client";
import { motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "cn";
import { ArcoGlyph, ArcoLockup } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { dur, ease } from "@/lib/motion";
import { AvisoEstado, RegionError } from "./aviso";
import { EstadoHub } from "./estado-hub";
import { FormularioAcceso } from "./formulario";
import { Partitura } from "./partitura/partitura";
import { REVISION_VACIA, leerRevision, type Revision } from "./revision";
import { SelectorRol } from "./selector-rol";
import { ROLES, destino, type RoleId } from "./roles";
import { AuthError, authErrorCode, createSimAcceso, guardarSesion, type AuthConfig, type Sesion } from "./servicio";
import { T, type ErrorPantalla } from "./textos";

const BUILD = process.env.NEXT_PUBLIC_ARCO_BUILD ?? "local";

export function PantallaAcceso() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [rev, setRev] = useState<Revision | null>(null);
  const [config, setConfig] = useState<AuthConfig | null>(null);
  const [pestana, setPestana] = useState<"acceso" | "demo">("acceso");
  const [rol, setRol] = useState<RoleId>("operador");
  const [entrandoRol, setEntrandoRol] = useState<RoleId | null>(null);
  const [errorDemo, setErrorDemo] = useState<ErrorPantalla | null>(null);
  const [saliendo, setSaliendo] = useState(false);
  const entrarRef = useRef<HTMLButtonElement>(null);

  // la URL solo se lee en el cliente (sitio estático)
  // (antes de pintar: así el primer cuadro ya muestra el estado pedido por URL)
  useLayoutEffect(() => {
    setRev(leerRevision(window.location.search));
  }, []);

  const r = rev ?? REVISION_VACIA;
  const servicio = useMemo(() => createSimAcceso({ demo: r.demoActivo, validacion: r.validacion, hubCaido: r.hubCaido }), [r.demoActivo, r.validacion, r.hubCaido]);

  useLayoutEffect(() => {
    if (!rev) return;
    let vivo = true;
    const inst = servicio.instantanea?.();
    if (inst) setConfig(inst.config);
    servicio.config().then(
      (c) => vivo && setConfig(c),
      // sin conexión no sabemos si hay demo: se ofrece solo el acceso real
      () => vivo && setConfig({ demo: false, validacion: rev.validacion }),
    );
    if (rev.demoRol && rev.demoActivo) {
      setRol(rev.demoRol);
      setPestana("demo");
    }
    if (rev.estado === "demo" || rev.estado === "entrando") setPestana("demo");
    if (rev.estado === "entrando") setEntrandoRol(rev.demoRol ?? "operador");
    if (rev.estado === "demo-no-disponible") {
      setPestana("demo");
      setErrorDemo("DEMO_NO_DISPONIBLE");
    }
    return () => {
      vivo = false;
    };
  }, [rev, servicio]);

  // ?demo=<rol> deja el foco en Entrar, pero no entra sola
  useEffect(() => {
    if (config?.demo && rev?.demoRol && pestana === "demo") entrarRef.current?.focus({ preventScroll: true });
  }, [config, rev, pestana]);

  function aterrizar(s: Sesion) {
    guardarSesion(s);
    setSaliendo(true);
    const a = destino(s.rol, r.volver);
    setTimeout(() => router.replace(a), reduce ? 0 : dur.base * 1000);
  }

  async function entrarDemo(id: RoleId) {
    if (entrandoRol) return;
    setRol(id);
    setErrorDemo(null);
    setEntrandoRol(id);
    try {
      aterrizar(await servicio.demo(id));
    } catch (e) {
      setEntrandoRol(null);
      setErrorDemo(e instanceof AuthError ? authErrorCode(e) : "GENERICO");
    }
  }

  const demoVisible = !!config?.demo || pestana === "demo";
  const motivo = r.motivo === "expirada" ? T.expirada : r.motivo === "salida" ? T.salida : null;

  return (
    <main className="min-h-dvh bg-background md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,30rem)]">
      {/* display: decorativo y fuera del orden de Tab */}
      <section aria-hidden="true" inert className="hidden bg-muted md:sticky md:top-0 md:block md:h-dvh dark:bg-card">
        <motion.div
          className="h-full px-[clamp(2rem,3.6vw,4.5rem)] pt-[clamp(1.75rem,4vh,3.5rem)] pb-[clamp(1.5rem,3.5vh,3rem)]"
          animate={{ opacity: saliendo ? 0 : 1 }}
          transition={{ duration: dur.base, ease: ease.in }}
        >
          <Partitura forzarQuieto={r.movimientoReducido} />
        </motion.div>
      </section>
      <p className="sr-only">{T.sr}</p>

      {/* banda móvil: estática */}
      <div className="flex h-24 items-center gap-4 border-b border-border bg-muted px-6 md:hidden dark:bg-card" aria-hidden="true">
        <ArcoGlyph className="size-11 text-brand dark:text-foreground" />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <span className="text-lg font-semibold tracking-tight text-foreground">Verificar sin copiar.</span>
          <BandaPauta />
        </div>
      </div>

      <motion.div
        className="flex min-h-[calc(100dvh-6rem)] flex-col border-border px-6 py-6 sm:px-10 md:min-h-dvh md:border-l md:px-10 xl:px-14"
        animate={{ opacity: saliendo ? 0 : 1, y: saliendo ? -6 : 0 }}
        transition={{ duration: dur.base, ease: ease.in }}
      >
        <ArcoLockup className="hidden h-8 w-auto self-start text-brand md:block dark:text-foreground" />

        <div className="flex flex-1 flex-col justify-center py-6">
          <div className="w-full max-w-sm">
            {motivo && (
              <div className="mb-6">
                <AvisoEstado texto={motivo} />
              </div>
            )}

            <Tabs value={pestana} onValueChange={(v) => setPestana(v as "acceso" | "demo")} className="gap-0">
              {demoVisible && (
                <TabsList variant="line" className="mb-7 h-10 w-full justify-start gap-6 border-b border-border p-0">
                  <TabsTrigger value="acceso" className="h-10 flex-none px-0 text-sm">
                    {T.accesoTab}
                  </TabsTrigger>
                  <TabsTrigger value="demo" className="h-10 flex-none gap-2 px-0 text-sm">
                    {T.demoTab}
                    <span className="rounded-sm bg-signal px-1.5 py-px font-mono text-[0.65rem] font-semibold tracking-wide text-brand uppercase">ficticio</span>
                  </TabsTrigger>
                </TabsList>
              )}

              <TabsContent value="acceso">
                {<FormularioAcceso key={`${r.estado ?? "base"}-${r.validacion}`} servicio={servicio} validacion={config?.validacion ?? r.validacion} forzado={r.estado} onSesion={aterrizar} />}
              </TabsContent>

              <TabsContent value="demo">
                <div className="flex flex-col gap-4">
                  <div className="flex items-center gap-2.5 rounded-md bg-signal px-3 py-1.5 font-mono text-xs font-semibold tracking-wide text-brand uppercase">
                    <span className="size-1.5 rounded-full bg-brand" aria-hidden="true" />
                    Modo demo · datos ficticios
                  </div>
                  <header>
                    <h1 className="text-[2rem] leading-tight font-semibold tracking-[-0.025em] text-foreground">{T.demoTitulo}</h1>
                    <p className="mt-1.5 text-sm text-pretty text-muted-foreground">{T.demoTexto}</p>
                  </header>
                  {errorDemo === "DEMO_NO_DISPONIBLE" ? (
                    <RegionError error={errorDemo} />
                  ) : (
                    <>
                      <SelectorRol valor={rol} onCambio={setRol} onEntrar={entrarDemo} enviando={entrandoRol} />
                      <RegionError error={errorDemo} onAccion={() => entrarDemo(rol)} className="empty:-mt-4" />
                      <Button ref={entrarRef} size="lg" className="h-11 w-full text-[0.95rem]" onClick={() => entrarDemo(rol)} disabled={!!entrandoRol} aria-busy={!!entrandoRol}>
                        {entrandoRol && <Spinner aria-hidden="true" />}
                        {entrandoRol ? T.entrando : `${T.entrar} como ${ROLES[rol].nombre}`}
                      </Button>
                    </>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </div>

        <footer className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-t border-border pt-4">
          <EstadoHub key={String(r.hubCaido)} servicio={servicio} />
          <span className="font-mono text-xs text-muted-foreground">web {BUILD} · 27-nov</span>
        </footer>
      </motion.div>
    </main>
  );
}

/** Pauta mínima para la banda móvil: cinco líneas y una sola puntada. Sin animación. */
function BandaPauta() {
  return (
    <svg viewBox="0 0 200 22" className={cn("h-5 w-full max-w-56 text-border")} preserveAspectRatio="none">
      {[2, 6.5, 11, 15.5, 20].map((y) => (
        <line key={y} x1="0" x2="200" y1={y} y2={y} stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      ))}
      <line x1="120" x2="120" y1="6.5" y2="15.5" className="text-brand-2" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      <line x1="128" x2="128" y1="15.5" y2="6.5" className="text-ok" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
