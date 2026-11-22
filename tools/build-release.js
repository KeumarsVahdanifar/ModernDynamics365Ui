/*
 * Builds the package you hand to another organisation or brand: dist/ModernUI-<version>.zip
 *
 *   node tools/build-release.js [--config <file>] [--lang 1033]      (options go to build-solution.js)
 *
 * It rebuilds the solutions and the console preview first, then packs only what an admin needs:
 *   ModernUI-<version>/
 *     README.md
 *     solution/ModernUI_<v>_managed.zip, ModernUI_<v>.zip      the solution install
 *     server-file/uclient/modern/...  + deploy/*.ps1            the server-file install
 *     preview/ModernUI-console-preview.js                       try it in the browser console
 * Not included: the copy of Microsoft's client files, the test tools and their example record ids.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { zip } = require('./zip');

const root = path.resolve(__dirname, '..');
const pass = process.argv.slice(2);
execFileSync(process.execPath, [path.join(__dirname, 'build-solution.js')].concat(pass), { stdio: 'inherit' });
execFileSync(process.execPath, [path.join(__dirname, 'build-console-preview.js')], { stdio: 'inherit' });

const version = (fs.readFileSync(path.join(root, 'uclient', 'modern', 'modern.js'), 'utf8').match(/VERSION = '([^']+)'/) || [])[1];
// the main.htm line asks for modern.js?v=<version>, so browsers fetch each release once (not a cached older file)
for (const f of [path.join(root, 'uclient', 'modern', 'INJECT.txt'), path.join(root, 'uclient', 'main.htm')]) {
    const s = fs.readFileSync(f, 'latin1'), t = s.replace(/(\/uclient\/modern\/modern(?:\.config)?\.js)(\?v=[^"]*)?"/g, '$1?v=' + version + '"');
    if (t !== s) { fs.writeFileSync(f, t, 'latin1'); console.log('version in ' + path.relative(root, f) + ': ' + version); }
}
const tag = version + '.0';
const top = 'ModernUI-' + version + '/';
const entries = [];
const add = (rel, src) => entries.push({ name: top + rel, data: fs.readFileSync(path.join(root, src || rel)) });
function addDir(relDir, destDir) {
    for (const f of fs.readdirSync(path.join(root, relDir)).sort()) {
        const p = path.join(relDir, f);
        if (fs.statSync(path.join(root, p)).isDirectory()) addDir(p, destDir + f + '/');
        else add(destDir + f, p);
    }
}
add('README.md');
['ModernUI_' + tag.replace(/\./g, '_') + '_managed.zip', 'ModernUI_' + tag.replace(/\./g, '_') + '.zip'].forEach((z) => add('solution/' + z, path.join('dist', z)));
addDir(path.join('uclient', 'modern'), 'server-file/uclient/modern/');
add('server-file/deploy/Install-ModernUi.ps1', path.join('deploy', 'Install-ModernUi.ps1'));
add('server-file/deploy/Uninstall-ModernUi.ps1', path.join('deploy', 'Uninstall-ModernUi.ps1'));
add('preview/ModernUI-console-preview.js', path.join('preview', 'ModernUI-console-preview.js'));

// nothing organisation-specific may ship: refuse to pack when a known pattern shows up in a text file
const banned = (process.env.MODERNUI_BANNED || '').split(',').map((s) => s.trim()).filter(Boolean);
for (const e of entries) {
    if (!/\.(js|css|md|txt|ps1|htm)$/i.test(e.name)) continue;
    const t = e.data.toString('utf8');
    for (const b of banned) if (t.toLowerCase().includes(b.toLowerCase())) throw new Error('"' + b + '" found in ' + e.name);
}

const file = path.join(root, 'dist', 'ModernUI-' + version + '.zip');
fs.writeFileSync(file, zip(entries));
console.log('wrote ' + path.relative(root, file) + ' (' + Math.round(fs.statSync(file).size / 1024) + ' KB, ' + entries.length + ' files)');
entries.forEach((e) => console.log('  ' + e.name.slice(top.length)));
