/** Exercícios individuais de futebol com bola + gerador aleatório. */
import type { Level } from './exercises';

export type DrillCategory = 'dominio' | 'conducao' | 'drible' | 'passe' | 'controle' | 'coordenacao' | 'agilidade' | 'finalizacao';

export interface Drill {
  id: string;
  name: string;
  category: DrillCategory;
  level: Level;
  pose: 'juggle' | 'dribble' | 'kick';
  steps: string[];
  equipment: string;
  tip?: string;
}

export const DRILL_CATEGORIES: { id: DrillCategory; label: string }[] = [
  { id: 'dominio', label: 'Domínio' },
  { id: 'conducao', label: 'Condução' },
  { id: 'drible', label: 'Drible' },
  { id: 'passe', label: 'Passe' },
  { id: 'controle', label: 'Controle de bola' },
  { id: 'coordenacao', label: 'Coordenação' },
  { id: 'agilidade', label: 'Agilidade' },
  { id: 'finalizacao', label: 'Finalização' },
];
export const drillCategoryLabel = (id: string) => DRILL_CATEGORIES.find((c) => c.id === id)?.label ?? id;

export const DRILLS: Drill[] = [
  // Domínio
  { id: 'dom-alternado', name: 'Domínio alternando os pés', category: 'dominio', level: 'iniciante', pose: 'juggle', equipment: 'Bola',
    steps: ['Solte a bola e dê um toque com o peito do pé direito.', 'Deixe quicar uma vez se precisar e toque com o esquerdo.', 'Alterne os pés mantendo a bola na altura da cintura.', 'Conte a maior sequência sem a bola cair.'] },
  { id: 'dom-coxa-pe', name: 'Domínio coxa + pé', category: 'dominio', level: 'intermediario', pose: 'juggle', equipment: 'Bola',
    steps: ['Toque uma vez com a coxa.', 'Na descida, toque com o pé do mesmo lado.', 'Repita do outro lado.', 'Mantenha os olhos na bola e o corpo relaxado.'] },
  { id: 'dom-alto-amortecido', name: 'Domínio de bola alta amortecida', category: 'dominio', level: 'intermediario', pose: 'juggle', equipment: 'Bola',
    steps: ['Lance a bola para o alto com as mãos.', 'Amorteça com o peito do pé, recuando a perna no contato.', 'A bola deve parar a menos de um passo de você.', 'Alterne pé direito, esquerdo, coxa e peito.'] },
  { id: 'dom-embaixadinha-desafio', name: 'Desafio de embaixadinhas', category: 'dominio', level: 'avancado', pose: 'juggle', equipment: 'Bola',
    steps: ['Faça a sequência: pé D, pé E, coxa D, coxa E, cabeça.', 'Se a bola cair, recomece a sequência.', 'Registre o número de sequências completas.', 'Mantenha toques baixos e precisos.'] },
  // Condução
  { id: 'cond-zigue', name: 'Condução em zigue-zague', category: 'conducao', level: 'iniciante', pose: 'dribble', equipment: 'Bola e 5–6 cones (ou garrafas)',
    steps: ['Coloque os cones em linha, com 1,5 m entre eles.', 'Conduza a bola entre os cones com toques curtos.', 'Use a parte interna e externa do pé.', 'Volte usando apenas o pé não dominante.'] },
  { id: 'cond-velocidade', name: 'Condução em velocidade', category: 'conducao', level: 'intermediario', pose: 'dribble', equipment: 'Bola e 2 marcas a 15–20 m',
    steps: ['Conduza a bola em linha reta o mais rápido possível com controle.', 'Toques mais longos em espaço livre, sem perder a bola.', 'Freie com a sola ao chegar à marca.', 'Volte caminhando para recuperar e repita.'] },
  { id: 'cond-quadrado', name: 'Condução no quadrado', category: 'conducao', level: 'iniciante', pose: 'dribble', equipment: 'Bola e 4 cones',
    steps: ['Monte um quadrado de 5×5 m.', 'Conduza pelo perímetro, mudando de direção em cada cone.', 'Em cada cone use uma superfície diferente (interna, externa, sola).', 'Inverta o sentido a cada volta.'] },
  { id: 'cond-cabeca-alta', name: 'Condução de cabeça erguida', category: 'conducao', level: 'avancado', pose: 'dribble', equipment: 'Bola e cones',
    steps: ['Conduza livremente em um espaço delimitado.', 'Mantenha o olhar à frente, olhando a bola só de relance.', 'A cada 10 s, mude de direção bruscamente.', 'Conte objetos ao redor para forçar a visão periférica.'] },
  // Drible
  { id: 'dri-elastico', name: 'Finta de corpo + saída', category: 'drible', level: 'iniciante', pose: 'dribble', equipment: 'Bola e 1 cone (adversário)',
    steps: ['Conduza em direção ao cone.', 'A um passo dele, incline o corpo para um lado.', 'Saia com a bola para o lado oposto com a parte externa.', 'Acelere 3–4 passos após a finta.'] },
  { id: 'dri-pedalada', name: 'Pedalada', category: 'drible', level: 'intermediario', pose: 'dribble', equipment: 'Bola e 1 cone',
    steps: ['Conduza em direção ao cone.', 'Passe o pé por cima e ao redor da bola, de dentro para fora.', 'Saia com o outro pé para o lado oposto.', 'Treine com uma e depois duas pedaladas.'] },
  { id: 'dri-corte-sola', name: 'Corte com a sola (puxada)', category: 'drible', level: 'iniciante', pose: 'dribble', equipment: 'Bola',
    steps: ['Conduza para frente.', 'Pise na bola com a sola e puxe-a para trás.', 'Gire o corpo e saia na direção oposta.', 'Alterne os pés.'] },
  { id: 'dri-elastico-real', name: 'Elástico', category: 'drible', level: 'avancado', pose: 'dribble', equipment: 'Bola e 1 cone',
    steps: ['Toque a bola para fora com a parte externa do pé.', 'Sem tirar o pé, volte rapidamente com a parte interna.', 'Comece devagar, parado, e depois em movimento.', 'Acelere após o drible.'] },
  // Passe
  { id: 'pas-parede', name: 'Passe contra a parede', category: 'passe', level: 'iniciante', pose: 'kick', equipment: 'Bola e uma parede',
    steps: ['Fique a 3–5 m de uma parede.', 'Passe com a parte interna do pé, firme e rasteiro.', 'Domine o retorno e passe novamente.', 'Alterne os pés a cada 10 passes.'] },
  { id: 'pas-primeira', name: 'Passe de primeira na parede', category: 'passe', level: 'intermediario', pose: 'kick', equipment: 'Bola e uma parede',
    steps: ['A 4 m da parede, passe e devolva de primeira.', 'Tornozelo firme e corpo sobre a bola.', 'Mantenha o ritmo sem perder o controle.', 'Alterne pé direito e esquerdo.'] },
  { id: 'pas-alvo', name: 'Passe no alvo', category: 'passe', level: 'intermediario', pose: 'kick', equipment: 'Bola e 2 cones como gol pequeno',
    steps: ['Monte um gol pequeno de 1 m a 8 m de distância.', 'Passe rasteiro buscando acertar entre os cones.', 'Conte acertos em 10 tentativas por pé.', 'Aumente a distância quando acertar 8/10.'] },
  { id: 'pas-longo', name: 'Passe longo e domínio', category: 'passe', level: 'avancado', pose: 'kick', equipment: 'Bola e parede alta ou espaço aberto',
    steps: ['Faça passes longos com o peito do pé contra a parede.', 'Domine o retorno em até dois toques.', 'Trabalhe trajetória alta e média.', 'Alterne os pés.'] },
  // Controle
  { id: 'ctl-orientado', name: 'Controle orientado', category: 'controle', level: 'iniciante', pose: 'kick', equipment: 'Bola, parede e 2 cones',
    steps: ['Passe na parede.', 'No retorno, domine já direcionando a bola para um dos lados.', 'O primeiro toque deve tirar a bola da linha da parede.', 'Alterne os lados e os pés.'] },
  { id: 'ctl-toques-sola', name: 'Toques de sola alternados', category: 'controle', level: 'iniciante', pose: 'dribble', equipment: 'Bola',
    steps: ['Com a bola parada à frente, toque a sola em cima dela.', 'Alterne pés em ritmo rápido.', 'Mantenha-se na ponta dos pés.', 'Evolua para toques laterais rolando a bola.'] },
  { id: 'ctl-v-pull', name: 'Puxada em V', category: 'controle', level: 'intermediario', pose: 'dribble', equipment: 'Bola',
    steps: ['Puxe a bola para trás com a sola.', 'Empurre-a na diagonal com a parte interna do mesmo pé.', 'Repita com o outro pé formando um V.', 'Aumente a velocidade gradualmente.'] },
  { id: 'ctl-360', name: 'Giro de 360° com a bola', category: 'controle', level: 'avancado', pose: 'dribble', equipment: 'Bola',
    steps: ['Com a sola, role a bola ao redor do corpo.', 'Complete um giro completo em pequenos toques.', 'Inverta o sentido.', 'Mantenha a bola sempre próxima.'] },
  // Coordenação
  { id: 'coo-circuito', name: 'Circuito de coordenação', category: 'coordenacao', level: 'iniciante', pose: 'dribble', equipment: 'Cones ou marcas no chão',
    steps: ['Monte uma linha com 6 marcas próximas (40 cm).', 'Passe com um pé em cada espaço, rápido.', 'Depois, dois pés em cada espaço.', 'Termine com um passe ou condução curta.'] },
  { id: 'coo-skipping', name: 'Skipping + toque na bola', category: 'coordenacao', level: 'iniciante', pose: 'juggle', equipment: 'Bola',
    steps: ['Faça skipping (joelho alto) por 5 s.', 'Ao sinal, toque a sola na bola alternando 10 vezes.', 'Volte ao skipping.', 'Repita mantendo a postura.'] },
  { id: 'coo-mao-pe', name: 'Lançar e dominar', category: 'coordenacao', level: 'intermediario', pose: 'juggle', equipment: 'Bola',
    steps: ['Lance a bola para cima com as mãos.', 'Bata palma uma vez e domine com o pé.', 'Aumente para duas e três palmas.', 'Alterne o pé do domínio.'] },
  { id: 'coo-ritmo', name: 'Coordenação em ritmo', category: 'coordenacao', level: 'avancado', pose: 'dribble', equipment: 'Bola e marcas',
    steps: ['Alterne: toque interno D, toque interno E, sola D, sola E.', 'Mantenha a sequência sem olhar para a bola.', 'Acelere a cada 30 s.', 'Volte a ritmo controlado se errar.'] },
  // Agilidade
  { id: 'agi-lateral', name: 'Deslocamento lateral entre cones', category: 'agilidade', level: 'iniciante', pose: 'dribble', equipment: '2 cones a 4 m',
    steps: ['Desloque-se lateralmente de um cone ao outro.', 'Joelhos semiflexionados, sem cruzar as pernas.', 'Toque o cone com a mão.', 'Ritmo forte por 20 s e descanse.'] },
  { id: 'agi-t', name: 'Teste do T com bola', category: 'agilidade', level: 'intermediario', pose: 'dribble', equipment: 'Bola e 4 cones em T',
    steps: ['Monte um T: 5 m à frente e 3 m para cada lado.', 'Conduza até o cone central, vá à esquerda, à direita e volte.', 'Mude de direção com controle.', 'Descanse 30 s entre as repetições.'] },
  { id: 'agi-reacao', name: 'Partida com reação', category: 'agilidade', level: 'intermediario', pose: 'dribble', equipment: 'Bola e marcas',
    steps: ['Parado, faça toques rápidos na bola.', 'Escolha mentalmente um lado ao acaso e arranque por 5 m.', 'Pare a bola com a sola e volte.', 'Mantenha o centro de gravidade baixo.'] },
  { id: 'agi-sprint-giro', name: 'Sprint, giro e condução', category: 'agilidade', level: 'avancado', pose: 'dribble', equipment: 'Bola e 2 cones a 10 m',
    steps: ['Corra sem bola até o cone.', 'Gire e volte conduzindo a bola em velocidade.', 'Finalize com um passe na parede ou chute.', 'Descanse o suficiente para manter a qualidade.'] },
  // Finalização
  { id: 'fin-parede-alvo', name: 'Finalização em alvo na parede', category: 'finalizacao', level: 'iniciante', pose: 'kick', equipment: 'Bola e parede com alvo marcado',
    steps: ['Marque um alvo na parede (ou use um objeto).', 'Finalize com o peito do pé a 8–10 m.', 'Corpo sobre a bola para chutar rasteiro.', 'Conte acertos por pé.'] },
  { id: 'fin-conducao-chute', name: 'Condução e chute', category: 'finalizacao', level: 'intermediario', pose: 'kick', equipment: 'Bola, cones e gol (ou alvo)',
    steps: ['Conduza por 3 cones.', 'Ajeite a bola para o pé de chute.', 'Finalize no canto.', 'Alterne o lado de saída.'] },
  { id: 'fin-primeira', name: 'Chute de primeira', category: 'finalizacao', level: 'avancado', pose: 'kick', equipment: 'Bola e parede',
    steps: ['Passe forte na parede.', 'Finalize de primeira no retorno.', 'Ajuste os passos de aproximação.', 'Priorize a precisão antes da força.'] },
  { id: 'fin-colocado', name: 'Chute colocado', category: 'finalizacao', level: 'intermediario', pose: 'kick', equipment: 'Bola e alvo',
    steps: ['Use a parte interna do pé.', 'Aplique efeito para curvar a bola.', 'Mire no canto do alvo.', 'Treine dos dois lados.'] },
];

export const drillById = (id: string) => DRILLS.find((d) => d.id === id);

const LEVEL_ORDER: Level[] = ['iniciante', 'intermediario', 'avancado'];

export interface GeneratedDrill {
  drill: Drill;
  minutes: number;
}

export interface GenerateOptions {
  minutes: 10 | 15 | 20 | 30 | number;
  type: DrillCategory | 'misto';
  level: Level;
  /** drills das sessões recentes, da mais recente para a mais antiga */
  recent?: string[][];
  rng?: () => number;
}

/**
 * Gera um treino:
 * - filtra exercícios compatíveis com o tipo e com nível ≤ escolhido;
 * - reduz a chance de exercícios feitos nas últimas sessões;
 * - no modo misto, evita categorias repetidas em sequência;
 * - distribui o tempo disponível entre os exercícios escolhidos.
 */
export function generateFootballSession(opts: GenerateOptions): GeneratedDrill[] {
  const rng = opts.rng ?? Math.random;
  const maxLevel = LEVEL_ORDER.indexOf(opts.level);
  let pool = DRILLS.filter(
    (d) => (opts.type === 'misto' || d.category === opts.type) && LEVEL_ORDER.indexOf(d.level) <= maxLevel
  );
  if (pool.length === 0) pool = DRILLS.filter((d) => opts.type === 'misto' || d.category === opts.type);

  const recent = opts.recent ?? [];
  const weightOf = (d: Drill) => {
    let w = 1;
    if (d.level === opts.level) w *= 1.6;
    recent.slice(0, 3).forEach((session, i) => {
      if (session.includes(d.id)) w *= [0.12, 0.3, 0.55][i];
    });
    return w;
  };

  const target = Math.max(2, Math.min(pool.length, Math.round(opts.minutes / 4)));
  const chosen: Drill[] = [];
  const available = [...pool];
  while (chosen.length < target && available.length) {
    const prevCat = chosen[chosen.length - 1]?.category;
    const usedCats = new Set(chosen.map((c) => c.category));
    const weights = available.map((d) => {
      let w = weightOf(d);
      if (opts.type === 'misto') {
        if (d.category === prevCat) w *= 0.05;
        else if (usedCats.has(d.category)) w *= 0.4;
      }
      return w;
    });
    const total = weights.reduce((a, b) => a + b, 0);
    let r = rng() * total;
    let idx = 0;
    for (; idx < weights.length - 1; idx++) {
      r -= weights[idx];
      if (r <= 0) break;
    }
    chosen.push(available[idx]);
    available.splice(idx, 1);
  }

  // No modo misto: sem categorias iguais em sequência e, quando possível,
  // começa por coordenação/agilidade/domínio (funcionam como aquecimento).
  const ordered = opts.type === 'misto' ? arrangeMixed(chosen) : chosen;

  // Distribui os minutos (inteiros) somando exatamente o total.
  const base = Math.floor(opts.minutes / ordered.length);
  let rest = opts.minutes - base * ordered.length;
  return ordered.map((drill) => {
    const extra = rest > 0 ? 1 : 0;
    rest -= extra;
    return { drill, minutes: base + extra };
  });
}

const WARM_UP: DrillCategory[] = ['coordenacao', 'agilidade', 'dominio'];

/** Ordena priorizando a categoria com mais itens restantes (evita repetições seguidas). */
function arrangeMixed(list: Drill[]): Drill[] {
  const out: Drill[] = [];
  const rest = [...list];
  while (rest.length) {
    const last = out[out.length - 1]?.category;
    const counts = new Map<string, number>();
    rest.forEach((d) => counts.set(d.category, (counts.get(d.category) ?? 0) + 1));
    const hasOther = rest.some((d) => d.category !== last);
    let best = 0, bestScore = -Infinity;
    rest.forEach((d, i) => {
      if (hasOther && d.category === last) return;
      const score = counts.get(d.category)! * 10 + (out.length === 0 && WARM_UP.includes(d.category) ? 5 : 0);
      if (score > bestScore) { bestScore = score; best = i; }
    });
    out.push(...rest.splice(best, 1));
  }
  return out;
}
