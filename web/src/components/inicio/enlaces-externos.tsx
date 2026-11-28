/**
 * Glifos de GitHub (el repo) y de LEIA (overfitters.space) junto al logo de la cabecera.
 * Los SVG van en línea: sin red ni CDN. El glifo de LEIA es la estrella del favicon de su sitio.
 */

const REPO = "https://github.com/LEIA-qro/hackaton-cripto-2026";
const LEIA = "https://overfitters.space/";

const ENLACE =
  "inline-flex size-10 items-center justify-center rounded-md text-foreground/70 transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:size-11";

function GlifoGithub({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

function GlifoLeia({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 256 256" aria-hidden="true" className={className}>
      <path fill="currentColor" d="M238 18 157 128 204 204 128 157 18 238 99 128 52 52 128 99Z" />
      <g fill="none" stroke="currentColor" strokeWidth="9" strokeLinecap="round">
        <path d="M88.957 51.373A86 86 0 0 1 167.043 51.373" />
        <path d="M204.627 88.957A86 86 0 0 1 204.627 167.043" />
        <path d="M167.043 204.627A86 86 0 0 1 88.957 204.627" />
        <path d="M51.373 167.043A86 86 0 0 1 51.373 88.957" />
      </g>
    </svg>
  );
}

export function EnlacesExternos() {
  return (
    <div className="flex items-center gap-0.5">
      <a href={REPO} target="_blank" rel="noopener noreferrer" aria-label="Código de ARCO en GitHub" className={ENLACE}>
        <GlifoGithub className="size-5 md:size-6" />
      </a>
      <a href={LEIA} target="_blank" rel="noopener noreferrer" aria-label="LEIA, Overfitters" className={ENLACE}>
        <GlifoLeia className="size-7 md:size-8" />
      </a>
    </div>
  );
}
