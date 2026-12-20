// Comprueba PROjects antes de publicar: sintaxis de los scripts de la página y archivos locales que existen.
// Uso: node scripts/comprobar.mjs  (GitHub lo ejecuta solo en cada subida)
import { readFileSync, existsSync } from "node:fs";
const html = readFileSync("index.html", "utf8");
const errores = [];
// 1. Sintaxis de cada <script> de la página
[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].forEach((m, i) => {
  try { new Function(m[1]); } catch (e) { errores.push(`Script ${i + 1}: ${e.message}`); }
});
// 2. Archivos locales enlazados (las rutas que empiezan por «/» son de la web principal del Lab y no se comprueban aquí)
for (const [, ruta] of html.matchAll(/(?:href|src)="([^"#?]+)"/g)) {
  if (/^(https?:|mailto:|data:|\/)/.test(ruta) || ruta.includes("${")) continue; // «${…}» son enlaces que se rellenan al pintar
  if (!existsSync(ruta)) errores.push(`No existe: ${ruta}`);
}
if (errores.length) { console.error("✗ " + errores.join("\n✗ ")); process.exit(1); }
console.log("✓ Todo en orden.");
