# QUIRINO FIT

Aplicativo web (PWA) pessoal de acompanhamento de corrida com GPS, treinos físicos, futebol e evolução.
Funciona **offline** depois do primeiro carregamento. Todos os dados ficam **somente no aparelho** (IndexedDB) — sem contas, servidores ou APIs externas.

## Funcionalidades

| Área | O que faz |
|---|---|
| **Início** | Saudação, data, resumo da semana (distância, tempo, treinos), calendário semanal, sequência de dias ativos (descansos planejados e até 2 dias de pausa não quebram), próximo treino, gráficos semanais/mensais, histórico recente, botões INICIAR CORRIDA / INICIAR TREINO |
| **Corrida** | GPS real (Geolocation API), rota no mapa (Leaflet), distância por Haversine, cronômetro por timestamps, ritmo e velocidade médios, velocidade atual, calorias **estimadas**, pausar/continuar/finalizar, rota salva durante a atividade e recuperação após fechar o app, Wake Lock (tela ligada), aviso quando o sistema suspende o GPS em segundo plano, aviso de sinal perdido, voz opcional a cada km |
| **Treinos** | 40 exercícios em 8 categorias com ilustração, execução, séries, repetições/duração, descanso, nível; rotina semanal editável (trocar exercícios, reordenar, mover dias); alertas de recuperação; sessão com cronômetro de descanso e botão de concluir |
| **Futebol** | 32 exercícios com bola em 8 categorias; gerador por tempo (10/15/20/30 min), tipo e nível; SURPREENDA-ME; evita repetir exercícios das últimas sessões; sessão com cronômetro por exercício |
| **Planejamento** | Calendário mensal interativo; adicionar corrida, treino, futebol, recuperação, descanso ou compromisso; pular sem apagar; mover para outro dia; alertas visuais de recuperação |
| **Evolução** | Km, tempo de corrida, melhor distância, melhor ritmo, velocidade média, contagens, gráficos por semana/mês, evolução do ritmo, comparação entre semanas |
| **Histórico** | Todas as atividades com data, horário, tipo, distância, duração, velocidade, ritmo, parciais por km, exercícios e observações editáveis; registro manual |
| **Perfil** | Nome, idade, altura, peso opcional (só para estimar calorias), objetivos, preferências, horário, nível no futebol |
| **Configurações** | Exportar/importar backup JSON (mesclar ou substituir), apagar dados com confirmação digitada, mapas offline, armazenamento persistente, instalação |

## Como usar no Android

O GPS e a instalação como app exigem **HTTPS**. A forma mais simples é publicar no GitHub Pages:

1. Crie um repositório no GitHub e envie este projeto para a branch `main`.
2. Em **Settings › Pages**, escolha **Source: GitHub Actions**. O workflow `.github/workflows/deploy.yml` testa, compila e publica.
3. Abra o endereço `https://SEU-USUARIO.github.io/NOME-DO-REPO/` no **Chrome do Android**.
4. Menu ⋮ › **Instalar app** (ou pelo botão em Configurações).
5. Abra uma vez com internet — a partir daí funciona offline.
6. Em **Configurações › Mapas offline**, baixe a área onde você corre (com Wi-Fi).

Qualquer hospedagem estática com HTTPS serve (Netlify, Cloudflare Pages, Vercel): publique a pasta `dist/`.

### Limitações honestas

- **GPS em segundo plano:** navegadores Android podem suspender o GPS com a tela desligada ou com o app em segundo plano. O app mantém a tela ligada (Wake Lock) e avisa se houve interrupção; o tempo continua correto, mas o trajeto desse intervalo pode ficar incompleto.
- **Mapas offline** precisam ser baixados antes, com internet. São limitados a 1.500 partes por download (política de uso do OpenStreetMap). Sem mapa salvo, a rota é exibida sobre fundo neutro.
- **Calorias** são estimativas (≈1 kcal/kg/km correndo; METs nos treinos), nunca medidas exatas.
- Os dados ficam só neste aparelho: exporte backups regularmente.

## Desenvolvimento

```bash
npm install
npm run dev        # servidor de desenvolvimento
npm test           # testes unitários (Haversine, filtro GPS, gerador, sequência, backup)
npm run build      # build de produção em dist/ (gera o service worker)
npm run preview    # serve o build em http://localhost:4173
node tests/e2e.mjs # teste ponta a ponta no Chromium (requer Playwright)
```

Stack: React 19, TypeScript, Vite, Tailwind CSS 4, Lucide, Leaflet, IndexedDB, Service Worker próprio (sem Workbox), fonte Inter empacotada localmente.

### Estrutura

```
src/
  lib/        geo (Haversine, filtros), runTracker (GPS), db (IndexedDB/backup),
              stats, plan (rotina/recuperação), session, tiles (mapas offline), pwa
  data/       exercícios, futebol + gerador, poses das ilustrações
  components/ UI, gráficos SVG, mapa, ilustração
  screens/    telas
  sw-template.js  service worker (lista de pré-cache gerada no build)
tests/        testes unitários (vitest) e E2E (Playwright)
```

Mapa: © colaboradores do OpenStreetMap (ODbL).

## App Android (GPS com a tela desligada)

No navegador, o Android pode pausar o GPS quando a tela apaga. O app Android (pasta `android/`, feito com Capacitor) usa um serviço em primeiro plano com notificação fixa ("QUIRINO FIT — corrida em andamento") que mantém o GPS ativo com a tela desligada.

- **Baixar:** Configurações › App Android › *Baixar app Android (.apk)*, ou `https://guilhermequirinoq-ui.github.io/quirino-fit/quirino-fit.apk`.
- **Instalar:** abra o arquivo no celular e permita "instalar apps desconhecidos" para o navegador.
- **Permissões:** localização ("Durante o uso do app") e notificações.
- **Bateria:** em Samsung/Xiaomi/Motorola, deixe a bateria do app como *Sem restrições*.
- **Dados:** o app Android guarda os dados separado do site. Para levar o histórico, exporte um backup no site e importe no app.

Gerar o APK: precisa de Node 24, JDK 21, Android SDK (`ANDROID_HOME`) e `android/keystore.properties` com a chave de assinatura (fora do Git). Depois: `npm run android`.
