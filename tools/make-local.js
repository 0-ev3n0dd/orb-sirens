// Lets the game run by double-clicking index.html. Usage: node tools/make-local.js [game folder]
// Writes assets/local/ from the art. Run it on a copy you are about to zip; the web version does not need it.
const fs = require('fs'), path = require('path');
const root = path.resolve(process.argv[2] || path.join(__dirname, '..')), A = path.join(root, 'assets'), out = path.join(A, 'local');
const mime = { '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png' };
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out);
let n = 0, bytes = 0;
(function walk(dir) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) { if (p !== out) walk(p); continue; }
    const m = mime[path.extname(f.name)]; if (!m) continue;
    const rel = path.relative(A, p).split(path.sep).join('/'), s = `OSLocal.put(${JSON.stringify('assets/' + rel)},"data:${m};base64,${fs.readFileSync(p).toString('base64')}")`;
    fs.writeFileSync(path.join(out, rel.replace(/\//g, '__') + '.js'), s); n++; bytes += s.length;
  }
})(A);
fs.writeFileSync(path.join(out, 'index.js'), 'OSLocal.pack = true;\n');
console.log(n + ' pictures, ' + (bytes / 1048576).toFixed(1) + ' MB');
