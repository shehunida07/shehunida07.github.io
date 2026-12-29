// Builds the site from src/ into docs/, the folder GitHub Pages serves.
//   node build.mjs            build
//   node build.mjs --check    fail if docs/ is out of date
//   node build.mjs --release  build, and fail if the GitHub username is missing
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(fileURLToPath(import.meta.url));
const SRC = join(ROOT, "src");
const DOCS = join(ROOT, "docs");
const read = (path) => readFileSync(join(SRC, path), "utf8").replace(/\r\n/g, "\n");
const walk = (dir) => readdirSync(dir).flatMap((name) => {
  const path = join(dir, name);
  return statSync(path).isDirectory() ? walk(path) : [path];
});
const escape = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** Replaces {{a.b}} with values. An unknown name stops the build, so typos cannot reach the site. */
function fill(template, values) {
  return template.replace(/\{\{([\w.-]+)\}\}/g, (_, path) => {
    const value = path.split(".").reduce((object, key) => object?.[key], values);
    if (value === undefined) throw new Error(`Unknown placeholder {{${path}}}`);
    return value;
  });
}

const receipt = (project) => `<dl class="receipt facts">${project.facts
  .map(([term, detail]) => `<div><dt>${escape(term)}</dt><dd>${escape(detail)}</dd></div>`).join("")}</dl>`;

function contactLinks(site, github) {
  const links = [];
  if (site.email) links.push(`<a class="button" href="mailto:${escape(site.email)}">Email me</a>`);
  if (site.linkedin) links.push(`<a class="button" href="${escape(site.linkedin)}">LinkedIn</a>`);
  links.push(`<a class="button${links.length ? " quiet" : ""}" href="${github}">GitHub</a>`);
  return links.join("\n");
}

function build(out) {
  const site = JSON.parse(read("site.json"));
  const username = site.username || "YOUR-USERNAME";
  const origin = `https://${username.toLowerCase()}.github.io`;
  const github = `https://github.com/${username}`;
  const projects = site.projects.map((project) => ({ ...project, demo: `/${project.repo}/`, source: `${github}/${project.repo}`, page: `/work/${project.id}.html` }));
  const shared = {
    site, github, origin,
    source: `${github}/${username}.github.io`,
    contact: contactLinks(site, github),
    tests: projects.reduce((sum, project) => sum + project.tests, 0),
    ...Object.fromEntries(projects.map((project) => [project.id, project])),
  };

  rmSync(out, { recursive: true, force: true });
  for (const folder of ["css", "js", "fonts", "images"]) cpSync(join(SRC, folder), join(out, folder), { recursive: true });

  const layout = read("layout.html"), caseLayout = read("case.html"), urls = [];
  for (const file of walk(join(SRC, "pages"))) {
    const path = relative(join(SRC, "pages"), file).replaceAll("\\", "/");
    // Each page starts with its title and description as JSON in a comment.
    const [, meta, content] = read(`pages/${path}`).match(/^<!--(\{[\s\S]*?\})-->\n([\s\S]*)$/);
    const page = { index: "", ...JSON.parse(meta) };
    let body = content;
    if (page.project) {
      const position = projects.findIndex((project) => project.id === page.project);
      const project = projects[position];
      body = fill(caseLayout, { ...shared, page, project, receipt: receipt(project), next: projects[(position + 1) % projects.length], content: fill(content, { ...shared, project }) });
    } else body = fill(content, shared);
    const url = origin + "/" + path.replace(/index\.html$/, "");
    if (page.index !== "noindex") urls.push(url);
    const html = fill(layout, { ...shared, page: { ...page, url, robots: page.index === "noindex" ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">` }, content: body });
    mkdirSync(dirname(join(out, path)), { recursive: true });
    writeFileSync(join(out, path), html);
  }
  writeFileSync(join(out, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.sort().map((url) => `  <url><loc>${url}</loc></url>`).join("\n")}\n</urlset>\n`);
  writeFileSync(join(out, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
  writeFileSync(join(out, ".nojekyll"), "");
  return { username: site.username, pages: urls.length };
}

if (process.argv.includes("--check")) {
  const temp = mkdtempSync(join(tmpdir(), "site-"));
  build(temp);
  const list = (dir) => (existsSync(dir) ? walk(dir).map((file) => relative(dir, file)).sort() : []);
  const fresh = list(temp), current = list(DOCS);
  const stale = fresh.join() !== current.join() || fresh.some((file) => !readFileSync(join(temp, file)).equals(readFileSync(join(DOCS, file))));
  rmSync(temp, { recursive: true, force: true });
  if (stale) { console.error("docs/ is out of date. Run: npm run build"); process.exit(1); }
  console.log("docs/ is up to date.");
} else {
  const result = build(DOCS);
  console.log(`Built ${result.pages} pages into docs/.`);
  if (!result.username) {
    console.warn('Set "username" in src/site.json before publishing: GitHub links are placeholders.');
    if (process.argv.includes("--release")) process.exit(1);
  }
}
