export type DictionaryLanguage = 'en' | 'es';

export const KEY_ORDER_EN = 'ENITRLSAUODYCHGMPBKVWFZXQJ'.split('');
export const KEY_ORDER_ES = 'EAOSRNILDTUCMPBGVYQHFZJWXK'.split('');

export const INITIAL_UNLOCKED_COUNT = 6;
export const MIN_SAMPLES_FOR_CALIBRATION = 8;

export type KeyHealthStatus = 'locked' | 'uncalibrated' | 'slow' | 'learning' | 'mastered';

export interface LetterStat {
  char: string;
  unlocked: boolean;
  samples: number;
  correctCount: number;
  errorCount: number;
  emaTimeMs: number | null;
  lastWpm: number;
}

export interface KeyProgressSummary {
  status: KeyHealthStatus;
  wpm: number;
  accuracy: number;
  confidence: number; // 0 to 1 relative to targetWpm
}

export function getKeyOrder(language: DictionaryLanguage): string[] {
  return language === 'es' ? KEY_ORDER_ES : KEY_ORDER_EN;
}

export function createInitialLetterStats(language: DictionaryLanguage): Record<string, LetterStat> {
  const order = getKeyOrder(language);
  const stats: Record<string, LetterStat> = {};
  order.forEach((char, idx) => {
    stats[char] = {
      char,
      unlocked: idx < INITIAL_UNLOCKED_COUNT,
      samples: 0,
      correctCount: 0,
      errorCount: 0,
      emaTimeMs: null,
      lastWpm: 0,
    };
  });
  return stats;
}

export function timeMsToWpm(timeMs: number): number {
  const clamped = Math.max(80, Math.min(6000, timeMs));
  return Number((12000 / clamped).toFixed(1));
}

export function getKeySummary(stat: LetterStat, targetWpm: number): KeyProgressSummary {
  if (!stat.unlocked) {
    return { status: 'locked', wpm: 0, accuracy: 0, confidence: 0 };
  }
  const totalAttempts = stat.correctCount + stat.errorCount;
  const accuracy = totalAttempts > 0 ? Math.round((stat.correctCount / totalAttempts) * 100) : 100;

  if (stat.samples < MIN_SAMPLES_FOR_CALIBRATION || stat.emaTimeMs === null) {
    const partialWpm = stat.emaTimeMs !== null ? timeMsToWpm(stat.emaTimeMs) : 0;
    return {
      status: 'uncalibrated',
      wpm: partialWpm,
      accuracy,
      confidence: Math.min(0.95, stat.samples / MIN_SAMPLES_FOR_CALIBRATION),
    };
  }

  const wpm = timeMsToWpm(stat.emaTimeMs);
  const ratio = wpm / Math.max(5, targetWpm);
  const effectiveRatio = accuracy < 85 ? ratio * 0.85 : ratio;

  let status: KeyHealthStatus = 'slow';
  if (effectiveRatio >= 1.0 && accuracy >= 88) {
    status = 'mastered';
  } else if (effectiveRatio >= 0.65) {
    status = 'learning';
  }

  return {
    status,
    wpm,
    accuracy,
    confidence: Math.min(1, effectiveRatio),
  };
}

export function recordLetterSample(
  stats: Record<string, LetterStat>,
  char: string,
  elapsedMs: number,
  hadError: boolean
): Record<string, LetterStat> {
  const upper = char.toUpperCase();
  const existing = stats[upper];
  if (!existing) return stats;

  const clampedMs = Math.max(100, Math.min(5000, elapsedMs));
  const penalizedMs = hadError ? Math.min(5500, clampedMs * 1.45) : clampedMs;
  const alpha = existing.samples < 4 ? 0.45 : 0.25;
  const nextEma =
    existing.emaTimeMs === null
      ? penalizedMs
      : existing.emaTimeMs * (1 - alpha) + penalizedMs * alpha;

  return {
    ...stats,
    [upper]: {
      ...existing,
      unlocked: true,
      samples: existing.samples + 1,
      correctCount: existing.correctCount + (hadError ? 0 : 1),
      errorCount: existing.errorCount + (hadError ? 1 : 0),
      emaTimeMs: nextEma,
      lastWpm: timeMsToWpm(nextEma),
    },
  };
}

export function selectTargetKey(
  stats: Record<string, LetterStat>,
  order: string[],
  targetWpm: number
): string | null {
  const unlocked = order.filter((ch) => stats[ch]?.unlocked);
  if (unlocked.length === 0) return order[0] ?? null;

  // Priority 1: newly unlocked / uncalibrated keys (gray)
  const uncalibrated = unlocked.find(
    (ch) => getKeySummary(stats[ch], targetWpm).status === 'uncalibrated'
  );
  if (uncalibrated) return uncalibrated;

  // Priority 2: non-mastered key with lowest confidence/speed
  let worstChar: string | null = null;
  let worstScore = Infinity;

  for (const ch of unlocked) {
    const summary = getKeySummary(stats[ch], targetWpm);
    if (summary.status !== 'mastered') {
      const score = summary.wpm * (summary.accuracy / 100);
      if (score < worstScore) {
        worstScore = score;
        worstChar = ch;
      }
    }
  }

  if (worstChar) return worstChar;

  // If all unlocked keys are mastered, pick the slowest one overall to keep sharpening
  let slowestChar = unlocked[0];
  let slowestWpm = Infinity;
  for (const ch of unlocked) {
    const summary = getKeySummary(stats[ch], targetWpm);
    if (summary.wpm < slowestWpm) {
      slowestWpm = summary.wpm;
      slowestChar = ch;
    }
  }
  return slowestChar;
}

export function evaluateAndUnlockNext(
  stats: Record<string, LetterStat>,
  order: string[],
  targetWpm: number
): { stats: Record<string, LetterStat>; newlyUnlocked: string | null } {
  const unlocked = order.filter((ch) => stats[ch]?.unlocked);
  const locked = order.filter((ch) => !stats[ch]?.unlocked);

  if (locked.length === 0) {
    return { stats, newlyUnlocked: null };
  }

  const allGreen = unlocked.every(
    (ch) => getKeySummary(stats[ch], targetWpm).status === 'mastered'
  );

  if (!allGreen) {
    return { stats, newlyUnlocked: null };
  }

  const nextChar = locked[0];
  return {
    stats: {
      ...stats,
      [nextChar]: {
        ...stats[nextChar],
        unlocked: true,
      },
    },
    newlyUnlocked: nextChar,
  };
}

export function getUnlockedKeys(
  stats: Record<string, LetterStat>,
  order: string[]
): string[] {
  return order.filter((ch) => stats[ch]?.unlocked);
}

// Curated pronounceable base words for English and Spanish across progressive subsets
const WORDS_EN = [
  'ten', 'net', 'tin', 'lit', 'let', 'tie', 'lie', 'ire', 'nit', 'nil',
  'tree', 'tire', 'rite', 'line', 'tile', 'lite', 'rent', 'lent', 'tent',
  'tern', 'teen', 'leer', 'reel', 'rent', 'tier', 'rein', 'nine', 'tint',
  'tine', 'trite', 'title', 'inter', 'enter', 'liner', 'liter', 'inert',
  'niter', 'tiler', 'trine', 'relit', 'retie', 'lenten', 'tinsel', 'listen',
  'silent', 'enlist', 'inlet', 'linen', 'inner', 'little', 'letter', 'retell',
  'sent', 'nest', 'rest', 'test', 'list', 'silt', 'site', 'rise', 'sine',
  'less', 'sets', 'nets', 'tens', 'tins', 'lens', 'ties', 'lies', 'riots',
  'star', 'rate', 'tear', 'seat', 'east', 'neat', 'lean', 'near', 'ear',
  'art', 'rat', 'tar', 'tan', 'ran', 'ant', 'sat', 'set', 'ate', 'eat',
  'tea', 'sea', 'era', 'are', 'ale', 'sail', 'tail', 'rail', 'rain', 'nail',
  'lane', 'late', 'rate', 'real', 'seal', 'salt', 'last', 'fast', 'vast',
  'turn', 'unit', 'ruin', 'suit', 'rust', 'lust', 'true', 'tune', 'lute',
  'out', 'our', 'not', 'ton', 'son', 'one', 'nor', 'rot', 'lot', 'note',
  'tone', 'lore', 'sore', 'tore', 'role', 'sole', 'rose', 'nose', 'stone',
  'store', 'snore', 'route', 'outer', 'donor', 'order', 'round', 'sound',
  'stand', 'under', 'trend', 'tried', 'solid', 'study', 'story', 'dirty',
  'daily', 'ready', 'early', 'layer', 'royal', 'loyal', 'entry', 'style',
  'clear', 'clean', 'learn', 'reach', 'teach', 'chair', 'heart', 'earth',
  'chart', 'track', 'trade', 'train', 'stone', 'share', 'short', 'north',
  'south', 'mouth', 'month', 'night', 'light', 'right', 'sight', 'might',
  'could', 'would', 'should', 'world', 'words', 'young', 'group', 'music',
  'magic', 'place', 'plane', 'plant', 'plate', 'power', 'point', 'paint',
  'paper', 'party', 'peace', 'piece', 'prime', 'print', 'proud', 'quick',
  'quiet', 'quite', 'radio', 'range', 'rapid', 'ratio', 'river', 'robot',
  'rough', 'round', 'route', 'scale', 'scene', 'scope', 'score', 'sense',
  'serve', 'seven', 'shape', 'sharp', 'sheet', 'shelf', 'shell', 'shift',
  'shine', 'shirt', 'shock', 'shoot', 'short', 'shown', 'since', 'skill',
  'sleep', 'slice', 'slide', 'small', 'smart', 'smile', 'smoke', 'solid',
  'solve', 'sorry', 'sound', 'space', 'spare', 'speak', 'speed', 'spend',
  'spent', 'split', 'spoke', 'sport', 'staff', 'stage', 'stake', 'stamp',
  'stand', 'start', 'state', 'steam', 'steel', 'stick', 'still', 'stock',
  'stone', 'stood', 'store', 'storm', 'story', 'strip', 'stuck', 'study',
  'stuff', 'style', 'sugar', 'suite', 'super', 'sweet', 'table', 'taken',
  'taste', 'taxes', 'teach', 'teeth', 'thank', 'their', 'theme', 'there',
  'these', 'thick', 'thing', 'think', 'third', 'those', 'three', 'threw',
  'throw', 'tight', 'times', 'today', 'topic', 'total', 'touch', 'tough',
  'tower', 'track', 'trade', 'train', 'treat', 'trend', 'trial', 'tried',
  'tries', 'truck', 'truly', 'trust', 'truth', 'twice', 'under', 'union',
  'unity', 'until', 'upper', 'urban', 'usage', 'usual', 'valid', 'value',
  'video', 'virus', 'visit', 'vital', 'voice', 'waste', 'watch', 'water',
  'waves', 'wheel', 'where', 'which', 'while', 'white', 'whole', 'whose',
  'woman', 'women', 'world', 'worry', 'worse', 'worst', 'worth', 'would',
  'wound', 'write', 'wrong', 'wrote', 'yield', 'young', 'youth', 'zebra',
  'zones', 'extra', 'exact', 'oxide', 'pixel', 'boxed', 'fixed', 'mixed',
  'jelly', 'judge', 'juice', 'major', 'enjoy', 'quake', 'queen', 'quest',
  'vapor', 'vivid', 'vowel', 'wafer', 'waltz', 'kayak', 'karma', 'keels',
];

const WORDS_ES = [
  'era', 'esa', 'eso', 'sea', 'ser', 'nos', 'son', 'ron', 'osa', 'oso',
  'are', 'oro', 'ora', 'reo', 'res', 'ras', 'ear', 'noe', 'no', 'en',
  'rosa', 'sano', 'sena', 'sera', 'soren', 'rano', 'rana', 'nora', 'aren',
  'eros', 'ores', 'oras', 'ares', 'ason', 'sone', 'roen', 'raen', 'area',
  'seran', 'sonar', 'sanar', 'ornan', 'rosas', 'sanos', 'arenas', 'sereno',
  'sonora', 'orquesta', 'norte', 'sur', 'este', 'oeste', 'aire', 'tierra',
  'linea', 'lento', 'lente', 'letra', 'libro', 'libre', 'lista', 'listo',
  'lugar', 'lunes', 'madre', 'manos', 'marco', 'mares', 'marte', 'mayor',
  'medio', 'mejor', 'menor', 'menos', 'mente', 'mesas', 'metal', 'metro',
  'miedo', 'miles', 'mirar', 'mismo', 'mitad', 'modos', 'molde', 'monte',
  'moral', 'morir', 'motor', 'mover', 'mucho', 'mundo', 'mural', 'museo',
  'nacer', 'nadie', 'nieve', 'nivel', 'noche', 'norma', 'notas', 'nuevo',
  'nunca', 'obras', 'orden', 'oreja', 'otros', 'padre', 'pagar', 'palma',
  'papel', 'parar', 'parte', 'pasar', 'pasos', 'patio', 'pausa', 'peces',
  'pedir', 'pelea', 'pelos', 'penas', 'perro', 'pesar', 'piano', 'pieza',
  'pilar', 'pista', 'plano', 'plata', 'plato', 'playa', 'plaza', 'pleno',
  'pluma', 'pobre', 'poder', 'poema', 'poeta', 'polvo', 'poner', 'porta',
  'poste', 'prado', 'presa', 'prisa', 'prosa', 'puedo', 'puente', 'puerta',
  'puesto', 'pulso', 'punto', 'puros', 'quedo', 'queja', 'quema', 'quien',
  'quise', 'quito', 'radio', 'ramas', 'rango', 'rapido', 'raros', 'raton',
  'rayos', 'razon', 'regla', 'reina', 'reino', 'reloj', 'remar', 'renta',
  'resto', 'retar', 'rezar', 'ricos', 'riego', 'riesgo', 'ritmo', 'rival',
  'robar', 'roble', 'rocas', 'rodar', 'rodeo', 'rojos', 'rompe', 'ronda',
  'ropas', 'rostro', 'rotos', 'rueda', 'ruido', 'rumbo', 'rural', 'rutas',
  'saber', 'sabio', 'sabor', 'sacar', 'salas', 'saldo', 'salir', 'salto',
  'salud', 'salvo', 'santo', 'sauce', 'secar', 'secos', 'sello', 'selva',
  'senda', 'senor', 'serie', 'serio', 'siete', 'siglo', 'signo', 'silla',
  'silva', 'sitio', 'sobra', 'sobre', 'socio', 'solar', 'soler', 'solos',
  'sombra', 'sonar', 'soplar', 'sordo', 'suave', 'subir', 'suelo', 'sueno',
  'suerte', 'sufrir', 'sumar', 'super', 'surco', 'tabla', 'tacto', 'talar',
  'talla', 'taller', 'tango', 'tanto', 'tarde', 'tarea', 'tarro', 'tazas',
  'techo', 'tecla', 'tejer', 'telar', 'temas', 'temer', 'temor', 'tener',
  'tenis', 'tenor', 'tenso', 'terco', 'termo', 'terno', 'texto', 'tibio',
  'tiempo', 'tienda', 'tiene', 'tigre', 'tinta', 'tipos', 'tirar', 'tiros',
  'tocar', 'todas', 'todos', 'tomar', 'tonos', 'tonto', 'topar', 'toque',
  'torneo', 'torno', 'toros', 'torpe', 'torre', 'torta', 'total', 'traer',
  'trago', 'traje', 'trama', 'tramo', 'trapo', 'trato', 'trazo', 'trece',
  'treno', 'trepa', 'tribu', 'trigo', 'trino', 'tripa', 'triste', 'trofeo',
  'trono', 'tropa', 'trote', 'trozo', 'truco', 'tubos', 'tumba', 'tumor',
  'tunel', 'turba', 'turno', 'unica', 'unico', 'unido', 'untar', 'urnas',
  'usado', 'usuar', 'util', 'vacas', 'vacio', 'vagar', 'vagon', 'valer',
  'valle', 'valor', 'vamos', 'vapor', 'vario', 'varon', 'vasos', 'vasto',
  'veces', 'vecino', 'velas', 'veloz', 'venas', 'vender', 'venir', 'venta',
  'veras', 'verbo', 'verde', 'verja', 'verso', 'vestir', 'viaje', 'vicio',
  'vidas', 'video', 'viejo', 'viento', 'vigas', 'vigor', 'villa', 'vinos',
  'viola', 'virar', 'virus', 'visita', 'vista', 'visto', 'vital', 'viuda',
  'vivas', 'vivir', 'vivos', 'vocal', 'volar', 'volcan', 'votos', 'vuelo',
  'vuelta', 'vulgo', 'yacer', 'yegua', 'yemas', 'yendo', 'yerno', 'yesos',
  'yodos', 'yogas', 'zafar', 'zanja', 'zarpa', 'zarza', 'zonas', 'zorro',
  'zumo', 'zurdo', 'kilos', 'karma', 'kayak', 'kiwi', 'extra', 'exito',
  'fijar', 'fuego', 'fuera', 'joven', 'juego', 'jugar', 'juicio', 'junto',
  'justo', 'jazmin', 'queso', 'quiza', 'barco', 'bajar', 'campo', 'canto',
  'carta', 'causa', 'cerca', 'cielo', 'cinco', 'claro', 'clase', 'clave',
  'clima', 'color', 'comer', 'comun', 'correr', 'corto', 'costa', 'crear',
  'creer', 'cruzar', 'cuadro', 'cuarto', 'cubrir', 'cuerpo', 'culpa', 'curso',
  'danza', 'datos', 'deber', 'debil', 'decir', 'dejar', 'denso', 'deseo',
  'diario', 'dicho', 'diente', 'dieta', 'digno', 'dinero', 'disco', 'doble',
  'dolor', 'donde', 'dormir', 'drama', 'ducha', 'duelo', 'dulce', 'duque',
  'durar', 'duros', 'ebano', 'echar', 'edad', 'edito', 'efecto', 'ejemplo',
  'elegir', 'elevar', 'elote', 'enano', 'encima', 'enero', 'enojo', 'enredo',
  'ensayo', 'entrar', 'enviar', 'envio', 'epoca', 'equipo', 'error', 'escala',
  'escape', 'escena', 'esfera', 'espacio', 'espada', 'espera', 'espeso', 'espiga',
  'espina', 'esposa', 'estado', 'estafa', 'estancia', 'estar', 'estilo', 'estufa',
  'etapa', 'eterno', 'etico', 'evadir', 'evento', 'evitar', 'exacto', 'examen',
  'exceso', 'exigir', 'exilio', 'existe', 'exodo', 'experto', 'exponer', 'extra',
  'fabrica', 'facil', 'factor', 'faena', 'falda', 'falla', 'falso', 'falta',
  'fama', 'familia', 'fango', 'farol', 'farsa', 'fatal', 'fatiga', 'favor',
  'fecha', 'feliz', 'feria', 'feroz', 'fibra', 'ficha', 'fiel', 'fiera',
  'fiesta', 'figura', 'fijar', 'filas', 'filo', 'filtro', 'final', 'finca',
  'fino', 'firma', 'firme', 'fisico', 'flaco', 'flama', 'flauta', 'flecha',
  'flojo', 'flora', 'flota', 'fluir', 'flujo', 'foco', 'fondo', 'forma',
  'forro', 'fortuna', 'fosa', 'foto', 'frase', 'freno', 'fresa', 'fresco',
  'frio', 'frito', 'fronda', 'fruto', 'fuego', 'fuente', 'fuera', 'fuerte',
  'fuerza', 'fuga', 'fumar', 'funda', 'furia', 'fusil', 'futuro', 'gafas',
  'gaita', 'gajo', 'gala', 'galope', 'gama', 'ganar', 'gancho', 'ganso',
  'garra', 'garza', 'gases', 'gasto', 'gatos', 'gemir', 'genio', 'gente',
  'gesto', 'gigante', 'girar', 'globo', 'gloria', 'golfo', 'golpe', 'goma',
  'gordo', 'gorra', 'gorro', 'gotas', 'gozar', 'grabar', 'gracia', 'grado',
  'gramo', 'grande', 'grano', 'grasa', 'grato', 'grave', 'grieta', 'grifo',
  'grillo', 'gripe', 'gris', 'gritar', 'grito', 'grua', 'grueso', 'grupo',
  'gruta', 'guante', 'guapo', 'guarda', 'guerra', 'guiar', 'guion', 'guiso',
  'gusto', 'haber', 'habil', 'habla', 'hacer', 'hacha', 'hada', 'hallar',
  'hamaca', 'hambre', 'harina', 'harto', 'hasta', 'haza', 'hebra', 'hecho',
  'helado', 'helar', 'hembra', 'herida', 'herir', 'hermano', 'heroe', 'hervir',
  'hielo', 'hierba', 'hierro', 'higado', 'hijas', 'hijos', 'hilar', 'hilos',
  'himno', 'hogar', 'hojas', 'hombre', 'hombro', 'hondo', 'hongo', 'honor',
  'honra', 'horas', 'horno', 'hotel', 'hoyo', 'hueco', 'huelga', 'huella',
  'huerto', 'hueso', 'huevo', 'huida', 'huir', 'humano', 'humedo', 'humo',
  'humor', 'hundir', 'hurto', 'icono', 'ideal', 'ideas', 'idioma', 'idolo',
  'iglesia', 'igual', 'ileso', 'imagen', 'impar', 'impio', 'imponer', 'inca',
  'indio', 'indole', 'inerte', 'infiel', 'inflar', 'ingles', 'inicio', 'inmenso',
  'insecto', 'intento', 'interes', 'intimo', 'invierno', 'irak', 'iran', 'islas',
  'jabon', 'jadeo', 'jalar', 'jalea', 'jamas', 'jamon', 'jarabe', 'jardin',
  'jarra', 'jaula', 'jefes', 'jerga', 'jinete', 'jirafa', 'joven', 'joyas',
  'jubilo', 'judio', 'juego', 'jueves', 'juez', 'jugada', 'jugador', 'jugar',
  'jugos', 'juicio', 'julio', 'junio', 'junta', 'junto', 'jurado', 'jurar',
  'justo', 'juvenil', 'juzgar', 'watt', 'web', 'whisky', 'xenon', 'xilofono',
];

const VOWELS = new Set(['A', 'E', 'I', 'O', 'U', 'Y']);

function createRng(seed?: number): () => number {
  if (seed === undefined) return Math.random;
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function generatePronounceableWord(
  unlockedSet: Set<string>,
  targetKey: string | null,
  rng: () => number
): string {
  const letters = Array.from(unlockedSet);
  if (letters.length === 0) return 'e';

  const vowels = letters.filter((c) => VOWELS.has(c));
  const consonants = letters.filter((c) => !VOWELS.has(c));

  const pick = (pool: string[], fallback: string[]): string => {
    const src = pool.length > 0 ? pool : fallback;
    return src[Math.floor(rng() * src.length)];
  };

  const targetLen = 3 + Math.floor(rng() * 3); // 3 to 5 letters
  const chars: string[] = [];
  let expectVowel = targetKey && VOWELS.has(targetKey) ? rng() < 0.5 : rng() < 0.35;

  for (let i = 0; i < targetLen; i++) {
    const ch = expectVowel ? pick(vowels, letters) : pick(consonants, letters);
    chars.push(ch);
    expectVowel = !expectVowel;
  }

  if (targetKey && unlockedSet.has(targetKey) && !chars.includes(targetKey)) {
    const isTargetVowel = VOWELS.has(targetKey);
    const matchingPositions = chars
      .map((c, idx) => ({ c, idx }))
      .filter(({ c }) => VOWELS.has(c) === isTargetVowel)
      .map(({ idx }) => idx);

    const replaceIdx =
      matchingPositions.length > 0
        ? matchingPositions[Math.floor(rng() * matchingPositions.length)]
        : Math.floor(rng() * chars.length);
    chars[replaceIdx] = targetKey;
  }

  return chars.join('').toLowerCase();
}

export interface GenerateWordsOptions {
  unlockedKeys: string[];
  targetKey: string | null;
  language: DictionaryLanguage;
  count?: number;
  seed?: number;
}

export function generateLessonWords({
  unlockedKeys,
  targetKey,
  language,
  count = 15,
  seed,
}: GenerateWordsOptions): string[] {
  const rng = createRng(seed);
  const unlockedUpper = unlockedKeys.map((k) => k.toUpperCase());
  const unlockedSet = new Set(unlockedUpper);
  const targetUpper = targetKey ? targetKey.toUpperCase() : null;

  const dictionary = language === 'es' ? WORDS_ES : WORDS_EN;

  const validRealWords = dictionary.filter((raw) => {
    const upper = raw.toUpperCase();
    for (let i = 0; i < upper.length; i++) {
      if (!unlockedSet.has(upper[i])) return false;
    }
    if (targetUpper && unlockedSet.has(targetUpper) && !upper.includes(targetUpper)) {
      return false;
    }
    return true;
  });

  const result: string[] = [];
  let lastWord = '';

  for (let i = 0; i < count; i++) {
    let candidate = '';
    const useReal = validRealWords.length >= 4 && rng() < 0.78;

    if (useReal) {
      for (let tries = 0; tries < 6; tries++) {
        const pick = validRealWords[Math.floor(rng() * validRealWords.length)].toLowerCase();
        if (pick !== lastWord) {
          candidate = pick;
          break;
        }
      }
    }

    if (!candidate) {
      for (let tries = 0; tries < 6; tries++) {
        const generated = generatePronounceableWord(unlockedSet, targetUpper, rng);
        if (generated !== lastWord) {
          candidate = generated;
          break;
        }
      }
      if (!candidate) {
        candidate = generatePronounceableWord(unlockedSet, targetUpper, rng);
      }
    }

    result.push(candidate);
    lastWord = candidate;
  }

  return result;
}
