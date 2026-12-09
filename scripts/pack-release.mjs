#!/usr/bin/env node
/**
 * scripts/pack-release.mjs
 * Utilitas pengemasan rilis tanpa dependensi (zero npm install).
 *
 * Penggunaan:
 *   node scripts/pack-release.mjs 2.0.1
 *
 * Menghasilkan di folder `release/`:
 *   1. release/indeks-peta-rbi-v<versi>.zip   -> Paket ZIP modular bersih (index.html, css/, js/, assets/)
 *   2. release/index_peta_RBI_v<versi>.html   -> Versi 1 file HTML tunggal untuk serah terima ke DSTIG
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const rootDir = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const version = (process.argv[2] || '2.0.0').replace(/^v/i, '');
const releaseDir = path.join(rootDir, 'release');

fs.mkdirSync(releaseDir, { recursive: true });

// 1. Build single-file HTML (menggabungkan semua css/*.css dan js/*.js lokal)
const indexPath = path.join(rootDir, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');

const cssBlockMatches = [...html.matchAll(/^[ \t]*<link\s+rel="stylesheet"\s+href="(css\/[^"]+)"\s*\/?>[ \t]*$/gm)];
if (cssBlockMatches.length > 0) {
    const combinedCss = cssBlockMatches
        .map((m) => {
            const relPath = m[1];
            const content = fs.readFileSync(path.join(rootDir, relPath), 'utf8');
            return `/* --- ${relPath} --- */\n${content}`;
        })
        .join('\n\n');

    let replacedCss = false;
    html = html.replace(/^[ \t]*<link\s+rel="stylesheet"\s+href="css\/[^"]+"\s*\/?>[ \t]*\r?\n?/gm, () => {
        if (replacedCss) return '';
        replacedCss = true;
        return `    <style>\n${combinedCss}\n    </style>\n`;
    });
}

const jsBlockMatches = [...html.matchAll(/^[ \t]*<script\s+src="(js\/[^"]+)"><\/script>[ \t]*$/gm)];
if (jsBlockMatches.length > 0) {
    const combinedJs = jsBlockMatches
        .map((m) => {
            const relPath = m[1];
            const content = fs.readFileSync(path.join(rootDir, relPath), 'utf8');
            return `// --- ${relPath} ---\n${content}`;
        })
        .join('\n\n');

    let replacedJs = false;
    html = html.replace(/^[ \t]*<script\s+src="js\/[^"]+"><\/script>[ \t]*\r?\n?/gm, () => {
        if (replacedJs) return '';
        replacedJs = true;
        return `    <script>\n${combinedJs}\n    </script>\n`;
    });
}

const singleHtmlOut = path.join(releaseDir, `index_peta_RBI_v${version}.html`);
fs.writeFileSync(singleHtmlOut, html, 'utf8');
console.log(`[OK] Single-file HTML dibuat: ${path.relative(rootDir, singleHtmlOut)} (${(fs.statSync(singleHtmlOut).size / 1024).toFixed(1)} KB)`);

// 2. Build modular ZIP archive (index.html, css/, js/, assets/)
const zipOut = path.join(releaseDir, `indeks-peta-rbi-v${version}.zip`);
if (fs.existsSync(zipOut)) fs.unlinkSync(zipOut);

if (process.platform === 'win32') {
    const psCmd = `Compress-Archive -Path 'index.html','css','js','assets' -DestinationPath '${zipOut.replace(/'/g, "''")}' -Force`;
    execFileSync('powershell.exe', ['-NoProfile', '-Command', psCmd], { cwd: rootDir, stdio: 'inherit' });
} else {
    execFileSync('zip', ['-r', zipOut, 'index.html', 'css', 'js', 'assets'], { cwd: rootDir, stdio: 'inherit' });
}
console.log(`[OK] Paket ZIP modular dibuat: ${path.relative(rootDir, zipOut)} (${(fs.statSync(zipOut).size / 1024).toFixed(1)} KB)`);
