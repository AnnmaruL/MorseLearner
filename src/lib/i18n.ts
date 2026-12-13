import type { UiLanguage } from './storage';

export interface Translations {
  nav: {
    practice: string;
    statistics: string;
    guide: string;
    settings: string;
  };
  metrics: {
    speed: string;
    accuracy: string;
    score: string;
    allKeys: string;
    currentKey: string;
    allUnlocked: string;
    dailyGoal: string;
    minutes: string;
    legendLocked: string;
    legendUncalibrated: string;
    legendSlow: string;
    legendLearning: string;
    legendMastered: string;
  };
  toolbar: {
    modeKeyer: string;
    modeCopy: string;
    hintAlways: string;
    hintMistake: string;
    hintHidden: string;
    hintLabel: string;
    replayWord: string;
    newLesson: string;
    mute: string;
    unmute: string;
  };
  stage: {
    lessonBanner: string;
    unlockedBanner: string;
    keyerPrompt: string;
    copyPrompt: string;
    straightKeyLabel: string;
    straightKeyHint: string;
    ditButton: string;
    dahButton: string;
    commitButton: string;
    clearButton: string;
    decodedPreview: string;
    waitingInput: string;
    morseMapTitle: string;
    morseMapSubtitle: string;
    statusPrefix: string;
  };
  stats: {
    title: string;
    subtitle: string;
    totalLessons: string;
    avgSpeed: string;
    avgAccuracy: string;
    unlockedKeys: string;
    perLetterTitle: string;
    perLetterSubtitle: string;
    recentTitle: string;
    emptyTitle: string;
    emptyBody: string;
    goPractice: string;
    colDate: string;
    colMode: string;
    colSpeed: string;
    colAccuracy: string;
    colTarget: string;
    colScore: string;
    samples: string;
  };
  guide: {
    title: string;
    subtitle: string;
    methodTitle: string;
    steps: Array<{ title: string; body: string }>;
    timingTitle: string;
    timingSubtitle: string;
    timingItems: Array<{ label: string; units: string; detail: string }>;
    controlsTitle: string;
    controlsList: Array<{ key: string; action: string }>;
  };
  settings: {
    title: string;
    subtitle: string;
    uiLanguage: string;
    dictionaryLanguage: string;
    inputMode: string;
    charSpeed: string;
    farnsworthSpeed: string;
    targetThreshold: string;
    toneFreq: string;
    volume: string;
    dailyGoal: string;
    resetSection: string;
    resetAction: string;
    resetConfirm: string;
    resetCancel: string;
    close: string;
  };
}

const ES: Translations = {
  nav: {
    practice: 'Práctica',
    statistics: 'Estadísticas',
    guide: 'Guía',
    settings: 'Ajustes',
  },
  metrics: {
    speed: 'Velocidad',
    accuracy: 'Precisión',
    score: 'Puntuación',
    allKeys: 'Todas las letras',
    currentKey: 'Letra objetivo',
    allUnlocked: 'Todas las letras desbloqueadas.',
    dailyGoal: 'Meta diaria',
    minutes: 'minutos',
    legendLocked: 'Bloqueada',
    legendUncalibrated: 'Sin calibrar',
    legendSlow: 'Lenta',
    legendLearning: 'En progreso',
    legendMastered: 'Dominada',
  },
  toolbar: {
    modeKeyer: 'Morse → Letra',
    modeCopy: 'Audio → Teclado',
    hintAlways: 'Ver código',
    hintMistake: 'Al fallar',
    hintHidden: 'Oculto',
    hintLabel: 'Pista',
    replayWord: 'Audio',
    newLesson: 'Nueva',
    mute: 'Silenciar',
    unmute: 'Activar sonido',
  },
  stage: {
    lessonBanner: 'Lección completada',
    unlockedBanner: 'Nueva letra desbloqueada:',
    keyerPrompt: 'Transmite cada letra en Morse con Espacio (corto = ·, largo = —) o con J / K',
    copyPrompt: 'Escucha el código Morse y escribe cada letra en tu teclado (A–Z)',
    straightKeyLabel: 'Manipulador',
    straightKeyHint: 'Mantén Espacio o haz clic',
    ditButton: 'Dit ( · )',
    dahButton: 'Dah ( — )',
    commitButton: 'Confirmar',
    clearButton: 'Borrar',
    decodedPreview: 'Señal actual',
    waitingInput: 'Esperando señal...',
    morseMapTitle: 'Mapa interactivo de código Morse',
    morseMapSubtitle: 'Haz clic en cualquier letra para escuchar su sonido CW. El anillo azul señala la siguiente letra.',
    statusPrefix: 'Estado',
  },
  stats: {
    title: 'Progreso y telemetría por letra',
    subtitle: 'Sigue tu evolución de velocidad (WPM), precisión y dominio de cada carácter Morse.',
    totalLessons: 'Lecciones completadas',
    avgSpeed: 'Velocidad media',
    avgAccuracy: 'Precisión media',
    unlockedKeys: 'Letras desbloqueadas',
    perLetterTitle: 'Velocidad por letra',
    perLetterSubtitle: 'Cada barra refleja tu velocidad promedio ponderada frente a tu meta actual.',
    recentTitle: 'Historial reciente de lecciones',
    emptyTitle: 'Aún no hay lecciones completadas',
    emptyBody: 'Completa una serie de palabras en la pantalla de práctica para registrar tus primeras métricas.',
    goPractice: 'Ir a practicar',
    colDate: 'Fecha',
    colMode: 'Modo',
    colSpeed: 'Velocidad',
    colAccuracy: 'Precisión',
    colTarget: 'Objetivo',
    colScore: 'Puntos',
    samples: 'muestras',
  },
  guide: {
    title: 'Método adaptativo y fundamentos de Morse',
    subtitle: 'Combina el algoritmo de aprendizaje estadístico de Keybr con el ritmo estándar PARIS del código Morse.',
    methodTitle: 'Cómo funciona el algoritmo adaptativo',
    steps: [
      {
        title: '01. Conjunto inicial reducido',
        body: 'Empiezas con las 6 letras más frecuentes (E, A, O, S, R, N en español o E, N, I, T, R, L en inglés). Todas las demás permanecen bloqueadas.',
      },
      {
        title: '02. Detección automática de tu letra débil',
        body: 'Medimos tu tiempo de respuesta y errores en cada letra. La letra con peor rendimiento pasa a ser tu Letra Objetivo y aparece en todas las palabras.',
      },
      {
        title: '03. Palabras reales y pronunciables',
        body: 'En lugar de repetir letras aisladas, practicas palabras reales y fonéticas formadas solo con tus letras activas para fijar combinaciones comunes.',
      },
      {
        title: '04. Desbloqueo progresivo al dominar el ritmo',
        body: 'Cuando todas tus letras activas alcanzan la meta de velocidad y precisión (verde), se desbloquea la siguiente letra del alfabeto Morse.',
      },
    ],
    timingTitle: 'Proporciones de tiempo estándar (PARIS)',
    timingSubtitle: 'En código Morse internacional la unidad base es el Dit (·), calculado como 1200 / WPM milisegundos.',
    timingItems: [
      { label: 'Dit ( · )', units: '1 unidad', detail: 'Pulso corto base' },
      { label: 'Dah ( — )', units: '3 unidades', detail: 'Pulso largo equivalente a tres dits' },
      { label: 'Pausa interna', units: '1 unidad', detail: 'Silencio entre dits y dahs de una misma letra' },
      { label: 'Pausa entre letras', units: '3 unidades', detail: 'Se amplía automáticamente si usas espaciado Farnsworth' },
      { label: 'Pausa entre palabras', units: '7 unidades', detail: 'Separación clara entre cada palabra' },
    ],
    controlsTitle: 'Atajos de teclado en práctica',
    controlsList: [
      { key: 'Espacio (mantener)', action: 'Manipulador vertical: pulso corto = Dit (·), pulso largo = Dah (—)' },
      { key: 'J / . / Flecha Izq', action: 'Insertar Dit (·) instantáneo' },
      { key: 'K / - / Flecha Der', action: 'Insertar Dah (—) instantáneo' },
      { key: 'Enter', action: 'Confirmar secuencia Morse actual sin esperar pausa' },
      { key: 'Backspace', action: 'Borrar el último pulso del búfer actual' },
      { key: 'R (en modo Escucha)', action: 'Repetir el audio Morse de la palabra o letra actual' },
    ],
  },
  settings: {
    title: 'Configuración de entrenamiento',
    subtitle: 'Ajusta la velocidad de audio CW, el umbral de dominio Keybr y el idioma de las palabras.',
    uiLanguage: 'Idioma de la interfaz',
    dictionaryLanguage: 'Idioma de las palabras y orden de letras',
    inputMode: 'Modo de práctica',
    charSpeed: 'Velocidad de carácter (WPM)',
    farnsworthSpeed: 'Espaciado Farnsworth (WPM)',
    targetThreshold: 'Meta Keybr para desbloquear letra (WPM)',
    toneFreq: 'Frecuencia del tono CW (Hz)',
    volume: 'Volumen de audio',
    dailyGoal: 'Meta diaria (minutos)',
    resetSection: 'Reiniciar progreso',
    resetAction: 'Restablecer todas las estadísticas',
    resetConfirm: 'Confirmar reinicio total',
    resetCancel: 'Cancelar',
    close: 'Listo',
  },
};

const EN: Translations = {
  nav: {
    practice: 'Practice',
    statistics: 'Statistics',
    guide: 'Guide',
    settings: 'Settings',
  },
  metrics: {
    speed: 'Speed',
    accuracy: 'Accuracy',
    score: 'Score',
    allKeys: 'All keys',
    currentKey: 'Current key',
    allUnlocked: 'All keys are unlocked.',
    dailyGoal: 'Daily goal',
    minutes: 'minutes',
    legendLocked: 'Locked',
    legendUncalibrated: 'Uncalibrated',
    legendSlow: 'Slow',
    legendLearning: 'Learning',
    legendMastered: 'Mastered',
  },
  toolbar: {
    modeKeyer: 'Morse → Letter',
    modeCopy: 'Audio → Keyboard',
    hintAlways: 'Show Morse',
    hintMistake: 'On error',
    hintHidden: 'Hidden',
    hintLabel: 'Hint',
    replayWord: 'Audio',
    newLesson: 'New',
    mute: 'Mute',
    unmute: 'Unmute',
  },
  stage: {
    lessonBanner: 'Lesson complete',
    unlockedBanner: 'New letter unlocked:',
    keyerPrompt: 'Key each letter in Morse using Space (short = ·, long = —) or J / K paddles',
    copyPrompt: 'Listen to the Morse audio and type each letter on your keyboard (A–Z)',
    straightKeyLabel: 'Straight Key',
    straightKeyHint: 'Hold Space or click',
    ditButton: 'Dit ( · )',
    dahButton: 'Dah ( — )',
    commitButton: 'Confirm',
    clearButton: 'Clear',
    decodedPreview: 'Live signal',
    waitingInput: 'Waiting for key...',
    morseMapTitle: 'Interactive Morse Code Map',
    morseMapSubtitle: 'Click any letter tile to hear its CW tone. The blue ring highlights the next expected letter.',
    statusPrefix: 'Status',
  },
  stats: {
    title: 'Per-Letter Progress & Telemetry',
    subtitle: 'Track your typing speed (WPM), accuracy, and mastery progress across all 26 Morse characters.',
    totalLessons: 'Lessons completed',
    avgSpeed: 'Average speed',
    avgAccuracy: 'Average accuracy',
    unlockedKeys: 'Unlocked keys',
    perLetterTitle: 'Speed by letter',
    perLetterSubtitle: 'Each bar shows your exponentially weighted speed against your target WPM.',
    recentTitle: 'Recent lesson log',
    emptyTitle: 'No completed lessons yet',
    emptyBody: 'Finish one word set on the Practice stage to record your first speed and accuracy metrics.',
    goPractice: 'Go to practice',
    colDate: 'Date',
    colMode: 'Mode',
    colSpeed: 'Speed',
    colAccuracy: 'Accuracy',
    colTarget: 'Target',
    colScore: 'Score',
    samples: 'samples',
  },
  guide: {
    title: 'Adaptive Method & Morse Fundamentals',
    subtitle: 'Combines Keybr statistical lesson generation with standard PARIS Morse timing.',
    methodTitle: 'How the adaptive algorithm works',
    steps: [
      {
        title: '01. Small initial letter set',
        body: 'Training begins with 6 high-frequency letters (E, N, I, T, R, L in English or E, A, O, S, R, N in Spanish). Remaining letters stay locked.',
      },
      {
        title: '02. Automatic weak-key targeting',
        body: 'Every keystroke measures time-to-key and error rate. The slowest unlocked letter becomes your Current Key and appears in every generated word.',
      },
      {
        title: '03. Pronounceable phonetic words',
        body: 'Instead of drilling random noise, you practice real and pronounceable words built strictly from your unlocked keys to cement real combinations.',
      },
      {
        title: '04. Progressive key unlocking',
        body: 'Once every unlocked key turns green by meeting your target speed and accuracy threshold, the next letter in sequence unlocks automatically.',
      },
    ],
    timingTitle: 'Standard PARIS timing ratios',
    timingSubtitle: 'International Morse uses the Dit (·) as its fundamental unit, equal to 1200 / WPM milliseconds.',
    timingItems: [
      { label: 'Dit ( · )', units: '1 unit', detail: 'Base short pulse' },
      { label: 'Dah ( — )', units: '3 units', detail: 'Long pulse equal to three dits' },
      { label: 'Intra-character gap', units: '1 unit', detail: 'Silence between dits and dahs inside one letter' },
      { label: 'Character gap', units: '3 units', detail: 'Expanded automatically when Farnsworth spacing is lower than character WPM' },
      { label: 'Word gap', units: '7 units', detail: 'Clear pause separating words' },
    ],
    controlsTitle: 'Practice keyboard shortcuts',
    controlsList: [
      { key: 'Space (hold)', action: 'Straight key: short press = Dit (·), long press = Dah (—)' },
      { key: 'J / . / Left Arrow', action: 'Instant Dit (·) paddle' },
      { key: 'K / - / Right Arrow', action: 'Instant Dah (—) paddle' },
      { key: 'Enter', action: 'Commit current Morse buffer immediately' },
      { key: 'Backspace', action: 'Remove last pulse from current buffer' },
      { key: 'R (in Copy mode)', action: 'Replay CW audio for current word' },
    ],
  },
  settings: {
    title: 'Training Settings',
    subtitle: 'Tune CW tone speed, Keybr mastery threshold, and dictionary language.',
    uiLanguage: 'Interface language',
    dictionaryLanguage: 'Word dictionary & key order',
    inputMode: 'Practice mode',
    charSpeed: 'Character speed (WPM)',
    farnsworthSpeed: 'Farnsworth spacing (WPM)',
    targetThreshold: 'Keybr unlock threshold (WPM)',
    toneFreq: 'CW sidetone frequency (Hz)',
    volume: 'Audio volume',
    dailyGoal: 'Daily goal (minutes)',
    resetSection: 'Reset progress',
    resetAction: 'Reset all statistics',
    resetConfirm: 'Confirm full reset',
    resetCancel: 'Cancel',
    close: 'Done',
  },
};

export function getTranslations(lang: UiLanguage): Translations {
  return lang === 'en' ? EN : ES;
}
