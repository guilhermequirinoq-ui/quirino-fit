/**
 * Poses para ilustrações em SVG (figura em traço), viewBox 0 0 120 100, solo em y=92.
 * Ordem: head, neck, hip, aE, aH (braço frontal), bE, bH (braço de trás), aK, aF (perna frontal), bK, bF (perna de trás)
 */
export type P = [number, number];
export interface Pose {
  head: P; neck: P; hip: P;
  aE: P; aH: P; bE: P; bH: P;
  aK: P; aF: P; bK: P; bF: P;
  props?: ('chair' | 'wall' | 'step' | 'dumbbell' | 'ball' | 'ballHigh' | 'cones' | 'circle' | 'table' | 'mat')[];
  /** linhas de movimento [x1,y1,x2,y2] */
  motion?: [number, number, number, number][];
}

const stand: Pose = {
  head: [60, 14], neck: [60, 24], hip: [60, 52],
  aE: [66, 38], aH: [68, 52], bE: [54, 38], bH: [52, 52],
  aK: [64, 72], aF: [65, 92], bK: [56, 72], bF: [55, 92],
};

export const POSES: Record<string, Pose> = {
  stand,
  squat: {
    head: [70, 28], neck: [64, 36], hip: [44, 62],
    aE: [76, 40], aH: [90, 40], bE: [74, 42], bH: [88, 43],
    aK: [64, 66], aF: [60, 92], bK: [62, 68], bF: [56, 92], props: ['mat'],
    motion: [[24, 40, 24, 64]],
  },
  lunge: {
    head: [60, 22], neck: [60, 32], hip: [60, 60],
    aE: [68, 44], aH: [62, 57], bE: [52, 44], bH: [58, 57],
    aK: [78, 72], aF: [78, 92], bK: [50, 80], bF: [34, 91],
  },
  plank: {
    head: [94, 70], neck: [84, 74], hip: [56, 80],
    aE: [84, 90], aH: [98, 90], bE: [82, 90], bH: [95, 90],
    aK: [38, 85], aF: [20, 90], bK: [38, 86], bF: [20, 91], props: ['mat'],
  },
  pushup: {
    head: [93, 63], neck: [83, 68], hip: [54, 78],
    aE: [84, 80], aH: [84, 91], bE: [82, 80], bH: [82, 91],
    aK: [36, 84], aF: [18, 90], bK: [36, 85], bF: [18, 91], props: ['mat'],
    motion: [[104, 62, 104, 80]],
  },
  pushupIncline: {
    head: [90, 44], neck: [80, 50], hip: [52, 70],
    aE: [86, 60], aH: [90, 66], bE: [84, 60], bH: [88, 66],
    aK: [36, 81], aF: [22, 92], bK: [36, 82], bF: [22, 92], props: ['table'],
  },
  pike: {
    head: [82, 82], neck: [76, 76], hip: [56, 46],
    aE: [82, 84], aH: [86, 91], bE: [80, 84], bH: [84, 91],
    aK: [44, 68], aF: [32, 91], bK: [43, 69], bF: [30, 91], props: ['mat'],
  },
  bridge: {
    head: [16, 85], neck: [26, 88], hip: [52, 72],
    aE: [38, 90], aH: [50, 90], bE: [37, 91], bH: [49, 91],
    aK: [70, 66], aF: [76, 90], bK: [69, 67], bF: [74, 91], props: ['mat'],
    motion: [[52, 60, 52, 50]],
  },
  crunch: {
    head: [33, 67], neck: [40, 76], hip: [58, 88],
    aE: [28, 74], aH: [30, 64], bE: [30, 76], bH: [32, 66],
    aK: [74, 70], aF: [86, 90], bK: [73, 71], bF: [84, 91], props: ['mat'],
  },
  sidePlank: {
    head: [90, 59], neck: [80, 66], hip: [56, 77],
    aE: [80, 52], aH: [80, 38], bE: [80, 90], bH: [93, 90],
    aK: [38, 84], aF: [20, 90], bK: [38, 85], bF: [20, 91], props: ['mat'],
  },
  legRaise: {
    head: [94, 85], neck: [82, 88], hip: [56, 88],
    aE: [70, 90], aH: [60, 90], bE: [71, 91], bH: [61, 91],
    aK: [44, 72], aF: [34, 54], bK: [45, 73], bF: [35, 55], props: ['mat'],
    motion: [[24, 80, 24, 56]],
  },
  birdDog: {
    head: [80, 58], neck: [70, 64], hip: [44, 66],
    aE: [84, 58], aH: [98, 54], bE: [71, 77], bH: [72, 90],
    aK: [26, 64], aF: [8, 62], bK: [44, 88], bF: [24, 90], props: ['mat'],
  },
  quadruped: {
    head: [80, 62], neck: [70, 66], hip: [42, 68],
    aE: [71, 78], aH: [72, 90], bE: [69, 78], bH: [70, 90],
    aK: [42, 89], aF: [22, 90], bK: [41, 90], bF: [21, 91], props: ['mat'],
    motion: [[50, 54, 62, 54]],
  },
  superman: {
    head: [90, 75], neck: [80, 82], hip: [56, 87],
    aE: [94, 74], aH: [106, 69], bE: [93, 75], bH: [105, 70],
    aK: [38, 85], aF: [20, 79], bK: [38, 86], bF: [20, 80], props: ['mat'],
  },
  row: {
    head: [84, 40], neck: [74, 45], hip: [48, 54],
    aE: [66, 56], aH: [72, 64], bE: [76, 60], bH: [78, 74],
    aK: [54, 72], aF: [50, 92], bK: [52, 73], bF: [46, 92], props: ['dumbbell'],
    motion: [[60, 70, 60, 56]],
  },
  invertedRow: {
    head: [88, 60], neck: [80, 64], hip: [54, 74],
    aE: [80, 52], aH: [86, 44], bE: [78, 53], bH: [84, 45],
    aK: [36, 82], aF: [18, 90], bK: [36, 83], bF: [18, 91], props: ['table'],
  },
  press: {
    ...stand,
    aE: [70, 20], aH: [68, 4], bE: [50, 20], bH: [52, 4], props: ['dumbbell'],
  },
  lateral: {
    ...stand,
    aE: [74, 27], aH: [88, 27], bE: [46, 27], bH: [32, 27], props: ['dumbbell'],
  },
  armCircles: {
    ...stand,
    aE: [74, 26], aH: [88, 26], bE: [46, 26], bH: [32, 26], props: ['circle'],
  },
  curl: {
    ...stand,
    aE: [64, 40], aH: [72, 30], bE: [56, 40], bH: [48, 30], props: ['dumbbell'],
  },
  dip: {
    head: [50, 36], neck: [48, 46], hip: [50, 72],
    aE: [38, 56], aH: [36, 66], bE: [40, 57], bH: [38, 66],
    aK: [70, 76], aF: [90, 90], bK: [69, 77], bF: [88, 91], props: ['chair'],
    motion: [[58, 40, 58, 58]],
  },
  calfRaise: {
    head: [60, 9], neck: [60, 19], hip: [60, 47],
    aE: [66, 33], aH: [68, 47], bE: [54, 33], bH: [52, 47],
    aK: [64, 67], aF: [65, 86], bK: [56, 67], bF: [55, 86], props: ['step'],
    motion: [[82, 70, 82, 56]],
  },
  jumpJack: {
    head: [60, 14], neck: [60, 24], hip: [60, 52],
    aE: [72, 20], aH: [80, 6], bE: [48, 20], bH: [40, 6],
    aK: [68, 72], aF: [76, 92], bK: [52, 72], bF: [44, 92],
  },
  jump: {
    head: [60, 6], neck: [60, 16], hip: [60, 44],
    aE: [68, 6], aH: [70, -6], bE: [52, 6], bH: [50, -6],
    aK: [65, 62], aF: [62, 80], bK: [55, 62], bF: [57, 80],
    motion: [[60, 86, 60, 96]],
  },
  mountain: {
    head: [94, 62], neck: [84, 67], hip: [56, 76],
    aE: [85, 79], aH: [86, 91], bE: [83, 79], bH: [84, 91],
    aK: [74, 80], aF: [60, 90], bK: [38, 83], bF: [20, 90], props: ['mat'],
  },
  highKnees: {
    head: [60, 14], neck: [60, 24], hip: [60, 52],
    aE: [70, 38], aH: [74, 28], bE: [52, 40], bH: [50, 50],
    aK: [76, 54], aF: [72, 72], bK: [58, 72], bF: [58, 92],
  },
  forwardFold: {
    head: [70, 84], neck: [68, 74], hip: [56, 50],
    aE: [72, 82], aH: [74, 90], bE: [70, 82], bH: [72, 90],
    aK: [57, 71], aF: [58, 92], bK: [55, 71], bF: [55, 92], props: ['mat'],
  },
  kneelingHip: {
    head: [58, 32], neck: [58, 42], hip: [58, 70],
    aE: [66, 56], aH: [78, 70], bE: [64, 57], bH: [76, 71],
    aK: [80, 72], aF: [80, 92], bK: [48, 90], bF: [28, 90], props: ['mat'],
  },
  rotation: {
    head: [80, 50], neck: [70, 62], hip: [42, 68],
    aE: [74, 48], aH: [76, 34], bE: [69, 78], bH: [70, 90],
    aK: [42, 89], aF: [22, 90], bK: [41, 90], bF: [21, 91], props: ['mat'],
  },
  hip9090: {
    head: [56, 40], neck: [56, 50], hip: [56, 78],
    aE: [62, 62], aH: [66, 76], bE: [50, 62], bH: [46, 76],
    aK: [78, 84], aF: [80, 90], bK: [38, 86], bF: [30, 72], props: ['mat'],
  },
  ankle: {
    head: [52, 28], neck: [52, 38], hip: [50, 66],
    aE: [60, 50], aH: [62, 62], bE: [56, 52], bH: [64, 64],
    aK: [70, 70], aF: [64, 92], bK: [44, 90], bF: [26, 91], props: ['wall'],
  },
  wallSit: {
    head: [34, 28], neck: [34, 38], hip: [36, 66],
    aE: [46, 50], aH: [42, 56], bE: [44, 50], bH: [40, 56],
    aK: [58, 66], aF: [58, 92], bK: [57, 67], bF: [57, 92], props: ['wall'],
  },
  stepUp: {
    head: [58, 10], neck: [58, 20], hip: [58, 48],
    aE: [66, 32], aH: [72, 24], bE: [52, 34], bH: [48, 44],
    aK: [74, 60], aF: [76, 78], bK: [54, 68], bF: [50, 88], props: ['step'],
  },
  splitSquat: {
    head: [52, 30], neck: [52, 40], hip: [52, 66],
    aE: [60, 52], aH: [60, 64], bE: [44, 52], bH: [44, 64],
    aK: [72, 74], aF: [72, 92], bK: [40, 84], bF: [22, 70], props: ['chair'],
  },
  // futebol
  juggle: {
    head: [60, 14], neck: [60, 24], hip: [60, 52],
    aE: [70, 36], aH: [76, 46], bE: [50, 36], bH: [44, 46],
    aK: [74, 62], aF: [78, 74], bK: [57, 72], bF: [56, 92], props: ['ballHigh'],
  },
  dribble: {
    head: [66, 14], neck: [64, 24], hip: [58, 50],
    aE: [72, 36], aH: [76, 46], bE: [52, 38], bH: [46, 46],
    aK: [70, 70], aF: [76, 90], bK: [52, 70], bF: [44, 86], props: ['ball', 'cones'],
  },
  kick: {
    head: [54, 14], neck: [56, 24], hip: [58, 52],
    aE: [44, 34], aH: [36, 42], bE: [68, 36], bH: [76, 30],
    aK: [74, 66], aF: [88, 78], bK: [56, 72], bF: [54, 92], props: ['ball'],
  },
};

export const poseFor = (key: string): Pose => POSES[key] ?? stand;
