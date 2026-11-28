// Copia el worker de PBKDF2 de ALTCHA a public/ antes de `next dev` y `next build` (issue 91).
// La web usa `altcha/external` (sin workers incrustados en blob:), así que el worker se sirve desde el
// mismo origen y cumple `worker-src 'self'`. Se copia del paquete instalado: la versión es la de
// package-lock.json y no se sube al repo (.gitignore).
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const origen = join(raiz, "node_modules", "altcha", "dist", "workers", "pbkdf2.js");
const destino = join(raiz, "public", "altcha-pbkdf2.js");
mkdirSync(dirname(destino), { recursive: true });
copyFileSync(origen, destino);
console.log("altcha: worker copiado a public/altcha-pbkdf2.js");
