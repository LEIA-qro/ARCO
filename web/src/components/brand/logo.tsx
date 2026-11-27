import { useId } from "react";

type Props = React.SVGProps<SVGSVGElement>;

/** Glifo: sello circular con los tres arcos y el punto que sale (ámbar). Hereda `color`. */
export function ArcoGlyph(props: Props) {
  const id = useId();
  return (
    <svg viewBox="0 0 240 240" role="img" aria-label="ARCO" {...props}>
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="240" height="240">
        <rect width="240" height="240" fill="#fff" />
        <rect x="64" y="82" width="112" height="12" fill="#000" />
        <path fill="#000" d="M60 166V124a16 16 0 0 1 32 0v42ZM104 166V124a16 16 0 0 1 32 0v42ZM148 166V124a16 16 0 0 1 32 0v42Z" />
      </mask>
      <path d="M170.42 210.96A104 104 0 1 1 210.96 170.42" fill="none" stroke="currentColor" strokeWidth="14" />
      <circle cx="120" cy="120" r="84" fill="currentColor" mask={`url(#${id})`} />
      <circle cx="193.54" cy="193.54" r="15" fill="var(--signal, currentColor)" />
    </svg>
  );
}

/** Lockup: sello rectangular + nombre. Hereda `color`. No usar a menos de 24 px de alto. */
export function ArcoLockup(props: Props) {
  const id = useId();
  return (
    <svg viewBox="0 0 480 240" role="img" aria-label="ARCO" {...props}>
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="480" height="240">
        <rect width="480" height="240" fill="#fff" />
        <rect x="50" y="74" width="116" height="12" fill="#000" />
        <path fill="#000" d="M51 164V115a15 15 0 0 1 30 0v49ZM93 164V115a15 15 0 0 1 30 0v49ZM135 164V115a15 15 0 0 1 30 0v49Z" />
      </mask>
      <rect x="12" y="36" width="456" height="168" rx="22" fill="none" stroke="currentColor" strokeWidth="12" />
      <rect x="36" y="60" width="144" height="120" rx="8" fill="currentColor" mask={`url(#${id})`} />
      <g transform="translate(206 91.2) scale(0.9)" fill="none" stroke="currentColor" strokeWidth="14">
        <path d="M7 64V30a21 21 0 0 1 42 0v34M7 42h42" />
        <path d="M77 64V7h19a17.5 17.5 0 0 1 0 35H77M98 42l20 22" />
        <path d="M185.68 14.32A25 25 0 1 0 185.68 49.68" />
        <circle cx="236" cy="32" r="25" />
      </g>
    </svg>
  );
}
