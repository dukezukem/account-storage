// Builds Account-Storage.html: one file with the styles, regions and app inside.
// Double-click the file to open the app. No server and no internet are needed.
const fs = require('fs');
const path = require('path');

const root = __dirname;
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const outFile = path.join(root, 'Account-Storage.html');

// A closing script tag inside inline code would end the tag early.
const escapeScript = (js) => js.replace(/<\/script/gi, '<\\/script');

let html = read('index.html');
const css = read('styles.css');
const regions = read('regions.js');
const app = read('app.js');
const favicon = read('favicon.svg');

html = html.replace(
  /<link rel="icon"[^>]*>/,
  () => `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(favicon.trim())}">`,
);

html = html.replace(
  /<link rel="stylesheet" href="\/styles\.css[^"]*">/,
  () => `<style>\n${css}\n</style>`,
);

html = html.replace(/\s*<script src="\/regions\.js[^"]*" defer><\/script>/, '');
html = html.replace(/\s*<script src="\/app\.js[^"]*" defer><\/script>/, '');

// Inline scripts run at the end of the body, when the form and list exist.
const scripts = `<script>\n${escapeScript(regions)}\n</script>\n<script>\n${escapeScript(app)}\n</script>\n`;
html = html.replace('</body>', () => `${scripts}</body>`);

if (html.includes('/styles.css') || html.includes('/regions.js') || html.includes('/app.js')) {
  throw new Error('Build failed: a local file link is still in the HTML.');
}

fs.writeFileSync(outFile, html);
const kb = Math.round(Buffer.byteLength(html) / 1024);
console.log(`Built ${path.basename(outFile)} (${kb} KB)`);
