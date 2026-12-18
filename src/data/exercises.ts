/** Biblioteca de exercícios (peso corporal + equipamentos simples). */
export type Level = 'iniciante' | 'intermediario' | 'avancado';
export type MuscleCategory = 'pernas' | 'core' | 'peito' | 'bracos' | 'costas' | 'ombros' | 'mobilidade' | 'condicionamento';

export interface Exercise {
  id: string;
  name: string;
  category: MuscleCategory;
  pose: string;
  steps: string[];
  sets: number;
  reps?: string;
  durationSec?: number;
  restSec: number;
  level: Level;
  /** METs aproximados para estimativa de calorias */
  met: number;
  equipment?: string;
  /** exige muito das pernas (usado para alertas de recuperação) */
  legHeavy?: boolean;
}

export const CATEGORIES: { id: MuscleCategory; label: string }[] = [
  { id: 'pernas', label: 'Pernas' },
  { id: 'core', label: 'Abdômen e core' },
  { id: 'peito', label: 'Peito' },
  { id: 'bracos', label: 'Braços' },
  { id: 'costas', label: 'Costas' },
  { id: 'ombros', label: 'Ombros' },
  { id: 'mobilidade', label: 'Mobilidade' },
  { id: 'condicionamento', label: 'Condicionamento físico' },
];

export const categoryLabel = (id: string) => CATEGORIES.find((c) => c.id === id)?.label ?? id;
export const LEVEL_LABEL: Record<Level, string> = { iniciante: 'Iniciante', intermediario: 'Intermediário', avancado: 'Avançado' };

export const EXERCISES: Exercise[] = [
  // ---------------- PERNAS ----------------
  { id: 'agachamento', name: 'Agachamento livre', category: 'pernas', pose: 'squat', level: 'iniciante', sets: 3, reps: '12–15', restSec: 60, met: 5, legHeavy: true,
    steps: ['Pés na largura dos ombros, pontas levemente para fora.', 'Leve o quadril para trás e para baixo, como se fosse sentar.', 'Mantenha o peito aberto e os joelhos alinhados com os pés.', 'Desça até onde mantiver a coluna neutra e suba empurrando o chão.'] },
  { id: 'afundo', name: 'Afundo alternado', category: 'pernas', pose: 'lunge', level: 'iniciante', sets: 3, reps: '10 por perna', restSec: 60, met: 5, legHeavy: true,
    steps: ['Em pé, dê um passo largo à frente.', 'Desça até os dois joelhos formarem cerca de 90°.', 'O joelho de trás aproxima-se do chão sem bater.', 'Volte empurrando com o pé da frente e alterne.'] },
  { id: 'ponte-gluteo', name: 'Ponte de glúteos', category: 'pernas', pose: 'bridge', level: 'iniciante', sets: 3, reps: '15', restSec: 45, met: 3.5,
    steps: ['Deitado de costas, joelhos flexionados e pés apoiados.', 'Contraia o abdômen e os glúteos.', 'Eleve o quadril até alinhar joelhos, quadril e ombros.', 'Segure 1 segundo no topo e desça com controle.'] },
  { id: 'panturrilha', name: 'Elevação de panturrilha', category: 'pernas', pose: 'calfRaise', level: 'iniciante', sets: 3, reps: '20', restSec: 45, met: 3, equipment: 'Degrau (opcional)',
    steps: ['Fique com a ponta dos pés em um degrau ou no chão.', 'Suba na ponta dos pés o mais alto possível.', 'Segure 1 segundo no topo.', 'Desça devagar, alongando a panturrilha.'] },
  { id: 'cadeirinha', name: 'Agachamento isométrico na parede', category: 'pernas', pose: 'wallSit', level: 'intermediario', sets: 3, durationSec: 40, restSec: 60, met: 4, legHeavy: true, equipment: 'Parede',
    steps: ['Encoste as costas na parede.', 'Deslize até os joelhos ficarem próximos de 90°.', 'Joelhos alinhados com os tornozelos.', 'Mantenha a posição respirando normalmente.'] },
  { id: 'subida-degrau', name: 'Subida no degrau', category: 'pernas', pose: 'stepUp', level: 'intermediario', sets: 3, reps: '10 por perna', restSec: 60, met: 6, legHeavy: true, equipment: 'Degrau ou banco firme',
    steps: ['Apoie um pé inteiro no degrau.', 'Suba estendendo a perna de apoio, sem impulsionar com a de trás.', 'Desça com controle.', 'Complete as repetições e troque a perna.'] },
  { id: 'bulgaro', name: 'Agachamento búlgaro', category: 'pernas', pose: 'splitSquat', level: 'avancado', sets: 3, reps: '8–10 por perna', restSec: 75, met: 6, legHeavy: true, equipment: 'Cadeira ou banco',
    steps: ['Apoie o peito do pé de trás em um banco.', 'Pé da frente cerca de um passo à frente.', 'Desça na vertical até a coxa da frente ficar paralela ao chão.', 'Suba empurrando pelo calcanhar da frente.'] },
  { id: 'agachamento-salto', name: 'Agachamento com salto', category: 'pernas', pose: 'jump', level: 'avancado', sets: 3, reps: '10', restSec: 90, met: 8, legHeavy: true,
    steps: ['Faça um agachamento controlado.', 'Suba de forma explosiva e salte.', 'Aterrisse suave, com joelhos semiflexionados.', 'Emende a próxima repetição com controle.'] },

  // ---------------- CORE ----------------
  { id: 'prancha', name: 'Prancha frontal', category: 'core', pose: 'plank', level: 'iniciante', sets: 3, durationSec: 30, restSec: 45, met: 3.5,
    steps: ['Apoie antebraços e pontas dos pés.', 'Cotovelos abaixo dos ombros.', 'Contraia abdômen e glúteos, corpo em linha reta.', 'Não deixe o quadril cair nem subir demais.'] },
  { id: 'prancha-lateral', name: 'Prancha lateral', category: 'core', pose: 'sidePlank', level: 'intermediario', sets: 3, durationSec: 25, restSec: 45, met: 3.5,
    steps: ['Deite de lado e apoie o antebraço sob o ombro.', 'Eleve o quadril formando uma linha reta.', 'Mantenha a posição; o outro braço pode ficar para cima.', 'Repita do outro lado.'] },
  { id: 'abdominal', name: 'Abdominal curto', category: 'core', pose: 'crunch', level: 'iniciante', sets: 3, reps: '15–20', restSec: 45, met: 3,
    steps: ['Deitado, joelhos flexionados.', 'Mãos ao lado da cabeça, sem puxar o pescoço.', 'Tire as escápulas do chão contraindo o abdômen.', 'Desça devagar.'] },
  { id: 'elevacao-pernas', name: 'Elevação de pernas', category: 'core', pose: 'legRaise', level: 'intermediario', sets: 3, reps: '12', restSec: 45, met: 3.5,
    steps: ['Deitado de costas, braços ao lado do corpo.', 'Mantenha a lombar apoiada no chão.', 'Eleve as pernas estendidas até cerca de 90°.', 'Desça devagar sem encostar os pés no chão.'] },
  { id: 'perdigueiro', name: 'Perdigueiro (bird dog)', category: 'core', pose: 'birdDog', level: 'iniciante', sets: 3, reps: '10 por lado', restSec: 30, met: 2.5,
    steps: ['Em quatro apoios, mãos sob ombros e joelhos sob quadril.', 'Estenda braço e perna opostos.', 'Mantenha o tronco estável, sem girar.', 'Volte e alterne os lados.'] },
  { id: 'escalador', name: 'Escalador', category: 'core', pose: 'mountain', level: 'intermediario', sets: 3, durationSec: 30, restSec: 45, met: 8,
    steps: ['Posição de prancha alta.', 'Leve um joelho em direção ao peito.', 'Troque as pernas em ritmo constante.', 'Quadril baixo e abdômen firme.'] },

  // ---------------- PEITO ----------------
  { id: 'flexao-inclinada', name: 'Flexão inclinada', category: 'peito', pose: 'pushupIncline', level: 'iniciante', sets: 3, reps: '10–12', restSec: 60, met: 3.8, equipment: 'Mesa, banco ou bancada firme',
    steps: ['Mãos apoiadas em uma superfície elevada e firme.', 'Corpo em linha reta dos calcanhares à cabeça.', 'Desça o peito até a borda com cotovelos a ~45°.', 'Empurre de volta à posição inicial.'] },
  { id: 'flexao', name: 'Flexão de braços', category: 'peito', pose: 'pushup', level: 'intermediario', sets: 3, reps: '8–15', restSec: 60, met: 3.8,
    steps: ['Mãos um pouco além da largura dos ombros.', 'Corpo alinhado, abdômen contraído.', 'Desça até o peito ficar próximo do chão.', 'Empurre o chão e estenda os braços.'] },
  { id: 'flexao-aberta', name: 'Flexão com pegada aberta', category: 'peito', pose: 'pushup', level: 'intermediario', sets: 3, reps: '8–12', restSec: 60, met: 3.8,
    steps: ['Mãos bem mais abertas que os ombros.', 'Desça controlando, sentindo o peitoral alongar.', 'Mantenha o quadril alinhado.', 'Suba sem travar os cotovelos bruscamente.'] },
  { id: 'flexao-declinada', name: 'Flexão declinada', category: 'peito', pose: 'pushup', level: 'avancado', sets: 3, reps: '8–10', restSec: 75, met: 4.5, equipment: 'Banco ou degrau',
    steps: ['Pés apoiados em um banco, mãos no chão.', 'Corpo em linha reta.', 'Desça até o rosto ficar próximo do chão.', 'Empurre com força mantendo o core firme.'] },

  // ---------------- BRAÇOS ----------------
  { id: 'mergulho', name: 'Mergulho no banco (tríceps)', category: 'bracos', pose: 'dip', level: 'iniciante', sets: 3, reps: '10–12', restSec: 60, met: 3.5, equipment: 'Cadeira firme ou banco',
    steps: ['Mãos na borda de uma cadeira firme, dedos para frente.', 'Pernas à frente, quadril perto do banco.', 'Desça flexionando os cotovelos até ~90°.', 'Estenda os braços para subir.'] },
  { id: 'rosca', name: 'Rosca bíceps', category: 'bracos', pose: 'curl', level: 'iniciante', sets: 3, reps: '12', restSec: 45, met: 3, equipment: 'Halteres, garrafas ou mochila com peso',
    steps: ['Em pé, segure os pesos com palmas para frente.', 'Cotovelos fixos ao lado do corpo.', 'Flexione os cotovelos levando o peso até os ombros.', 'Desça devagar.'] },
  { id: 'rosca-martelo', name: 'Rosca martelo', category: 'bracos', pose: 'curl', level: 'iniciante', sets: 3, reps: '12', restSec: 45, met: 3, equipment: 'Halteres ou garrafas',
    steps: ['Palmas voltadas uma para a outra.', 'Cotovelos colados ao tronco.', 'Suba o peso sem balançar o corpo.', 'Desça com controle.'] },
  { id: 'flexao-diamante', name: 'Flexão diamante', category: 'bracos', pose: 'pushup', level: 'avancado', sets: 3, reps: '6–10', restSec: 75, met: 4,
    steps: ['Mãos juntas sob o peito formando um losango.', 'Cotovelos próximos ao corpo.', 'Desça até o peito tocar as mãos.', 'Empurre de volta.'] },

  // ---------------- COSTAS ----------------
  { id: 'remada-curvada', name: 'Remada curvada', category: 'costas', pose: 'row', level: 'iniciante', sets: 3, reps: '12', restSec: 60, met: 3.5, equipment: 'Halter ou mochila com peso',
    steps: ['Incline o tronco à frente com a coluna neutra.', 'Joelhos levemente flexionados.', 'Puxe o peso em direção ao quadril.', 'Aproxime as escápulas e desça devagar.'] },
  { id: 'super-homem', name: 'Super-homem', category: 'costas', pose: 'superman', level: 'iniciante', sets: 3, reps: '12', restSec: 45, met: 2.5,
    steps: ['Deitado de bruços, braços estendidos à frente.', 'Eleve braços, peito e pernas ao mesmo tempo.', 'Olhe para o chão para proteger o pescoço.', 'Segure 2 segundos e desça.'] },
  { id: 'remada-invertida', name: 'Remada invertida na mesa', category: 'costas', pose: 'invertedRow', level: 'intermediario', sets: 3, reps: '8–12', restSec: 60, met: 4, equipment: 'Mesa muito firme',
    steps: ['Deite sob uma mesa firme e segure a borda.', 'Corpo reto, calcanhares no chão.', 'Puxe o peito em direção à borda.', 'Desça com controle. Teste a estabilidade da mesa antes.'] },
  { id: 'ytw', name: 'Y-T-W deitado', category: 'costas', pose: 'superman', level: 'intermediario', sets: 2, reps: '8 de cada letra', restSec: 45, met: 2.5,
    steps: ['Deitado de bruços, testa apoiada.', 'Eleve os braços formando um Y, depois um T, depois um W.', 'Polegares para cima e escápulas contraídas.', 'Movimentos lentos, sem embalo.'] },

  // ---------------- OMBROS ----------------
  { id: 'desenvolvimento', name: 'Desenvolvimento acima da cabeça', category: 'ombros', pose: 'press', level: 'iniciante', sets: 3, reps: '10–12', restSec: 60, met: 3.5, equipment: 'Halteres, garrafas ou mochila',
    steps: ['Pesos na altura dos ombros.', 'Contraia o abdômen para não arquear a lombar.', 'Empurre os pesos para cima até estender os braços.', 'Desça até a altura das orelhas.'] },
  { id: 'elevacao-lateral', name: 'Elevação lateral', category: 'ombros', pose: 'lateral', level: 'iniciante', sets: 3, reps: '12–15', restSec: 45, met: 3, equipment: 'Halteres leves ou garrafas',
    steps: ['Braços ao lado do corpo, cotovelos levemente flexionados.', 'Eleve os braços lateralmente até a altura dos ombros.', 'Não encolha os ombros.', 'Desça devagar.'] },
  { id: 'flexao-pike', name: 'Flexão pike', category: 'ombros', pose: 'pike', level: 'avancado', sets: 3, reps: '6–10', restSec: 75, met: 4,
    steps: ['Forme um "V" invertido com o quadril alto.', 'Mãos na largura dos ombros.', 'Flexione os cotovelos levando a cabeça em direção ao chão.', 'Empurre de volta.'] },
  { id: 'circulos-braco', name: 'Círculos de braço', category: 'ombros', pose: 'armCircles', level: 'iniciante', sets: 2, durationSec: 30, restSec: 20, met: 2.5,
    steps: ['Braços estendidos lateralmente.', 'Faça círculos pequenos para frente.', 'Aumente gradualmente o tamanho.', 'Inverta o sentido na segunda série.'] },

  // ---------------- MOBILIDADE ----------------
  { id: 'alongamento-posterior', name: 'Alongamento de posterior de coxa', category: 'mobilidade', pose: 'forwardFold', level: 'iniciante', sets: 2, durationSec: 40, restSec: 15, met: 2.3,
    steps: ['Em pé, pés na largura do quadril.', 'Incline o tronco à frente a partir do quadril.', 'Joelhos podem ficar levemente flexionados.', 'Respire fundo e relaxe na posição, sem dor.'] },
  { id: 'flexor-quadril', name: 'Alongamento de flexores do quadril', category: 'mobilidade', pose: 'kneelingHip', level: 'iniciante', sets: 2, durationSec: 40, restSec: 15, met: 2.3,
    steps: ['Ajoelhe com uma perna à frente (posição de cavaleiro).', 'Contraia o glúteo da perna de trás.', 'Leve o quadril levemente à frente.', 'Mantenha e troque de lado.'] },
  { id: 'gato-vaca', name: 'Gato-vaca', category: 'mobilidade', pose: 'quadruped', level: 'iniciante', sets: 2, reps: '10 ciclos', restSec: 15, met: 2.3,
    steps: ['Em quatro apoios.', 'Arredonde a coluna olhando para o umbigo (gato).', 'Depois afunde a coluna olhando à frente (vaca).', 'Movimente-se com a respiração.'] },
  { id: 'rotacao-toracica', name: 'Rotação torácica', category: 'mobilidade', pose: 'rotation', level: 'iniciante', sets: 2, reps: '8 por lado', restSec: 15, met: 2.3,
    steps: ['Em quatro apoios, uma mão atrás da cabeça.', 'Gire o tronco levando o cotovelo ao teto.', 'Acompanhe com o olhar.', 'Volte e repita; depois troque de lado.'] },
  { id: 'tornozelo', name: 'Mobilidade de tornozelo na parede', category: 'mobilidade', pose: 'ankle', level: 'iniciante', sets: 2, reps: '10 por lado', restSec: 15, met: 2.3, equipment: 'Parede',
    steps: ['De frente para a parede, um pé à frente.', 'Leve o joelho em direção à parede sem tirar o calcanhar do chão.', 'Ajuste a distância conforme a mobilidade.', 'Troque de lado.'] },
  { id: 'quadril-9090', name: 'Quadril 90/90', category: 'mobilidade', pose: 'hip9090', level: 'intermediario', sets: 2, reps: '8 transições', restSec: 15, met: 2.3,
    steps: ['Sentado, uma perna à frente e outra ao lado, ambas a 90°.', 'Tronco alto.', 'Gire os joelhos para o outro lado sem usar as mãos, se possível.', 'Movimento lento e controlado.'] },

  // ---------------- CONDICIONAMENTO ----------------
  { id: 'polichinelo', name: 'Polichinelo', category: 'condicionamento', pose: 'jumpJack', level: 'iniciante', sets: 3, durationSec: 40, restSec: 30, met: 8,
    steps: ['Em pé, braços ao lado do corpo.', 'Salte abrindo pernas e levando os braços acima da cabeça.', 'Salte novamente voltando à posição inicial.', 'Ritmo constante.'] },
  { id: 'joelho-alto', name: 'Corrida estacionária com joelho alto', category: 'condicionamento', pose: 'highKnees', level: 'iniciante', sets: 3, durationSec: 30, restSec: 30, met: 8,
    steps: ['Corra no lugar.', 'Eleve os joelhos até a altura do quadril.', 'Use os braços no ritmo das pernas.', 'Pise com a ponta dos pés.'] },
  { id: 'burpee', name: 'Burpee', category: 'condicionamento', pose: 'jump', level: 'avancado', sets: 3, reps: '8–10', restSec: 60, met: 8, legHeavy: true,
    steps: ['Agache e apoie as mãos no chão.', 'Leve os pés para trás em prancha.', 'Traga os pés de volta e salte com os braços para cima.', 'Aterrisse suave e repita.'] },
  { id: 'escalador-rapido', name: 'Escalador rápido', category: 'condicionamento', pose: 'mountain', level: 'intermediario', sets: 4, durationSec: 30, restSec: 30, met: 8,
    steps: ['Prancha alta com mãos sob os ombros.', 'Alterne os joelhos rapidamente em direção ao peito.', 'Quadril estável.', 'Respire de forma ritmada.'] },
  { id: 'pular-corda', name: 'Pular corda', category: 'condicionamento', pose: 'jump', level: 'intermediario', sets: 4, durationSec: 60, restSec: 45, met: 10, equipment: 'Corda (ou movimento simulado)',
    steps: ['Cotovelos próximos ao corpo, giro pelos punhos.', 'Saltos baixos na ponta dos pés.', 'Mantenha o olhar à frente.', 'Comece devagar e aumente o ritmo.'] },
];

export const exerciseById = (id: string) => EXERCISES.find((e) => e.id === id);
export const exercisesOf = (cat: string) => EXERCISES.filter((e) => e.category === cat);

/** Exercícios padrão para uma lista de categorias (3 por categoria, priorizando iniciante/intermediário). */
export function defaultExercisesFor(categories: string[], perCategory = 3): string[] {
  const out: string[] = [];
  for (const c of categories) {
    const list = exercisesOf(c).filter((e) => e.level !== 'avancado');
    out.push(...list.slice(0, perCategory).map((e) => e.id));
  }
  return out;
}

/** Tempo estimado (s) de um exercício com séries e descanso. */
export function exerciseSeconds(e: Exercise): number {
  const work = e.durationSec ?? 40;
  return e.sets * work + (e.sets - 1) * e.restSec;
}
