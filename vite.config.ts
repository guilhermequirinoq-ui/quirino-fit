import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';

/**
 * Gera o service worker no build com a lista de pré-cache de todos os
 * arquivos emitidos (JS, CSS, fontes) + arquivos de /public.
 */
function serviceWorkerPlugin(): Plugin {
  return {
    name: 'qf-service-worker',
    apply: 'build',
    generateBundle(_options, bundle) {
      const files = new Set<string>(['./', 'index.html']);
      for (const name of Object.keys(bundle)) {
        if (!name.endsWith('.map')) files.add(name);
      }
      const walk = (dir: string) => {
        for (const f of readdirSync(dir)) {
          const full = join(dir, f);
          if (statSync(full).isDirectory()) walk(full);
          else if (!f.endsWith('sw-template.js') && !f.endsWith('.apk')) files.add(relative('public', full).replaceAll('\\', '/'));
        }
      };
      walk('public');
      const list = [...files].sort();
      const hash = createHash('sha256').update(list.join('|')).update(String(Date.now())).digest('hex').slice(0, 10);
      const template = readFileSync('src/sw-template.js', 'utf8');
      const source = template
        .replace('__PRECACHE__', JSON.stringify(list, null, 0))
        .replace('__VERSION__', hash);
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), serviceWorkerPlugin()],
  build: { target: 'es2020', chunkSizeWarningLimit: 900 },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
} as never);
