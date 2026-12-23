// Gera ícones do app Android, ícone adaptativo e telas de abertura a partir de public/icons/icon.svg.
import { createRequire } from 'node:module';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const { chromium } = createRequire(import.meta.url)(process.env.PW_PATH || 'playwright');
const svg = readFileSync('public/icons/icon.svg', 'utf8');
// versão sem o fundo arredondado (para o primeiro plano do ícone adaptativo e a abertura)
const mark = svg.replace(/<rect[^>]*\/>/, '');
const RES = 'android/app/src/main/res';
const browser = await chromium.launch();
const page = await browser.newPage();
async function render(file, w, h, content, inner, bg) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(`<html><body style="margin:0;background:${bg ?? 'transparent'}">
    <div style="width:${w}px;height:${h}px;display:flex;align-items:center;justify-content:center">
    ${content.replace('<svg ', `<svg width="${inner}" height="${inner}" `)}</div></body></html>`);
  await page.screenshot({ path: file, omitBackground: !bg });
}
const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
for (const [d, f] of Object.entries(dens)) {
  const dir = `${RES}/mipmap-${d}`;
  await render(`${dir}/ic_launcher.png`, 48 * f, 48 * f, svg, 48 * f);
  await render(`${dir}/ic_launcher_round.png`, 48 * f, 48 * f, svg.replace('rx="112"', 'rx="256"'), 48 * f);
  // primeiro plano: 108dp com a marca dentro da zona segura de 66dp
  await render(`${dir}/ic_launcher_foreground.png`, 108 * f, 108 * f, mark, 76 * f);
}
for (const dir of readdirSync(RES).filter((x) => x.startsWith('drawable'))) {
  const file = `${RES}/${dir}/splash.png`;
  if (!existsSync(file)) continue;
  const out = execFileSync('python3', ['-c', `from PIL import Image; print(*Image.open('${file}').size)`]).toString().trim().split(' ').map(Number);
  const [w, h] = out;
  await render(file, w, h, mark, Math.round(Math.min(w, h) * 0.28), '#151917');
}
await browser.close();
