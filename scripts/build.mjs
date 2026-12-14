// Copie les fichiers servis dans dist/ (sans tests, docs ni outils) pour le déploiement.
import { cpSync, rmSync, mkdirSync } from 'node:fs';

const FILES = ['index.html', 'manifest.webmanifest', 'sw.js', '_headers', 'css', 'js', 'img', 'fonts', 'icons'];
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');
for (const f of FILES) cpSync(f, `dist/${f}`, { recursive: true });
console.log('dist/ prêt');
