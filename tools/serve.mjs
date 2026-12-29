// Local preview. Serves docs/ at the root, and the project repositories next to this
// one at /<repository>/, which is how GitHub Pages will arrange them.
//   node tools/serve.mjs [port]
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DOCS = join(ROOT, "docs");
const REPOS = JSON.parse(readFileSync(join(ROOT, "src", "site.json"), "utf8")).projects.map((project) => project.repo);
const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8",
};
const port = Number(process.argv[2]) || 4173;

function locate(pathname) {
  const repo = REPOS.find((name) => pathname === `/${name}` || pathname.startsWith(`/${name}/`));
  const base = repo ? resolve(ROOT, "..", repo) : DOCS;
  let file = resolve(base, "." + (repo ? pathname.slice(repo.length + 1) || "/" : pathname));
  if (file !== base && !file.startsWith(base + sep)) return null; // stay inside the served folder
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
  return existsSync(file) ? file : null;
}

createServer((request, response) => {
  let file = null;
  try { file = locate(decodeURIComponent(new URL(request.url, "http://localhost").pathname)); } catch { /* malformed address: answer 404 */ }
  const found = file ?? join(DOCS, "404.html");
  response.writeHead(file ? 200 : 404, { "Content-Type": TYPES[extname(found)] ?? "application/octet-stream", "Cache-Control": "no-store" });
  createReadStream(found).pipe(response);
}).listen(port, "127.0.0.1", () => console.log(`Preview: http://localhost:${port}`));
