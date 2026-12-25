// Teste ponta a ponta no build de produção (vite preview) com Chromium.
// Uso: npm run build && node tests/e2e.mjs
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium, devices } = require(process.env.PW_PATH || 'playwright');

const PORT = 4179;
const URL = `http://localhost:${PORT}/`;
const SHOTS = process.env.SHOTS || 'tests/screens';
mkdirSync(SHOTS, { recursive: true });

const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort', '--bypass-lock'], { stdio: 'pipe' });
process.on('exit', () => server.kill());
await new Promise((r) => server.stdout.on('data', (d) => String(d).includes('Local') && r()));

let failures = 0;
const ok = (cond, msg) => {
  console.log(`${cond ? '✔' : '✘'} ${msg}`);
  if (!cond) failures++;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch();
const ctx = await browser.newContext({
  ...devices['Pixel 7'],
  deviceScaleFactor: 1,
  permissions: ['geolocation'],
  geolocation: { latitude: -23.5505, longitude: -46.6333, accuracy: 5 },
  locale: 'pt-BR',
  timezoneId: 'America/Sao_Paulo',
  acceptDownloads: true,
});
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
// Tiles de mapa não são acessíveis neste ambiente de teste (e offline retornam 504): ignorados.
page.on('console', (m) => m.type() === 'error' && !/tile\.openstreetmap|504|ERR_/.test(m.text()) && errors.push(m.text()));

const shot = (name) => page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: false });
const goto = async (hash) => {
  await page.evaluate((h) => (location.hash = h), hash);
  await sleep(250);
};

// ---------- carga inicial / PWA ----------
await page.goto(URL);
await page.waitForSelector('text=INICIAR CORRIDA');
ok(await page.locator('text=Nenhuma atividade ainda').isVisible(), 'Estado vazio no início');
const manifest = await page.evaluate(() => fetch('./manifest.webmanifest').then((r) => r.json()));
ok(manifest.name === 'QUIRINO FIT' && manifest.icons.length === 3, 'Manifest válido');
await page.waitForFunction(() => navigator.serviceWorker?.controller || navigator.serviceWorker?.ready, null, { timeout: 10000 });
await page.evaluate(() => navigator.serviceWorker.ready);
ok(true, 'Service worker registrado e ativo');

await page.fill('input[aria-label="Seu nome"]', 'Guilherme Quirino');
await page.click('button:has-text("Salvar")');
await page.waitForSelector('h1:has-text("Guilherme")');
ok(true, 'Saudação personalizada salva');
await shot('01-inicio-vazio');

// ---------- corrida com GPS simulado ----------
await goto('#/corrida');
await page.waitForSelector('text=GPS ativo', { timeout: 10000 });
ok(true, 'GPS adquirido (permissão concedida)');
await page.click('button:has-text("INICIAR CORRIDA")');
// anda para o norte ~4 m/s, 1 leitura por segundo
let lat = -23.5505;
const step = 4 / 111195;
for (let i = 0; i < 14; i++) {
  lat += step;
  await ctx.setGeolocation({ latitude: lat, longitude: -46.6333, accuracy: 5 });
  await sleep(1000);
}
// salto falso (GPS ruim): 2 km em 1 s, deve ser ignorado
await ctx.setGeolocation({ latitude: lat + 0.018, longitude: -46.6333, accuracy: 5 });
await sleep(1000);
// leitura imprecisa deve ser ignorada
await ctx.setGeolocation({ latitude: lat + 0.0005, longitude: -46.6333, accuracy: 120 });
await sleep(1000);
await ctx.setGeolocation({ latitude: lat + step, longitude: -46.6333, accuracy: 5 });
lat += step;
await sleep(1000);
const distText = await page.locator('text=Distância').first().locator('xpath=..').innerText();
const km = parseFloat(distText.match(/(\d+,\d+)/)[1].replace(',', '.'));
ok(km >= 0.04 && km <= 0.075, `Distância calculada por Haversine com filtro de saltos: ${km} km (esperado ~0,06)`);
await shot('02-corrida-ativa');

// pausa: tempo deve congelar e distância não deve somar
await page.click('button:has-text("PAUSAR")');
const t1 = await page.locator('.tnum', { hasText: /^\d\d:\d\d/ }).first().innerText();
for (let i = 0; i < 3; i++) {
  lat += step * 5;
  await ctx.setGeolocation({ latitude: lat, longitude: -46.6333, accuracy: 5 });
  await sleep(1000);
}
const t2 = await page.locator('.tnum', { hasText: /^\d\d:\d\d/ }).first().innerText();
ok(t1.slice(0, 5) === t2.slice(0, 5), `Cronômetro congelado na pausa (${t1.slice(0, 5)} → ${t2.slice(0, 5)})`);
await shot('03-corrida-pausada');
await page.click('button:has-text("CONTINUAR")');
for (let i = 0; i < 4; i++) {
  lat += step;
  await ctx.setGeolocation({ latitude: lat, longitude: -46.6333, accuracy: 5 });
  await sleep(1000);
}

// recuperação: recarrega a página no meio da corrida
await page.reload();
await page.waitForSelector('text=INICIAR CORRIDA, text=Corrida interrompida recuperada', { timeout: 5000 }).catch(() => {});
await goto('#/corrida');
ok(await page.locator('text=Corrida interrompida recuperada').isVisible(), 'Corrida interrompida recuperada após recarregar');
const recDist = await page.locator('text=Distância').first().locator('xpath=..').innerText();
ok(parseFloat(recDist.match(/(\d+,\d+)/)[1].replace(',', '.')) > 0.04, 'Pontos da rota recuperados do IndexedDB');
await page.click('button:has-text("CONTINUAR")');
for (let i = 0; i < 3; i++) {
  lat += step;
  await ctx.setGeolocation({ latitude: lat, longitude: -46.6333, accuracy: 5 });
  await sleep(1000);
}
await page.click('button:has-text("FINALIZAR")');
await page.fill('textarea', 'Corrida de teste');
await page.click('button:has-text("Salvar corrida")');
await page.waitForSelector('text=Parciais por km, text=Ritmo médio', { timeout: 5000 }).catch(() => {});
ok(page.url().includes('#/historico/'), 'Corrida salva e detalhe aberto');
ok(await page.locator('text=Corrida de teste').isVisible(), 'Observação salva');
await shot('04-detalhe-corrida');

// ---------- futebol ----------
await goto('#/futebol');
await page.click('button:has-text("Gerar treino")');
await page.click('button:has-text("SURPREENDA-ME")');
ok(await page.locator('button:has-text("Iniciar treino")').isVisible(), 'Gerador e SURPREENDA-ME funcionando');
await shot('05-futebol-gerado');
await page.click('button:has-text("Iniciar treino")');
await page.waitForSelector('text=Concluir');
await page.click('button:has-text("Iniciar")');
await sleep(1200);
await page.click('button:has-text("Concluir")');
await shot('06-futebol-sessao');
await page.click('button:has-text("Finalizar treino")');
await page.click('button:has-text("Salvar")');
await page.waitForTimeout(400);
ok(page.url().includes('#/historico/'), 'Treino de futebol salvo');

// ---------- treino físico ----------
await goto('#/treinos');
await shot('07-treinos');
// botão voltar do Android fecha a janela e permanece na tela
await page.locator('main button', { hasText: 'Agachamento livre' }).first().click();
await page.waitForSelector('[role=dialog]');
await page.goBack();
await page.waitForTimeout(300);
ok((await page.locator('[role=dialog]').count()) === 0 && page.url().includes('#/treinos'), 'Voltar do Android fecha a janela sem sair da tela');
await page.click('button:has-text("Treino rápido de pernas")');
await page.waitForSelector('text=Série 1 concluída');
await page.locator('button:has-text("Série 1 concluída")').first().click();
ok(await page.locator('text=Descanso ·').isVisible(), 'Cronômetro de descanso iniciado após a série');
await shot('08-treino-sessao');
await page.locator('button:has-text("Concluir")').first().click();
await page.click('button:has-text("Finalizar treino")');
await page.click('button:has-text("Salvar treino")');
await page.waitForTimeout(400);
ok(await page.locator('text=Exercícios realizados').isVisible(), 'Treino físico salvo com exercícios');

// ---------- planejamento ----------
await goto('#/plano');
await page.click('button:has-text("Adicionar")');
await page.locator('[role=dialog] button:has-text("Corrida")').click();
await page.locator('[role=dialog] button:has-text("Salvar")').click();
await page.waitForTimeout(300);
await page.waitForSelector('text=Corrida · moderada');
await page.locator('button:has-text("Pular")').last().click();
await page.waitForSelector('text=· pulado', { timeout: 3000 }).catch(() => {});
ok(await page.locator('text=· pulado').first().isVisible(), 'Item planejado pulado sem ser apagado');
await shot('09-planejamento');

// ---------- evolução / histórico ----------
await goto('#/evolucao');
ok(await page.locator('text=Comparar semanas').isVisible(), 'Painel de evolução com dados');
await shot('10-evolucao');
await goto('#/historico');
const rows = await page.locator('main button:has(.text-green)').count();
ok(rows >= 3, `Histórico lista as atividades (${rows})`);
await goto('#/inicio');
await page.waitForTimeout(300);
await shot('11-inicio-com-dados');

// ---------- registro manual: corrida e treino ----------
await goto('#/inicio');
await page.click('button:has-text("REGISTRAR ATIVIDADE")');
await page.waitForSelector('text=Registrar atividade');
await page.locator('input[aria-label=horas]').fill('0');
await page.locator('input[aria-label=min]').fill('25');
await page.locator('input[aria-label=seg]').fill('0');
await page.fill('input[placeholder="Ex.: 5,2"]', '5');
ok(await page.locator('text=5:00').first().isVisible(), 'Registro de corrida mostra ritmo calculado (5 km em 25 min = 5:00/km)');
await page.click('button:has-text("Salvar atividade")');
await page.waitForTimeout(400);
ok(page.url().includes('#/historico/') && (await page.locator('text=5,00').first().isVisible()), 'Corrida manual salva com a distância informada');

await goto('#/registrar');
await page.locator('main button:has-text("Treino")').first().click();
await page.click('button:has-text("Da biblioteca")');
await page.locator('[role=dialog] button:has(.line-clamp-2)').first().click();
await page.fill('input[aria-label="Nome do exercício"]', 'Supino reto');
await page.click('button[aria-label="Adicionar exercício"]');
const supino = page.locator('div.rounded-2xl, div[class*=rounded]').filter({ hasText: 'Supino reto' }).last();
await supino.locator('input').nth(0).fill('4');
await supino.locator('input').nth(1).fill('8');
await supino.locator('input').nth(2).fill('40');
await page.click('button:has-text("Salvar atividade")');
await page.waitForTimeout(400);
ok(await page.locator('text=4 × 8 · 40 kg').isVisible(), 'Treino manual salvo com séries, repetições e carga');
await page.click('button:has-text("Editar atividade")');
await page.waitForSelector('text=Salvar alterações');
await page.fill('textarea', 'Treino editado');
await page.click('button:has-text("Salvar alterações")');
await page.waitForTimeout(400);
ok((await page.locator('text=Treino editado').isVisible()) && (await page.locator('text=4 × 8 · 40 kg').isVisible()), 'Edição de atividade mantém os exercícios');
await shot('12-treino-manual');

// ---------- backup: exportar, apagar, importar ----------
await goto('#/config');
const [dl] = await Promise.all([page.waitForEvent('download'), page.click('button:has-text("Exportar JSON")')]);
const file = `${SHOTS}/backup.json`;
await dl.saveAs(file);
const backup = JSON.parse(readFileSync(file, 'utf8'));
ok(backup.app === 'quirino-fit' && backup.activities.length === 5, `Backup exportado (${backup.activities.length} atividades)`);
await page.click('button:has-text("Apagar todos os dados")');
await page.fill('[role=dialog] input', 'APAGAR');
await page.locator('[role=dialog] button:has-text("Apagar")').last().click();
await page.waitForTimeout(400);
await goto('#/historico');
ok(await page.locator('text=Nada por aqui').isVisible(), 'Dados apagados após confirmação');
await goto('#/config');
await page.setInputFiles('input[type=file]', file);
await page.locator('[role=dialog] button:has-text("Importar")').click();
await page.waitForTimeout(400);
await goto('#/historico');
ok((await page.locator('main button:has(.text-green)').count()) >= 3, 'Backup importado com sucesso');

// ---------- offline: derruba o servidor e recarrega ----------
server.kill();
await sleep(800);
await page.reload();
await page.waitForSelector('text=INICIAR CORRIDA', { timeout: 8000 }).catch(() => {});
await goto('#/inicio');
ok(await page.locator('text=INICIAR CORRIDA').isVisible(), 'App abre sem internet (service worker)');
ok(await page.locator('h1:has-text("Guilherme")').isVisible(), 'Dados persistem offline após recarregar');
await goto('#/historico');
ok((await page.locator('main button:has(.text-green)').count()) >= 3, 'Histórico disponível offline');

ok(errors.length === 0, `Sem erros de JavaScript${errors.length ? ': ' + errors.join(' | ') : ''}`);
await browser.close();
server.kill();
console.log(failures ? `\n${failures} falha(s)` : '\nTodos os testes E2E passaram');
process.exit(failures ? 1 : 0);
