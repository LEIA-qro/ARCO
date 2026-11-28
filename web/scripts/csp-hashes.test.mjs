// Generador de hashes CSP (issue #97, ARCO-LIVE-02). Vectores verificables con:
//   printf '%s' 'alert(1)' | openssl dgst -sha256 -binary | base64
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { collectHashes, cspHash, inlineScripts, writeHashes } from "./csp-hashes.mjs";

describe("csp-hashes", () => {
  it("hash del contenido exacto, en base64 y entre comillas simples", () => {
    expect(cspHash("alert(1)")).toBe("'sha256-bhHHL3z2vDgxUt0W3dWQOrprscmda2Y5pLsLg4GF+pI='");
    expect(cspHash(" alert(1)")).not.toBe(cspHash("alert(1)")); // un espacio cambia el hash
  });

  it("toma solo scripts inline ejecutables, sin tocar su contenido", () => {
    const html =
      '<script src="/a.js" async=""></script>' +
      '<script>self.__next_f=self.__next_f||[]</script>' +
      '<script id="_R_">\n  (function(){ "&amp;" })()\n</script>' +
      '<script type="application/json">{"no":"se ejecuta"}</script>' +
      '<SCRIPT type="module">import "/m.js"</SCRIPT>' +
      "<script></script>";
    expect(inlineScripts(html)).toEqual([
      "self.__next_f=self.__next_f||[]",
      '\n  (function(){ "&amp;" })()\n',
      'import "/m.js"',
    ]);
  });

  it("recorre subcarpetas, une sin repetir y escribe csp-hashes.txt", () => {
    const dir = mkdtempSync(join(tmpdir(), "csp-"));
    mkdirSync(join(dir, "panel"));
    writeFileSync(join(dir, "index.html"), "<script>alert(1)</script><script>b()</script>");
    writeFileSync(join(dir, "panel", "index.html"), "<script>alert(1)</script>");
    writeFileSync(join(dir, "panel", "x.txt"), "<script>no()</script>"); // no es HTML
    expect(collectHashes(dir).files).toBe(2);
    const { hashes } = writeHashes(dir);
    expect(hashes).toEqual([cspHash("alert(1)"), cspHash("b()")].sort());
    const lines = readFileSync(join(dir, "csp-hashes.txt"), "utf8").trim().split("\n");
    expect(lines).toEqual(hashes);
    expect(lines.every((l) => /^'sha256-[A-Za-z0-9+/]{43}='$/.test(l))).toBe(true);
  });
});
