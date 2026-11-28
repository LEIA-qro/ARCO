"use client";
import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "cn";
import { ArcoLockup } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { dur, ease } from "@/lib/motion";
import { AvisoEstado, RegionError } from "./aviso";
import { EstadoHub } from "./estado-hub";
import { FormularioAcceso } from "./formulario";
import { MapaAcceso } from "./mapa/mapa";
import { REVISION_VACIA, leerRevision, type Revision } from "./revision";
import { FRASE_ID, SelectorRol } from "./selector-rol";
import { destino, type RoleId } from "./roles";
import { AuthError, authErrorCode, createSimAcceso, guardarSesion, type AuthConfig, type Sesion } from "./servicio";
import { T, type ErrorPantalla } from "./textos";
import { BOTON_PRIMARIO } from "./estilos";


export function PantallaAcceso() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [rev, setRev] = useState<Revision | null>(null);
  const [config, setConfig] = useState<AuthConfig | null>(null);
  const [pestana, setPestana] = useState<"acceso" | "demo">("acceso");
  // la pestaña Demo abre en el ciudadano; los demás roles viven en "Servidores públicos"
  const [vista, setVista] = useState<"ciudadano" | "servidores">("ciudadano");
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
      if (rev.demoRol !== "ciudadano") {
        setRol(rev.demoRol);
        setVista("servidores");
      }
      setPestana("demo");
    }
    if (rev.estado === "demo" || rev.estado === "entrando") setPestana("demo");
    if (rev.estado === "entrando") setEntrandoRol(rev.demoRol ?? "ciudadano");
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
    setTimeout(() => router.push(a), reduce ? 0 : dur.base * 1000);
  }

  // al cambiar de vista con el teclado, el foco cae en lo que sigue: el rol elegido o Entrar
  function cambiarVista(v: "ciudadano" | "servidores") {
    setErrorDemo(null);
    setVista(v);
    requestAnimationFrame(() => {
      if (v === "servidores") document.querySelector<HTMLElement>(`[data-rol="${rol}"]`)?.focus();
      else entrarRef.current?.focus();
    });
  }

  async function entrarDemo(id: RoleId) {
    if (entrandoRol) return;
    if (id !== "ciudadano") setRol(id);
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
      {/* el logo del mapa vive en una sección inerte: este enlace, encima y con su misma caja, lleva a la portada */}
      <Link
        href="/"
        aria-label="ARCO, ir al inicio"
        className="fixed top-[clamp(1.75rem,4vh,3.5rem)] left-[clamp(1.5rem,3.6vw,4.5rem)] z-10 hidden aspect-2/1 h-[clamp(4.5rem,10.5vh,8rem)] rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background md:block"
      />
      {/* display: decorativo y fuera del orden de Tab */}
      <section aria-hidden="true" inert className="hidden bg-muted md:sticky md:top-0 md:block md:h-dvh dark:bg-card">
        <motion.div
          className="h-full"
          animate={{ opacity: saliendo ? 0 : 1 }}
          transition={{ duration: dur.base, ease: ease.in }}
        >
          <MapaAcceso forzarQuieto={r.movimientoReducido} />
        </motion.div>
      </section>
      <p className="sr-only">{T.sr}</p>

      {/* banda móvil: estática */}
      <div className="border-b border-border bg-muted px-6 pt-9 pb-8 sm:px-10 md:hidden dark:bg-card">
        <Link href="/" aria-label="ARCO, ir al inicio" className="inline-block rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">
          <ArcoLockup aria-hidden className="h-14 w-auto text-brand dark:text-foreground" />
        </Link>
      </div>

      <motion.div
        className="flex min-h-0 flex-col border-border px-6 py-6 sm:px-10 md:min-h-dvh md:border-l md:px-10 xl:px-14"
        animate={{ opacity: saliendo ? 0 : 1, y: saliendo ? -6 : 0 }}
        transition={{ duration: dur.base, ease: ease.in }}
      >
        <div className="flex flex-1 flex-col justify-center py-6">
          <div className="w-full max-w-sm">
            {motivo && (
              <div className="mb-6">
                <AvisoEstado texto={motivo} />
              </div>
            )}

            <Tabs value={pestana} onValueChange={(v) => setPestana(v as "acceso" | "demo")} className="gap-0">
              {demoVisible && (
                <div className="relative">
                {pestana === "demo" && (
                  <span className="absolute top-5 right-0 z-10 -translate-y-1/2 rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground">
                    {T.demoInsignia}
                  </span>
                )}
                <TabsList variant="line" className="mb-7 h-10 w-full justify-start gap-6 border-b border-border p-0">
                  <TabsTrigger value="acceso" className="h-10 flex-none px-0 text-sm">
                    {T.accesoTab}
                  </TabsTrigger>
                  {/* Demo como botón: azul relleno con un brillo en el borde, para que se vea al primer vistazo */}
                  <TabsTrigger
                    value="demo"
                    className="h-8 flex-none self-center rounded-md border-transparent! px-3.5 text-sm font-semibold text-signal-foreground! after:hidden hover:brightness-110 data-active:shadow-[0_0_18px_-4px_var(--signal)]!"
                    style={{
                      background:
                        "linear-gradient(var(--signal), var(--signal)) padding-box, linear-gradient(135deg, rgb(255 255 255 / 0.95), var(--signal) 32%, var(--signal) 68%, rgb(255 255 255 / 0.55)) border-box",
                    }}
                  >
                    {T.demoTab}
                  </TabsTrigger>
                </TabsList>
                </div>
              )}

              {pestana === "acceso" && (
              <div role="tabpanel" aria-label={T.accesoTab}>
                {<FormularioAcceso key={`${r.estado ?? "base"}-${r.validacion}`} servicio={servicio} validacion={config?.validacion ?? r.validacion} forzado={r.estado} onSesion={aterrizar} />}
              </div>
              )}

              {pestana === "demo" && (
              <div role="tabpanel" aria-label={T.demoTab}>
                <div className="flex flex-col gap-4">
                  <h1 className="text-[2rem] leading-tight font-semibold tracking-[-0.025em] text-foreground">{vista === "ciudadano" ? T.demoCiudadano : T.servidores}</h1>
                  {errorDemo === "DEMO_NO_DISPONIBLE" ? (
                    <RegionError error={errorDemo} />
                  ) : vista === "ciudadano" ? (
                    <>
                      <Button ref={entrarRef} size="lg" className={BOTON_PRIMARIO} onClick={() => entrarDemo("ciudadano")} disabled={!!entrandoRol} aria-busy={!!entrandoRol}>
                        {entrandoRol && <Spinner aria-hidden="true" />}
                        {entrandoRol ? T.entrando : T.entrar}
                      </Button>
                      <RegionError error={errorDemo} onAccion={() => entrarDemo("ciudadano")} className="empty:-mt-4" />
                      <Button variant="ghost" className="-mr-2.5 self-end text-muted-foreground" onClick={() => cambiarVista("servidores")} disabled={!!entrandoRol}>
                        {T.servidores}
                        <ArrowRightIcon aria-hidden="true" />
                      </Button>
                    </>
                  ) : (
                    <>
                      <SelectorRol valor={rol} onCambio={setRol} onEntrar={entrarDemo} enviando={entrandoRol}>
                        <Button ref={entrarRef} size="lg" className={cn(BOTON_PRIMARIO, "rounded-t-none")} onClick={() => entrarDemo(rol)} disabled={!!entrandoRol} aria-busy={!!entrandoRol} aria-describedby={FRASE_ID}>
                          {entrandoRol && <Spinner aria-hidden="true" />}
                          {entrandoRol ? T.entrando : T.entrar}
                        </Button>
                      </SelectorRol>
                      <RegionError error={errorDemo} onAccion={() => entrarDemo(rol)} className="empty:-mt-4" />
                      <Button variant="ghost" className="-ml-2.5 self-start text-muted-foreground" onClick={() => cambiarVista("ciudadano")} disabled={!!entrandoRol}>
                        <ArrowLeftIcon aria-hidden="true" />
                        {T.volverCiudadano}
                      </Button>
                    </>
                  )}
                </div>
              </div>
              )}
            </Tabs>
          </div>
        </div>

        <footer className="min-h-5">
          <EstadoHub key={String(r.hubCaido)} servicio={servicio} />
        </footer>
      </motion.div>
    </main>
  );
}

