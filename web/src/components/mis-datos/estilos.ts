/**
 * Estilos compartidos del portal ciudadano. Objetivos táctiles de 44 px o más; botón principal de
 * 48 px a ancho completo. En oscuro el `primary` del sistema es casi blanco, así que el botón
 * principal usa el azul de marca (igual que la pantalla de acceso).
 */
export const BOTON_PRINCIPAL =
  "h-12 w-full rounded-lg bg-brand text-[17px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgb(0_0_0/0.16),0_8px_18px_-10px_var(--brand)] hover:bg-brand/90 dark:bg-brand-3 dark:text-background dark:shadow-none dark:hover:bg-brand-3/90 disabled:opacity-60 aria-disabled:opacity-60";

/** Botón secundario de texto (Salir, Atrás): 44 px de alto. */
export const BOTON_TEXTO = "h-11 gap-1.5 px-3 text-[15px] font-medium text-foreground";

export const ENTRADA =
  "h-12 rounded-lg bg-background px-3.5 text-[17px] md:text-[17px] dark:bg-input/20";

export const TITULO = "text-[1.75rem] leading-[1.15] font-semibold tracking-[-0.022em] text-foreground outline-none sm:text-[2rem]";

/**
 * Error de captura sin rojo: el rojo (`--destructive` = `--blocked`) queda para "Se bloqueó". Un campo
 * inválido lleva un borde neutro más marcado; el aviso dice qué falta, con icono.
 */
export const INVALIDO_NEUTRO =
  "aria-invalid:border-foreground/45 aria-invalid:ring-foreground/10 dark:aria-invalid:border-foreground/45 dark:aria-invalid:ring-foreground/15";
export const OPCION_INVALIDA = "border-foreground/45";
