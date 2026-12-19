// Copies three.js from node_modules into public/alpine-race/vendor/ as minified ES modules.
// The race is a static page with no bundler, so it needs its own copy.
// Run again after upgrading three:  node scripts/vendor-alpine-three.cjs
const fs = require('node:fs');
const path = require('node:path');
const { minify } = require('next/dist/compiled/terser');

const root = path.join(__dirname, '..');
const from = path.join(root, 'node_modules/three');
const to = path.join(root, 'public/alpine-race/vendor');
const version = JSON.parse(fs.readFileSync(path.join(from, 'package.json'), 'utf8')).version;
const banner = `/* three.js ${version} · MIT License · Copyright 2010-2026 Three.js Authors · https://threejs.org */`;

(async () => {
  fs.mkdirSync(to, { recursive: true });
  for (const name of ['three.core', 'three.module']) {
    const source = fs.readFileSync(path.join(from, 'build', name + '.js'), 'utf8')
      .replaceAll("'./three.core.js'", "'./three.core.min.js'");
    const out = await minify(source, { module: true, compress: { passes: 1 }, mangle: true, format: { comments: false, preamble: banner } });
    fs.writeFileSync(path.join(to, name + '.min.js'), out.code + '\n');
    console.log(`${name}.min.js  ${(source.length / 1024).toFixed(0)} kB -> ${(out.code.length / 1024).toFixed(0)} kB`);
  }
  fs.copyFileSync(path.join(from, 'LICENSE'), path.join(to, 'LICENSE'));
})().catch((e) => { console.error(e); process.exit(1); });
