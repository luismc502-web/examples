import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Calendar,
  BookOpen,
  Sparkles,
  Shield,
  Lock,
  Plus,
  Trash2,
  Edit3,
  CheckCircle2,
  Circle,
  Play,
  Pause,
  RotateCcw,
  Clock,
  Target,
  Send,
  Download,
  Upload,
  KeyRound,
  AlertCircle,
  Check,
  X,
  Bell,
  Layers,
  Award,
  Brain,
  Eye,
  EyeOff,
  Stethoscope,
  Pill,
  Search,
  Mic,
  MicOff,
  Sun,
  Moon,
  Radio,
  Smartphone,
  Users,
  UserPlus,
  LogOut,
  Share2,
  Copy
} from 'lucide-react';

// ============================================================================
// MOTOR DE AISLAMIENTO LOCAL POR USUARIO (100% PRIVADO EN EL DISPOSITIVO)
// ============================================================================
const REGISTRY_KEY = 'PSICOPS_PRIVATE_USERS_REGISTRY_V1';
const ACTIVE_USER_KEY = 'PSICOPS_ACTIVE_USER_ID_V1';

function readUsersRegistry() {
  try {
    const raw = window.localStorage.getItem(REGISTRY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function writeUsersRegistry(list) {
  try {
    window.localStorage.setItem(REGISTRY_KEY, JSON.stringify(list));
  } catch (e) {}
}

function getUserVaultKey(uid) {
  return `PSICOPS_VAULT_DATA_${uid}`;
}

function readUserVault(uid) {
  try {
    const raw = window.localStorage.getItem(getUserVaultKey(uid));
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function writeUserVault(uid, vaultData) {
  try {
    window.localStorage.setItem(getUserVaultKey(uid), JSON.stringify(vaultData));
  } catch (e) {}
}

// ============================================================================
// UTILIDADES CRIPTOGRÁFICAS Y SONIDO TÁCTICO
// ============================================================================
async function hashPin(pinString) {
  const encoder = new TextEncoder();
  const data = encoder.encode(`PSICOPS_SALT_${pinString}`);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

function playTacticalBeep(type = 'timer') {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(type === 'reminder' ? 880 : 660, ctx.currentTime);
    osc.frequency.setValueAtTime(type === 'reminder' ? 1100 : 880, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.46);
  } catch (e) {}
}

// ============================================================================
// CONSTANTES DE DISEÑO, PROTOCOLOS PSICOLÓGICOS Y CONFIGURACIÓN
// ============================================================================
const CATEGORIES = {
  Estudio: {
    label: 'Estudio',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    dot: 'bg-emerald-400'
  },
  Trabajo: {
    label: 'Trabajo',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    dot: 'bg-amber-400'
  },
  Entrenamiento: {
    label: 'Entrenamiento',
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    dot: 'bg-sky-400'
  },
  Personal: {
    label: 'Personal',
    badge: 'bg-slate-500/20 text-slate-300 border-slate-500/30',
    dot: 'bg-slate-400'
  }
};

const PRIORITIES = {
  Alpha: {
    label: 'Alta (Alpha)',
    short: 'ALPHA',
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30'
  },
  Bravo: {
    label: 'Media (Bravo)',
    short: 'BRAVO',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30'
  },
  Charlie: {
    label: 'Normal (Charlie)',
    short: 'CHARLIE',
    badge: 'bg-slate-500/15 text-slate-300 border-slate-500/30'
  }
};

const STUDY_PROTOCOLS = {
  pomodoro: {
    id: 'pomodoro',
    name: 'Pomodoro Clásico',
    studyMins: 25,
    breakMins: 5,
    principle: 'Técnica Cirillo: bloques de 25 min para evitar fatiga atencional y consolidar memoria de trabajo.'
  },
  ultradiano: {
    id: 'ultradiano',
    name: 'Bloque Ultradiano',
    studyMins: 50,
    breakMins: 10,
    principle: 'Ciclos BRAC (Kleitman): 50 min de inmersión profunda en teoría compleja seguidos de descarga neuronal.'
  },
  zeigarnik: {
    id: 'zeigarnik',
    name: 'Sprint Activación',
    studyMins: 15,
    breakMins: 3,
    principle: 'Efecto Zeigarnik: vence la resistencia inicial; una vez iniciada la tarea, la mente busca completarla.'
  },
  recall: {
    id: 'recall',
    name: 'Active Recall 20+10',
    studyMins: 30,
    breakMins: 5,
    principle: 'Efecto de Prueba (Roediger): 20 min de lectura + 10 min finales cerrando apuntes y evocando conceptos.'
  }
};

// ============================================================================
// BASE DE DATOS CLÍNICA: DSM-5-TR / CIE-11 Y DICCIONARIO DE PSICOFÁRMACOS
// ============================================================================
const CLINICAL_DISORDERS = [
  {
    id: 'mdd',
    name: 'Trastorno Depresivo Mayor (Episodio Único / Recurrente)',
    category: 'Trastornos del Estado de Ánimo',
    dsm5Code: '296.2x / F32.x - F33.x (DSM-5-TR)',
    cie11Code: '6A70 / 6A71 (CIE-11)',
    duration: '≥ 2 semanas consecutivas (casi cada día)',
    coreCriteria: [
      'Estado de ánimo deprimido la mayor parte del día o pérdida marcada de interés/placer (anhedonia) [al menos uno obligatorio].',
      'Cinco o más síntomas en total: cambio significativo de peso/apetito, insomnio o hipersomnia, agitación o enlentecimiento psicomotor, fatiga, sentimientos de inutilidad o culpa excesiva, disminución de concentración e ideación suicida.',
      'Malestar clínicamente significativo o deterioro social/laboral; no atribuible a sustancias ni duelo normal (nota: en DSM-5-TR se añade el Trastorno de Duelo Prolongado 6B42 / F43.81 como entidad diferenciada).'
    ],
    cie11Notes: 'CIE-11 agrupa los síntomas en 3 clústeres (afectivo, cognitivo-conductual y neurovegetativo) y elimina la exclusión por duelo si el cuadro cumple criterios de gravedad y duración.',
    differential: 'Trastorno Bipolar (descartar episodios maníacos/hipomaníacos previos), Distimia (6A72 / F34.1, ≥2 años), Trastorno Adaptativo.'
  },
  {
    id: 'gad',
    name: 'Trastorno de Ansiedad Generalizada (TAG)',
    category: 'Trastornos de Ansiedad',
    dsm5Code: '300.02 / F41.1 (DSM-5-TR)',
    cie11Code: '6B00 (CIE-11)',
    duration: '≥ 6 meses (DSM-5-TR) / Varios meses (CIE-11)',
    coreCriteria: [
      'Ansiedad y preocupación excesiva (anticipación aprensiva) sobre una amplia gama de acontecimientos o actividades.',
      'Dificultad para controlar la preocupación.',
      'Asociada a ≥ 3 síntomas (≥ 1 en niños): inquietud o sensación de estar atrapado, fatigabilidad fácil, dificultad para concentrarse, irritabilidad, tensión muscular y problemas de sueño.'
    ],
    cie11Notes: 'CIE-11 flexibiliza el umbral estricto de 6 meses ("varios meses") y enfatiza tanto la aprehensión generalizada como la activación simpática persistente.',
    differential: 'Trastorno de Pánico, Trastorno Obsesivo-Compulsivo, Hipocondría, Hipertiroidismo o consumo de estimulantes.'
  },
  {
    id: 'panic',
    name: 'Trastorno de Pánico',
    category: 'Trastornos de Ansiedad',
    dsm5Code: '300.01 / F41.0 (DSM-5-TR)',
    cie11Code: '6B01 (CIE-11)',
    duration: 'Ataques recurrentes + ≥ 1 mes de inquietud persistente',
    coreCriteria: [
      'Ataques de pánico imprevistos y recurrentes (oleada súbita de miedo intenso que alcanza su máxima expresión en minutos con ≥ 4 de 13 síntomas somáticos/cognitivos).',
      'Al menos uno de los ataques va seguido durante ≥ 1 mes de inquietud/preocupación continua por nuevos ataques o sus consecuencias, o cambio desadaptativo significativo del comportamiento (evitación).'
    ],
    cie11Notes: 'En CIE-11 los ataques de pánico pueden codificarse como especificador en cualquier otro trastorno mental además de constituir el Trastorno de Pánico primario (6B01).',
    differential: 'Agorafobia (6B02, codificada por separado en ambos manuales), Fobia Específica, arritmias cardíacas o feocromocitoma.'
  },
  {
    id: 'ocd',
    name: 'Trastorno Obsesivo-Compulsivo (TOC)',
    category: 'Espectro Obsesivo-Compulsivo',
    dsm5Code: '300.3 / F42.2 (DSM-5-TR)',
    cie11Code: '6B20 (CIE-11)',
    duration: 'Consumen > 1 hora/día o causan deterioro significativo',
    coreCriteria: [
      'Presencia de obsesiones (pensamientos, impulsos o imágenes recurrentes, intrusivos y no deseados que causan ansiedad) y/o compulsiones (conductas o actos mentales repetitivos rígidos para neutralizar la ansiedad).',
      'Especificador de introspección (insight): con introspección buena/aceptable, con poca introspección o con ausencia de introspección/creencias delirantes.'
    ],
    cie11Notes: 'CIE-11 utiliza dos niveles de introspección (buena/aceptable vs. pobre/ausente) y sitúa el TOC dentro del bloque de Trastornos Obsesivo-Compulsivos y Relacionados (junto a Dismórfico Corporal, Acumulación, Tricotilomanía y Excoriación).',
    differential: 'Trastorno de Personalidad Obsesivo-Compulsiva (egosintónico, sin obsesiones/compulsiones verdaderas), Esquizofrenia, Fobia Específica.'
  },
  {
    id: 'ptsd',
    name: 'Trastorno de Estrés Postraumático (TEPT) y TEPT Complejo',
    category: 'Trauma y Factores de Estrés',
    dsm5Code: '309.81 / F43.10 (DSM-5-TR)',
    cie11Code: '6B40 (TEPT) / 6B41 (TEPT Complejo) (CIE-11)',
    duration: '> 1 mes tras exposición traumática',
    coreCriteria: [
      'Exposición a muerte, lesión grave o violencia sexual (directa, testigo, allegado o exposición repetida profesional).',
      '4 clústeres en DSM-5-TR: 1) Síntomas de intrusión (recuerdos, pesadillas, flashbacks), 2) Evitación persistente, 3) Alteraciones negativas cognitivas y del estado de ánimo, 4) Alteración de la alerta y reactividad.',
      'CIE-11 incorpora el TEPT Complejo (6B41): criterios de TEPT + alteraciones en la autoorganización (desregulación afectiva, autoconcepto negativo persistente y dificultades relacionales).'
    ],
    cie11Notes: 'La inclusión diferenciada del TEPT Complejo (6B41) es una de las mayores novedades diagnósticas de la CIE-11 frente al DSM-5-TR.',
    differential: 'Trastorno de Estrés Agudo (3 días a 1 mes), Trastorno Límite de la Personalidad, Trastorno Depresivo Mayor.'
  },
  {
    id: 'bipolar1',
    name: 'Trastorno Bipolar Tipo I y Tipo II',
    category: 'Espectro Bipolar',
    dsm5Code: '296.4x / F31.x (Tipo I) · 296.89 / F31.81 (Tipo II)',
    cie11Code: '6A60 (Bipolar Tipo I) · 6A61 (Bipolar Tipo II) (CIE-11)',
    duration: 'Manía ≥ 7 días (o hospitalización) · Hipomanía ≥ 4 días',
    coreCriteria: [
      'Bipolar I: Al menos un episodio maníaco (ánimo anormalmente elevado, expansivo o irritable + aumento persistente de energía/actividad ≥ 7 días + ≥ 3 síntomas como grandiosidad, disminución de necesidad de sueño, verborrea, fuga de ideas, distraibilidad, agitación o conductas de riesgo).',
      'Bipolar II: Al menos un episodio hipomaníaco (≥ 4 días, sin psicosis ni hospitalización) y al menos un episodio depresivo mayor, sin historia de manía.'
    ],
    cie11Notes: 'CIE-11 exige obligatoriamente la combinación de alteración del estado de ánimo Y aumento subjetivo/objetivo de energía o actividad como puerta de entrada al episodio maníaco/hipomaníaco.',
    differential: 'Trastorno Ciclotímico (6A62, ≥ 2 años), TDAH, Trastorno Límite de la Personalidad, manía inducida por antidepresivos o cocaína.'
  },
  {
    id: 'schizophrenia',
    name: 'Esquizofrenia',
    category: 'Espectro de la Esquizofrenia y Psicosis',
    dsm5Code: '295.90 / F20.9 (DSM-5-TR)',
    cie11Code: '6A20 (CIE-11)',
    duration: '≥ 6 meses continuos (con ≥ 1 mes de fase activa)',
    coreCriteria: [
      '≥ 2 síntomas durante al menos 1 mes (al menos uno debe ser 1, 2 o 3): 1) Delirios, 2) Alucinaciones, 3) Discurso desorganizado, 4) Comportamiento muy desorganizado o catatónico, 5) Síntomas negativos (expresión emotiva disminuida, abulia).',
      'Deterioro marcado del funcionamiento interpersonal, académico o laboral.',
      'Ambos manuales eliminan los subtipos clásicos (paranoide, desorganizado, catatónico) y usan especificadores de curso y dominios sintomáticos.'
    ],
    cie11Notes: 'CIE-11 exige una duración mínima de síntomas activos de al menos 1 mes (no exige los 6 meses prodrómicos/residuales del DSM-5-TR) y codifica 6 dominios sintomáticos (positivos, negativos, depresivos, maníacos, psicomotores y cognitivos).',
    differential: 'Trastorno Esquizofreniforme (1-6 meses en DSM-5-TR), Trastorno Psicótico Breve (< 1 mes), Trastorno Esquizoafectivo (6A21).'
  },
  {
    id: 'adhd',
    name: 'Trastorno por Déficit de Atención e Hiperactividad (TDAH)',
    category: 'Trastornos del Neurodesarrollo',
    dsm5Code: '314.0x / F90.x (DSM-5-TR)',
    cie11Code: '6A05 (CIE-11)',
    duration: '≥ 6 meses · Inicio de varios síntomas antes de los 12 años',
    coreCriteria: [
      'Patrón persistente de inatención (≥ 6 síntomas en niños, ≥ 5 en ≥ 17 años) y/o hiperactividad-impulsividad (≥ 6 en niños, ≥ 5 en ≥ 17 años).',
      'Presente en dos o más contextos (casa, universidad/trabajo, vida social) con interferencia clara en la calidad del rendimiento.',
      'Presentaciones: combinada, predominante con falta de atención o predominante hiperactiva/impulsiva.'
    ],
    cie11Notes: 'CIE-11 traslada el TDAH al capítulo de Trastornos del Neurodesarrollo (alineándose con DSM-5-TR) y admite síntomas presentes antes de los 12 años.',
    differential: 'Trastornos de Ansiedad, Trastorno Bipolar, Trastorno del Espectro Autista (6A02), trastornos del sueño.'
  },
  {
    id: 'bpd',
    name: 'Trastorno Límite de la Personalidad / Patrón Límite',
    category: 'Trastornos de la Personalidad',
    dsm5Code: '301.83 / F60.3 (DSM-5-TR)',
    cie11Code: '6D10 + 6D11.5 (Especificador Patrón Límite CIE-11)',
    duration: 'Patrón generalizado e inflexible desde la adultez temprana',
    coreCriteria: [
      'Inestabilidad intensa en relaciones interpersonales (idealización-devaluación), autoimagen y afectos, e impulsividad marcada (≥ 5 de 9 criterios en DSM-5-TR: esfuerzos frenéticos por evitar abandono, relaciones inestables, alteración de identidad, impulsividad dañina, conductas autolesivas/suicidas, inestabilidad afectiva, vacío crónico, ira inapropiada, ideación paranoide o disociación transitoria).'
    ],
    cie11Notes: 'Cambio paradigmático en CIE-11: desaparecen las categorías rígidas tradicionales y se diagnostica un único Trastorno de la Personalidad (6D10) clasificado por gravedad (Leve, Moderado, Grave) + rasgos dominantes + el especificador "Patrón Límite" (6D11.5).',
    differential: 'Trastorno Bipolar II (los cambios afectivos en el TLP duran horas y son reactivos al entorno interpersonal), TEPT Complejo.'
  }
];

const PSYCHOPHARMACOLOGY_DB = [
  {
    id: 'ssri',
    name: 'ISRS (Sertralina, Escitalopram, Fluoxetina, Paroxetina)',
    family: 'Antidepresivos · Inhibidores Selectivos de la Recaptación de Serotonina',
    mechanism: 'Bloqueo selectivo del transportador presináptico de serotonina (SERT), incrementando la disponibilidad de 5-HT en la hendidura sináptica y provocando desensibilización progresiva de autorreceptores 5-HT1A.',
    indications: 'Trastorno Depresivo Mayor (primera línea), TAG, Trastorno de Pánico, TOC (dosis altas), TEPT, Bulimia Nerviosa (Fluoxetina).',
    onset: '2 a 4 semanas para efecto terapéutico clínico; 6-8 semanas para respuesta plena.',
    sideEffects: 'Náuseas, cefalea, insomnio o somnolencia inicial, disfunción sexual (anorgasmia/disminución de libido), inquietud transitoria en la primera semana.',
    clinicalAlerts: 'Riesgo de Síndrome Serotoninérgico si se combina con IMAO, tramadol o triptanes. No suspender bruscamente (síndrome de discontinuación, especialmente con Paroxetina).'
  },
  {
    id: 'snri',
    name: 'IRSN (Venlafaxina, Duloxetina, Desvenlafaxina)',
    family: 'Antidepresivos Duales · Serotonina y Noradrenalina',
    mechanism: 'Inhibición dual de la recaptación de serotonina (SERT) y noradrenalina (NET). En Venlafaxina, el efecto noradrenérgico aparece a dosis medias-altas (≥ 150 mg/día).',
    indications: 'Depresión Mayor con inhibición psicomotora o fatiga marcada, TAG, Fobia Social, dolor neuropático y fibromialgia (Duloxetina).',
    onset: '2 a 4 semanas.',
    sideEffects: 'Sudoración nocturna, sequedad de boca, estreñimiento, elevación dosis-dependiente de la tensión arterial (monitorizar TA con Venlafaxina > 225 mg), disfunción sexual.',
    clinicalAlerts: 'Vida media corta en Venlafaxina: requiere retirada muy gradual para evitar mareos, parestesias ("brain zaps") e irritabilidad.'
  },
  {
    id: 'atypical_ad',
    name: 'Bupropión y Mirtazapina',
    family: 'Antidepresivos Atípicos (NDRI y NaSSA)',
    mechanism: 'Bupropión: inhibidor de recaptación de noradrenalina y dopamina (sin acción serotoninérgica). Mirtazapina: antagonista alfa-2 presináptico y bloqueante 5-HT2A, 5-HT2C, 5-HT3 y H1.',
    indications: 'Bupropión: depresión con anergia/apatía, deshabituación tabáquica, TDAH adulto (segunda línea). Mirtazapina: depresión con insomnio grave y pérdida de apetito/peso.',
    onset: '1 a 3 semanas (Mirtazapina mejora el sueño desde las primeras tomas).',
    sideEffects: 'Bupropión: insomnio, sequedad de boca, ansiedad, NO produce disfunción sexual ni aumento de peso. Mirtazapina: somnolencia marcada (mayor a dosis bajas de 15 mg por bloqueo H1) y aumento de apetito/peso.',
    clinicalAlerts: 'Bupropión está contraindicado en pacientes con epilepsia o trastornos de la conducta alimentaria (anorexia/bulimia) por reducir el umbral convulsivo.'
  },
  {
    id: 'benzo',
    name: 'Benzodiacepinas (Lorazepam, Diazepam, Alprazolam, Clonazepam)',
    family: 'Ansiolíticos e Hipnóticos · Moduladores Alostéricos GABA-A',
    mechanism: 'Se unen al sitio benzodiacepínico del receptor ionotrópico GABA-A, aumentando la frecuencia de apertura del canal de cloro (Cl-) e hiperpolarizando la neurona.',
    indications: 'Crisis de ansiedad aguda, alivio sintomático a corto plazo mientras hace efecto un ISRS, insomnio agudo, abstinencia alcohólica (Diazepam), acatisia.',
    onset: 'Inmediato (15 - 60 minutos vía oral).',
    sideEffects: 'Sedación, enlentecimiento psicomotor, amnesia anterógrada, incoordinación motora y riesgo de caídas en mayores.',
    clinicalAlerts: 'Uso recomendado máximo 2-4 semanas por riesgo de tolerancia, dependencia física y deterioro cognitivo. Contraindicadas junto a alcohol u opioides (depresión respiratoria).'
  },
  {
    id: 'sga',
    name: 'Antipsicóticos Atípicos (Risperidona, Olanzapina, Quetiapina, Aripiprazol)',
    family: 'Antipsicóticos de Segunda Generación (ASGs)',
    mechanism: 'Antagonismo dopaminérgico D2 combinado con antagonismo serotoninérgico 5-HT2A (lo que reduce síntomas extrapiramidales respecto a los típicos). Aripiprazol actúa como agonista parcial D2/5-HT1A.',
    indications: 'Esquizofrenia, episodios maníacos agudos, depresión bipolar (Quetiapina, Lurasidona), potenciación en depresión resistente o TOC, irritabilidad en TEA.',
    onset: 'Control de agitación en días; efecto antipsicótico pleno en 2 - 4 semanas.',
    sideEffects: 'Síndrome metabólico (aumento de peso, hiperglucemia y dislipidemia: alto en Olanzapina/Quetiapina, bajo en Aripiprazol), hiperprolactinemia (Risperidona), acatisia (Aripiprazol) y sedación.',
    clinicalAlerts: 'Monitorizar peso, perímetro abdominal, glucemia y perfil lipídico. Vigilar signos tempranos de discinesia tardía o síndrome neuroléptico maligno.'
  },
  {
    id: 'stabilizers',
    name: 'Estabilizadores del Ánimo (Litio, Valproato, Lamotrigina)',
    family: 'Eutimizantes · Profilaxis y Tratamiento Bipolar',
    mechanism: 'Litio: modula segundos mensajeros intracelulares (inositol monofosfatasa, GSK-3β) y neuroprotección (BDNF). Valproato: potencia GABA y bloquea canales de Na+. Lamotrigina: inhibe canales de Na+ sensibles a voltaje y reduce liberación de glutamato.',
    indications: 'Litio: patrón oro en Trastorno Bipolar I, prevención de recaídas maníacas/depresivas y reducción específica del riesgo suicida. Lamotrigina: prevención de episodios depresivos bipolares.',
    onset: '1 a 3 semanas (Lamotrigina requiere titulación lenta de 5-6 semanas).',
    sideEffects: 'Litio: temblor fino distal, poliuria/polidipsia, hipotiroidismo y toxicidad renal a largo plazo. Lamotrigina: cefalea, exantema cutáneo.',
    clinicalAlerts: 'Litio tiene margen terapéutico estrecho (litemia óptima 0.6 - 1.2 mEq/L); vigilar deshidratación o uso de AINEs/diuréticos. Lamotrigina exige escalada lenta por riesgo de Síndrome de Stevens-Johnson. Valproato es altamente teratogénico.'
  },
  {
    id: 'adhd_meds',
    name: 'Fármacos para TDAH (Metilfenidato, Lisdexanfetamina, Atomoxetina)',
    family: 'Psicoestimulantes y No Estimulantes',
    mechanism: 'Metilfenidato y Lisdexanfetamina: aumentan dopamina y noradrenalina en corteza prefrontal bloqueando DAT/NET (Lisdexanfetamina es profármaco que también favorece liberación). Atomoxetina: inhibidor selectivo de la recaptación de noradrenalina (no estimulante).',
    indications: 'Trastorno por Déficit de Atención e Hiperactividad (TDAH) en infancia, adolescencia y adultos.',
    onset: 'Estimulantes: 30-60 minutos. Atomoxetina: 2 a 4 semanas.',
    sideEffects: 'Disminución del apetito, insomnio de conciliación, sequedad de boca, leve incremento de frecuencia cardíaca y tensión arterial.',
    clinicalAlerts: 'Evaluar antecedentes cardiovasculares y tensión arterial antes de iniciar. Precaución en pacientes con antecedentes de abuso de sustancias o tics motores severos.'
  }
];

const getTodayStr = () => new Date().toISOString().split('T')[0];
const getTomorrowStr = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
};

// ============================================================================
// COMPONENTE PRINCIPAL
// ============================================================================
export default function App() {
  // Gestión de perfiles locales aislados (soporta múltiples usuarios/amigos)
  const [usersList, setUsersList] = useState([]);
  const [activeUserId, setActiveUserId] = useState(null);
  const [loading, setLoading] = useState(true);

  // Registro / Creación de nuevo perfil local
  const [showNewUserForm, setShowNewUserForm] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserUni, setNewUserUni] = useState('UNED · Grado en Psicología');
  const [newUserPin, setNewUserPin] = useState('');

  // Modal de Instalación en Móvil y Compartir con Amigos (PWA)
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState(null);

  // Tema visual adaptable (Claro cálido / Oscuro profundo)
  const [theme, setTheme] = useState('light');
  const isLight = theme === 'light';

  // Estados principales de la bóveda privada
  const [tasks, setTasks] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [profile, setProfile] = useState({
    fullName: '',
    age: '32',
    university: 'UNED · Grado en Psicología',
    dailyStudyGoalMins: 180,
    routineConstraints: '',
    personalNotes: '',
    geminiApiKey: '',
    pinHash: '',
    autoLockEnabled: false
  });

  // Navegación parsimoniosa (5 vistas limpias)
  const [activeTab, setActiveTab] = useState('agenda');

  // Estado del Asistente de Voz en Tiempo Real (Gemini Voice Copilot)
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState('idle');
  const [voiceErrorDetail, setVoiceErrorDetail] = useState('');
  const [voiceMutedOutput, setVoiceMutedOutput] = useState(false);
  const [voiceTextFallback, setVoiceTextFallback] = useState('');
  const [voiceTranscripts, setVoiceTranscripts] = useState([]);
  const [liveUserDraft, setLiveUserDraft] = useState('');
  const [liveModelDraft, setLiveModelDraft] = useState('');
  const recognitionRef = useRef(null);
  const voiceActiveRef = useRef(false);
  const voiceHistoryRef = useRef([]);
  const voiceMutedRef = useRef(false);

  useEffect(() => {
    voiceMutedRef.current = voiceMutedOutput;
    if (voiceMutedOutput && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {}
    }
  }, [voiceMutedOutput]);

  // Seguridad y pantalla de bloqueo
  const [isLocked, setIsLocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [newPinValue, setNewPinValue] = useState('');

  // Notificaciones y motor de recordatorios
  const [toast, setToast] = useState(null);
  const [activeReminderBanner, setActiveReminderBanner] = useState(null);
  const [notificationPermission, setNotificationPermission] = useState(
    typeof Notification !== 'undefined' ? Notification.permission : 'default'
  );
  const firedRemindersRef = useRef(new Set());

  // Estados de Agenda & Operaciones
  const [dateFilter, setDateFilter] = useState(getTodayStr());
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [taskForm, setTaskForm] = useState({
    date: getTodayStr(),
    startTime: '09:00',
    endTime: '10:30',
    title: '',
    category: 'Estudio',
    priority: 'Alpha',
    subjectId: '',
    reminderMinutes: '15',
    notes: ''
  });

  // Estados de Asignaturas, Temario y Cronómetro Cognitivo
  const [showSubjectForm, setShowSubjectForm] = useState(false);
  const [editingSubjectId, setEditingSubjectId] = useState(null);
  const [subjectForm, setSubjectForm] = useState({
    name: '',
    code: '',
    examDate: '',
    examTime: '09:00',
    examLocation: '',
    pecScore: '',
    targetGrade: 5,
    totalTopics: 12,
    completedTopics: 0,
    priority: 'Alpha',
    notes: '',
    studiedMinutes: 0
  });
  const [expandedSubjects, setExpandedSubjects] = useState({});
  const [expandedProbability, setExpandedProbability] = useState({});
  const [newTopicText, setNewTopicText] = useState({});

  const [timerProtocol, setTimerProtocol] = useState('pomodoro');
  const [timerPhase, setTimerPhase] = useState('study');
  const [secondsLeft, setSecondsLeft] = useState(STUDY_PROTOCOLS.pomodoro.studyMins * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [selectedTimerSubjectId, setSelectedTimerSubjectId] = useState('');

  // Estados de Clínica & Vademécum
  const [clinicalSubTab, setClinicalSubTab] = useState('manuales');
  const [clinicalSearch, setClinicalSearch] = useState('');
  const [clinicalCategoryFilter, setClinicalCategoryFilter] = useState('ALL');
  const [expandedClinicalIds, setExpandedClinicalIds] = useState({});
  const [clinicalAiQuery, setClinicalAiQuery] = useState('');
  const [clinicalAiLoading, setClinicalAiLoading] = useState(false);
  const [clinicalAiResult, setClinicalAiResult] = useState(null);

  // Estados de Asistente IA (Gemini)
  const [aiMode, setAiMode] = useState('plan');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiTargetSubjectId, setAiTargetSubjectId] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResponseSummary, setAiResponseSummary] = useState('');
  const [aiSuggestedTasks, setAiSuggestedTasks] = useState([]);
  const [aiRecallQuestions, setAiRecallQuestions] = useState([]);
  const [revealedAnswers, setRevealedAnswers] = useState({});

  const notify = (text, type = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3500);
  };

  // ==========================================================================
  // MOTOR DE VOZ CON GEMINI (CON DETECCIÓN DE MICRÓFONO Y MODO HÍBRIDO)
  // ==========================================================================
  const stopLiveVoiceSession = () => {
    voiceActiveRef.current = false;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.stop();
      } catch (e) {}
      recognitionRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {}
    }
    setVoiceStatus('idle');
    setLiveUserDraft('');
    setLiveModelDraft('');
  };

  const speakResponseSpanish = (textToSpeak, resumeMicAfter = false) => {
    if (
      voiceMutedRef.current ||
      typeof window === 'undefined' ||
      !('speechSynthesis' in window)
    ) {
      if (resumeMicAfter && voiceActiveRef.current) {
        startSpeechRecognitionLoop();
      } else {
        setVoiceStatus('idle');
      }
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      utterance.lang = 'es-ES';
      const voices = window.speechSynthesis.getVoices() || [];
      const esVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith('es-es')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('es'));
      if (esVoice) utterance.voice = esVoice;
      utterance.rate = 1.04;

      utterance.onstart = () => setVoiceStatus('speaking');
      utterance.onend = () => {
        if (resumeMicAfter && voiceActiveRef.current) {
          startSpeechRecognitionLoop();
        } else {
          setVoiceStatus('idle');
        }
      };
      utterance.onerror = () => {
        if (resumeMicAfter && voiceActiveRef.current) {
          startSpeechRecognitionLoop();
        } else {
          setVoiceStatus('idle');
        }
      };
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      setVoiceStatus('idle');
    }
  };

  const askGeminiVoiceReply = async (spokenText, autoResumeMic = true) => {
    setVoiceStatus('connecting');
    setVoiceErrorDetail('');
    setLiveModelDraft('Pensando respuesta...');

    const subjectsBrief = subjects
      .map((s) => `${s.name} (examen: ${s.examDate || 'sin fecha'}, temas: ${s.completedTopics || 0}/${s.totalTopics || 0})`)
      .join('; ') || 'Ninguna aún';

    const todayBrief = tasks
      .filter((t) => t.date === getTodayStr())
      .map((t) => `${t.startTime} ${t.title}`)
      .join('; ') || 'Sin tareas hoy';

    const systemInstruction = `Eres el Copiloto Académico y Táctico por voz de ${profile.fullName || 'un estudiante de Psicología de 32 años'} (${profile.university}).
Habla en español natural, cercano, claro y motivador, con respuestas breves (máximo 3-4 frases) ideales para ser escuchadas por voz, sin markdown ni asteriscos.
Contexto actual del estudiante:
- Fecha de hoy: ${getTodayStr()}
- Agenda de hoy: ${todayBrief}
- Asignaturas: ${subjectsBrief}
Ayúdale a organizar su día, repasar conceptos de Psicología (DSM-5-TR, CIE-11, psicofármacos, neuropsicología) o tomarle la lección oralmente.`;

    const nextHistory = [
      ...voiceHistoryRef.current.slice(-6),
      { role: 'user', parts: [{ text: spokenText }] }
    ];

    const apiKey = getActiveGeminiKey();
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;

    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: nextHistory,
          systemInstruction: { parts: [{ text: systemInstruction }] }
        })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const replyText = (data?.candidates?.[0]?.content?.parts?.[0]?.text || 'No pude procesar esa consulta.')
        .replace(/[*#_`]/g, '')
        .trim();

      voiceHistoryRef.current = [
        ...nextHistory,
        { role: 'model', parts: [{ text: replyText }] }
      ];

      setLiveModelDraft('');
      setVoiceTranscripts((prev) => [...prev, { role: 'model', text: replyText }]);
      speakResponseSpanish(replyText, autoResumeMic);
    } catch (err) {
      setLiveModelDraft('');
      setVoiceStatus('error');
      setVoiceErrorDetail('No se pudo conectar con Gemini. Verifica tu conexión o API Key en Perfil & Seguridad.');
      notify('Error al conectar la voz con Gemini.', 'error');
    }
  };

  const startSpeechRecognitionLoop = () => {
    const SpeechRecognition =
      typeof window !== 'undefined' &&
      (window.SpeechRecognition || window.webkitSpeechRecognition);

    if (!SpeechRecognition) {
      voiceActiveRef.current = false;
      setVoiceStatus('error');
      setVoiceErrorDetail('Este navegador/visor no expone micrófono directo. Puedes escribir abajo y Gemini te responderá con voz.');
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'es-ES';
      recognition.continuous = false;
      recognition.interimResults = true;

      let finalTranscript = '';

      recognition.onstart = () => {
        if (voiceActiveRef.current) {
          setVoiceErrorDetail('');
          setVoiceStatus('listening');
        }
      };

      recognition.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const chunk = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += chunk;
          } else {
            interim += chunk;
          }
        }
        setLiveUserDraft((finalTranscript + interim).trim());
      };

      recognition.onerror = (event) => {
        if (event.error === 'no-speech' && voiceActiveRef.current) {
          setLiveUserDraft('');
          setTimeout(() => {
            if (voiceActiveRef.current) startSpeechRecognitionLoop();
          }, 250);
          return;
        }
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          voiceActiveRef.current = false;
          setVoiceStatus('error');
          setVoiceErrorDetail('Permiso de micrófono bloqueado por el navegador. Habilítalo en el candado de la barra o usa el cuadro inferior con respuesta por voz.');
          return;
        }
        if (event.error !== 'aborted') {
          voiceActiveRef.current = false;
          setVoiceStatus('error');
          setVoiceErrorDetail(`Error de captura (${event.error}). Usa el envío por texto inferior con respuesta hablada.`);
        }
      };

      recognition.onend = () => {
        const cleanText = finalTranscript.trim();
        setLiveUserDraft('');
        if (cleanText && voiceActiveRef.current) {
          setVoiceTranscripts((prev) => [...prev, { role: 'user', text: cleanText }]);
          askGeminiVoiceReply(cleanText, true);
        } else if (voiceActiveRef.current) {
          setTimeout(() => {
            if (voiceActiveRef.current) startSpeechRecognitionLoop();
          }, 250);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (e) {
      voiceActiveRef.current = false;
      setVoiceStatus('error');
      setVoiceErrorDetail('No se pudo iniciar el micrófono. Usa el envío inferior y Gemini responderá en voz alta.');
    }
  };

  const startLiveVoiceSession = () => {
    stopLiveVoiceSession();
    voiceActiveRef.current = true;
    setVoiceErrorDetail('');
    startSpeechRecognitionLoop();
  };

  const handleSendVoiceTextFallback = (e) => {
    e.preventDefault();
    const text = voiceTextFallback.trim();
    if (!text) return;
    stopLiveVoiceSession();
    setVoiceTextFallback('');
    setVoiceTranscripts((prev) => [...prev, { role: 'user', text }]);
    askGeminiVoiceReply(text, false);
  };

  // Configurar manifiesto PWA y evento de instalación móvil
  useEffect(() => {
    const manifestObj = {
      name: 'PSIC-OPS · Agenda Táctica Psicología',
      short_name: 'PSIC-OPS',
      start_url: '.',
      display: 'standalone',
      background_color: '#0B1120',
      theme_color: '#0D9488'
    };
    const manifestBlob = new Blob([JSON.stringify(manifestObj)], { type: 'application/manifest+json' });
    const manifestUrl = URL.createObjectURL(manifestBlob);
    let linkEl = document.querySelector('link[rel="manifest"]');
    if (!linkEl) {
      linkEl = document.createElement('link');
      linkEl.rel = 'manifest';
      document.head.appendChild(linkEl);
    }
    linkEl.href = manifestUrl;

    const ensureMeta = (name, content) => {
      let m = document.querySelector(`meta[name="${name}"]`);
      if (!m) {
        m = document.createElement('meta');
        m.name = name;
        document.head.appendChild(m);
      }
      m.content = content;
    };
    ensureMeta('apple-mobile-web-app-capable', 'yes');
    ensureMeta('apple-mobile-web-app-status-bar-style', 'black-translucent');
    ensureMeta('apple-mobile-web-app-title', 'PSIC-OPS');
    ensureMeta('theme-color', '#0D9488');

    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      URL.revokeObjectURL(manifestUrl);
    };
  }, []);

  const triggerNativePwaInstall = async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    const choice = await deferredInstallPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      notify('Instalando PSIC-OPS en tu pantalla de inicio...');
    }
    setDeferredInstallPrompt(null);
  };

  // Helper para obtener la clave Gemini del perfil activo (o entorno)
  const getActiveGeminiKey = () => (profile.geminiApiKey || '').trim();

  useEffect(() => {
    return () => stopLiveVoiceSession();
  }, []);

  // Síntesis rápida de voz para leer cualquier resumen o ficha clínica
  const speakTextAloud = (text) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      notify('Lectura de voz no disponible en este navegador.', 'error');
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'es-ES';
    utterance.rate = 1.04;
    window.speechSynthesis.speak(utterance);
  };

  // --------------------------------------------------------------------------
  // 1. INICIALIZACIÓN Y SINCRONIZACIÓN DE BÓVEDAS PRIVADAS POR USUARIO
  // --------------------------------------------------------------------------
  const loadVaultForUser = (uid, registryOverride = null) => {
    const reg = registryOverride || readUsersRegistry();
    const meta = reg.find((u) => u.id === uid);
    if (!meta) {
      setActiveUserId(null);
      setLoading(false);
      return;
    }

    const existingVault = readUserVault(uid);
    const defaultProfile = {
      fullName: meta.name || '',
      age: '32',
      university: meta.university || 'UNED · Grado en Psicología',
      dailyStudyGoalMins: 180,
      routineConstraints: '',
      personalNotes: '',
      geminiApiKey: '',
      pinHash: meta.pinHash || '',
      autoLockEnabled: Boolean(meta.pinHash)
    };

    const resolvedProfile = existingVault?.profile
      ? { ...defaultProfile, ...existingVault.profile }
      : defaultProfile;

    setActiveUserId(uid);
    window.localStorage.setItem(ACTIVE_USER_KEY, uid);
    setTasks(Array.isArray(existingVault?.tasks) ? existingVault.tasks : []);
    setSubjects(Array.isArray(existingVault?.subjects) ? existingVault.subjects : []);
    setProfile(resolvedProfile);
    setIsLocked(Boolean(resolvedProfile.pinHash));
    setPinInput('');
    setPinError('');
    setLoading(false);
  };

  useEffect(() => {
    const reg = readUsersRegistry();
    if (reg.length === 0) {
      const initialId = `usr_${Date.now()}`;
      const initialEntry = {
        id: initialId,
        name: 'Perfil Principal',
        university: 'UNED · Grado en Psicología',
        pinHash: '',
        createdAt: Date.now()
      };
      writeUsersRegistry([initialEntry]);
      setUsersList([initialEntry]);
      loadVaultForUser(initialId, [initialEntry]);
    } else {
      setUsersList(reg);
      const savedActive = window.localStorage.getItem(ACTIVE_USER_KEY);
      const targetId = reg.some((u) => u.id === savedActive) ? savedActive : reg[0].id;
      loadVaultForUser(targetId, reg);
    }
  }, []);

  // Persistencia atómica automática de cada cambio en la bóveda privada del usuario activo
  const persistVaultState = (nextTasks, nextSubjects, nextProfile) => {
    if (!activeUserId) return;
    writeUserVault(activeUserId, {
      tasks: nextTasks,
      subjects: nextSubjects,
      profile: nextProfile,
      updatedAt: Date.now()
    });
  };

  const handleCreateNewUserProfile = async (e) => {
    e.preventDefault();
    if (!newUserName.trim()) return;
    if (newUserPin && !/^\d{4}$/.test(newUserPin)) {
      notify('El PIN opcional debe tener exactamente 4 dígitos.', 'error');
      return;
    }

    const uid = `usr_${Date.now()}`;
    const hashed = newUserPin ? await hashPin(newUserPin) : '';
    const newEntry = {
      id: uid,
      name: newUserName.trim(),
      university: newUserUni.trim() || 'Grado en Psicología',
      pinHash: hashed,
      createdAt: Date.now()
    };

    const nextReg = [...usersList, newEntry];
    writeUsersRegistry(nextReg);
    setUsersList(nextReg);

    writeUserVault(uid, {
      tasks: [],
      subjects: [],
      profile: {
        fullName: newEntry.name,
        age: '32',
        university: newEntry.university,
        dailyStudyGoalMins: 180,
        routineConstraints: '',
        personalNotes: '',
        geminiApiKey: '',
        pinHash: hashed,
        autoLockEnabled: Boolean(hashed)
      }
    });

    setNewUserName('');
    setNewUserPin('');
    setShowNewUserForm(false);
    loadVaultForUser(uid, nextReg);
    setIsLocked(false);
    notify(`Perfil privado creado para ${newEntry.name}.`);
  };

  const handleDeleteUserProfile = (uidToDelete) => {
    if (usersList.length <= 1) {
      notify('Debe existir al menos un perfil en el dispositivo.', 'error');
      return;
    }
    const nextReg = usersList.filter((u) => u.id !== uidToDelete);
    writeUsersRegistry(nextReg);
    setUsersList(nextReg);
    try {
      window.localStorage.removeItem(getUserVaultKey(uidToDelete));
    } catch (e) {}

    if (activeUserId === uidToDelete) {
      loadVaultForUser(nextReg[0].id, nextReg);
    }
    notify('Perfil y su bóveda eliminados del dispositivo.');
  };

  // --------------------------------------------------------------------------
  // 2. MOTOR DE RECORDATORIOS EN SEGUNDO PLANO
  // --------------------------------------------------------------------------
  const requestBrowserNotifications = async () => {
    if (typeof Notification === 'undefined') {
      notify('Tu navegador no soporta notificaciones nativas.', 'error');
      return;
    }
    const res = await Notification.requestPermission();
    setNotificationPermission(res);
    if (res === 'granted') {
      notify('Alertas del sistema activadas.');
    } else {
      notify('Permiso denegado. Se usarán alertas internas.', 'error');
    }
  };

  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      const today = getTodayStr();

      tasks.forEach((task) => {
        if (task.completed || !task.date || !task.startTime) return;
        if (task.reminderMinutes === '' || task.reminderMinutes === 'none' || task.reminderMinutes === undefined) return;
        if (task.date !== today) return;

        const offsetMins = Number(task.reminderMinutes) || 0;
        const [hh, mm] = task.startTime.split(':').map(Number);
        const eventTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm, 0);
        const triggerTime = new Date(eventTime.getTime() - offsetMins * 60 * 1000);
        const reminderKey = `${task.id}_${task.date}_${task.startTime}_${offsetMins}`;

        const diffSec = (now.getTime() - triggerTime.getTime()) / 1000;
        if (diffSec >= 0 && diffSec < 60 && !firedRemindersRef.current.has(reminderKey)) {
          firedRemindersRef.current.add(reminderKey);
          playTacticalBeep('reminder');
          setActiveReminderBanner({
            id: task.id,
            title: task.title,
            time: task.startTime,
            category: task.category,
            offsetMins
          });
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            new Notification(`PSIC-OPS · ${task.startTime}h`, {
              body: `${task.title} (${task.category})`
            });
          }
        }
      });
    }, 10000);

    return () => clearInterval(interval);
  }, [tasks]);

  const snoozeReminder = async (taskId) => {
    setActiveReminderBanner(null);
    if (!activeUserId || !taskId) return;
    const target = tasks.find((t) => t.id === taskId);
    if (!target || !target.startTime) return;

    const [hh, mm] = target.startTime.split(':').map(Number);
    const d = new Date();
    d.setHours(hh, mm + 10, 0);
    const nextStart = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

    const nextTasks = tasks.map((t) =>
      t.id === taskId ? { ...t, startTime: nextStart, reminderMinutes: '0' } : t
    );
    setTasks(nextTasks);
    persistVaultState(nextTasks, subjects, profile);
    notify(`Recordatorio pospuesto 10 min (${nextStart}h).`);
  };

  // --------------------------------------------------------------------------
  // 3. MOTOR DEL CRONÓMETRO PSICOLÓGICO DE ESTUDIO
  // --------------------------------------------------------------------------
  const selectStudyProtocol = (protocolKey) => {
    const proto = STUDY_PROTOCOLS[protocolKey] || STUDY_PROTOCOLS.pomodoro;
    setTimerRunning(false);
    setTimerProtocol(proto.id);
    setTimerPhase('study');
    setSecondsLeft(proto.studyMins * 60);
  };

  const resetProtocol = (protocolKey) => {
    const proto = STUDY_PROTOCOLS[protocolKey] || STUDY_PROTOCOLS.pomodoro;
    setTimerRunning(false);
    setTimerPhase('study');
    setSecondsLeft(proto.studyMins * 60);
  };

  useEffect(() => {
    if (!timerRunning) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;

        // Bloque completado
        const proto = STUDY_PROTOCOLS[timerProtocol] || STUDY_PROTOCOLS.pomodoro;
        playTacticalBeep('timer');

        if (timerPhase === 'study') {
          if (activeUserId && selectedTimerSubjectId) {
            setSubjects((prevSubjects) => {
              const nextSubjs = prevSubjects.map((s) =>
                s.id === selectedTimerSubjectId
                  ? { ...s, studiedMinutes: (Number(s.studiedMinutes) || 0) + proto.studyMins }
                  : s
              );
              persistVaultState(tasks, nextSubjs, profile);
              return nextSubjs;
            });
          }
          notify(`¡Bloque de ${proto.studyMins} min completado! Inicia descanso de ${proto.breakMins} min.`);
          setTimerPhase('break');
          return proto.breakMins * 60;
        } else {
          notify('Descanso finalizado. Listo para el siguiente bloque.');
          setTimerRunning(false);
          setTimerPhase('study');
          return proto.studyMins * 60;
        }
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timerRunning, timerPhase, timerProtocol, selectedTimerSubjectId, activeUserId, tasks, profile]);

  const formatTimerClock = (totalSec) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // --------------------------------------------------------------------------
  // 4. CRUD DE AGENDA & OPERACIONES
  // --------------------------------------------------------------------------
  const openNewTaskModal = () => {
    setEditingTaskId(null);
    setTaskForm({
      date: dateFilter === 'ALL' ? getTodayStr() : dateFilter,
      startTime: '09:00',
      endTime: '10:30',
      title: '',
      category: 'Estudio',
      priority: 'Alpha',
      subjectId: '',
      reminderMinutes: '15',
      notes: ''
    });
    setShowTaskForm(true);
  };

  const openEditTask = (task) => {
    setEditingTaskId(task.id);
    setTaskForm({
      date: task.date || getTodayStr(),
      startTime: task.startTime || '09:00',
      endTime: task.endTime || '10:00',
      title: task.title || '',
      category: task.category || 'Estudio',
      priority: task.priority || 'Bravo',
      subjectId: task.subjectId || '',
      reminderMinutes: task.reminderMinutes !== undefined ? String(task.reminderMinutes) : '15',
      notes: task.notes || ''
    });
    setShowTaskForm(true);
  };

  const handleSaveTask = async (e) => {
    e.preventDefault();
    if (!activeUserId || !taskForm.title.trim()) return;

    const payload = {
      date: taskForm.date,
      startTime: taskForm.startTime,
      endTime: taskForm.endTime,
      title: taskForm.title.trim(),
      category: taskForm.category,
      priority: taskForm.priority,
      subjectId: taskForm.subjectId,
      reminderMinutes: taskForm.reminderMinutes,
      notes: taskForm.notes.trim(),
      updatedAt: Date.now()
    };

    let nextTasks;
    if (editingTaskId) {
      nextTasks = tasks.map((t) => (t.id === editingTaskId ? { ...t, ...payload } : t));
      notify('Actividad actualizada.');
    } else {
      const newTask = {
        id: `tsk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        ...payload,
        completed: false,
        createdAt: Date.now()
      };
      nextTasks = [...tasks, newTask];
      notify('Actividad programada en agenda.');
    }

    nextTasks.sort((a, b) => {
      if (a.date !== b.date) return (a.date || '').localeCompare(b.date || '');
      return (a.startTime || '').localeCompare(b.startTime || '');
    });

    setTasks(nextTasks);
    persistVaultState(nextTasks, subjects, profile);
    setShowTaskForm(false);
    setEditingTaskId(null);
  };

  const toggleTaskCompleted = async (task) => {
    if (!activeUserId) return;
    const nextTasks = tasks.map((t) =>
      t.id === task.id ? { ...t, completed: !t.completed } : t
    );
    setTasks(nextTasks);
    persistVaultState(nextTasks, subjects, profile);
  };

  const deleteTask = async (id) => {
    if (!activeUserId) return;
    const nextTasks = tasks.filter((t) => t.id !== id);
    setTasks(nextTasks);
    persistVaultState(nextTasks, subjects, profile);
    notify('Actividad eliminada.');
  };

  // --------------------------------------------------------------------------
  // 5. CRUD DE ASIGNATURAS Y TEMARIO DETALLADO
  // --------------------------------------------------------------------------
  const openNewSubjectModal = () => {
    setEditingSubjectId(null);
    setSubjectForm({
      name: '',
      code: '',
      examDate: '',
      examTime: '09:00',
      examLocation: '',
      pecScore: '',
      targetGrade: 5,
      totalTopics: 12,
      completedTopics: 0,
      priority: 'Alpha',
      notes: '',
      studiedMinutes: 0
    });
    setShowSubjectForm(true);
  };

  const openEditSubject = (subj) => {
    setEditingSubjectId(subj.id);
    const total = Array.isArray(subj.topics) && subj.topics.length > 0
      ? subj.topics.length
      : Number(subj.totalTopics) || 10;
    const completed = Array.isArray(subj.topics) && subj.topics.length > 0
      ? subj.topics.filter((t) => t.completed).length
      : Number(subj.completedTopics) || 0;

    setSubjectForm({
      name: subj.name || '',
      code: subj.code || '',
      examDate: subj.examDate || '',
      examTime: subj.examTime || '09:00',
      examLocation: subj.examLocation || '',
      pecScore: subj.pecScore !== undefined && subj.pecScore !== null && subj.pecScore !== '' ? String(subj.pecScore) : '',
      targetGrade: Number(subj.targetGrade) || 5,
      totalTopics: total,
      completedTopics: completed,
      priority: subj.priority || 'Alpha',
      notes: subj.notes || '',
      studiedMinutes: Number(subj.studiedMinutes) || 0
    });
    setShowSubjectForm(true);
  };

  const handleSaveSubject = async (e) => {
    e.preventDefault();
    if (!activeUserId || !subjectForm.name.trim()) return;
    const total = Math.max(1, Number(subjectForm.totalTopics) || 1);
    const completed = Math.min(total, Math.max(0, Number(subjectForm.completedTopics) || 0));
    const parsedPec =
      subjectForm.pecScore !== '' && subjectForm.pecScore !== null && !isNaN(Number(subjectForm.pecScore))
        ? Math.min(10, Math.max(0, Number(subjectForm.pecScore)))
        : null;

    let existingTopics = [];
    if (editingSubjectId) {
      const currentSubj = subjects.find((s) => s.id === editingSubjectId);
      if (currentSubj && Array.isArray(currentSubj.topics)) {
        existingTopics = [...currentSubj.topics];
      }
    }

    let updatedTopics = [...existingTopics];
    if (updatedTopics.length < total) {
      for (let i = updatedTopics.length; i < total; i++) {
        updatedTopics.push({
          id: `t_${Date.now()}_${i}`,
          title: `Tema ${i + 1}`,
          completed: i < completed
        });
      }
    } else if (updatedTopics.length > total) {
      updatedTopics = updatedTopics.slice(0, total);
    }

    const currentDoneCount = updatedTopics.filter((t) => t.completed).length;
    if (currentDoneCount !== completed) {
      updatedTopics = updatedTopics.map((t, idx) => ({
        ...t,
        completed: idx < completed
      }));
    }

    const payload = {
      name: subjectForm.name.trim(),
      code: subjectForm.code.trim().toUpperCase(),
      examDate: subjectForm.examDate,
      examTime: subjectForm.examTime || '09:00',
      examLocation: subjectForm.examLocation.trim(),
      pecScore: parsedPec,
      targetGrade: Math.min(10, Math.max(5, Number(subjectForm.targetGrade) || 5)),
      totalTopics: updatedTopics.length,
      completedTopics: updatedTopics.filter((t) => t.completed).length,
      topics: updatedTopics,
      priority: subjectForm.priority,
      notes: subjectForm.notes.trim(),
      studiedMinutes: Number(subjectForm.studiedMinutes) || 0,
      updatedAt: Date.now()
    };

    let nextSubjects;
    if (editingSubjectId) {
      nextSubjects = subjects.map((s) =>
        s.id === editingSubjectId ? { ...s, ...payload } : s
      );
      notify('Asignatura y datos de examen actualizados.');
    } else {
      nextSubjects = [
        ...subjects,
        {
          id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          ...payload,
          createdAt: Date.now()
        }
      ];
      notify('Asignatura registrada con seguimiento de examen.');
    }

    setSubjects(nextSubjects);
    persistVaultState(tasks, nextSubjects, profile);
    setShowSubjectForm(false);
    setEditingSubjectId(null);
  };

  const toggleTopicStatus = async (subj, topicId) => {
    if (!activeUserId) return;
    const baseTopics = Array.isArray(subj.topics) && subj.topics.length > 0
      ? subj.topics
      : Array.from({ length: Math.max(1, subj.totalTopics || 1) }, (_, i) => ({
          id: `t_init_${i}`,
          title: `Tema ${i + 1}`,
          completed: i < (subj.completedTopics || 0)
        }));

    const nextTopics = baseTopics.map((t) =>
      t.id === topicId ? { ...t, completed: !t.completed } : t
    );
    const doneCount = nextTopics.filter((t) => t.completed).length;

    const nextSubjects = subjects.map((s) =>
      s.id === subj.id
        ? { ...s, topics: nextTopics, totalTopics: nextTopics.length, completedTopics: doneCount }
        : s
    );
    setSubjects(nextSubjects);
    persistVaultState(tasks, nextSubjects, profile);
  };

  const addCustomTopicToSubject = async (subj) => {
    const title = (newTopicText[subj.id] || '').trim();
    if (!title || !activeUserId) return;

    const baseTopics = Array.isArray(subj.topics) && subj.topics.length > 0
      ? subj.topics
      : Array.from({ length: Math.max(0, subj.totalTopics || 0) }, (_, i) => ({
          id: `t_init_${i}`,
          title: `Tema ${i + 1}`,
          completed: i < (subj.completedTopics || 0)
        }));

    const nextTopics = [
      ...baseTopics,
      { id: `t_${Date.now()}`, title, completed: false }
    ];

    const nextSubjects = subjects.map((s) =>
      s.id === subj.id
        ? {
            ...s,
            topics: nextTopics,
            totalTopics: nextTopics.length,
            completedTopics: nextTopics.filter((t) => t.completed).length
          }
        : s
    );
    setSubjects(nextSubjects);
    persistVaultState(tasks, nextSubjects, profile);
    setNewTopicText((prev) => ({ ...prev, [subj.id]: '' }));
    notify('Tema añadido al temario.');
  };

  const deleteTopicFromSubject = async (subj, topicId) => {
    if (!activeUserId || !Array.isArray(subj.topics)) return;
    const nextTopics = subj.topics.filter((t) => t.id !== topicId);
    const nextSubjects = subjects.map((s) =>
      s.id === subj.id
        ? {
            ...s,
            topics: nextTopics,
            totalTopics: Math.max(1, nextTopics.length),
            completedTopics: nextTopics.filter((t) => t.completed).length
          }
        : s
    );
    setSubjects(nextSubjects);
    persistVaultState(tasks, nextSubjects, profile);
  };

  const deleteSubject = async (id) => {
    if (!activeUserId) return;
    const nextSubjects = subjects.filter((s) => s.id !== id);
    setSubjects(nextSubjects);
    persistVaultState(tasks, nextSubjects, profile);
    if (selectedTimerSubjectId === id) setSelectedTimerSubjectId('');
    notify('Asignatura eliminada.');
  };

  // --------------------------------------------------------------------------
  // 6. INTEGRACIÓN CON GEMINI IA (PLANIFICACIÓN Y RECUPERACIÓN ACTIVA)
  // --------------------------------------------------------------------------
  const runGeminiAssistant = async () => {
    if (aiMode === 'plan' && !aiPrompt.trim()) {
      notify('Escribe qué necesitas organizar o estudiar.', 'error');
      return;
    }
    if (aiMode === 'recall' && !aiTargetSubjectId && !aiPrompt.trim()) {
      notify('Selecciona una asignatura o indica un tema.', 'error');
      return;
    }

    setAiLoading(true);
    setAiResponseSummary('');
    setAiSuggestedTasks([]);
    setAiRecallQuestions([]);
    setRevealedAnswers({});

    const subjectsContext = subjects.length > 0
      ? subjects.map((s) => {
          const metrics = calculatePassProbability(s);
          const pendingNames = Array.isArray(s.topics)
            ? s.topics.filter((t) => !t.completed).map((t) => t.title).slice(0, 6).join(', ')
            : '';
          return `- ${s.name} | Examen: ${s.examDate || 'Sin fecha'} (${metrics.countdownLabel}) | Probabilidad de aprobar: ${metrics.probability}% (${metrics.statusLabel}) | Temas: ${metrics.completedTopics}/${metrics.totalTopics} (Faltan ${metrics.remainingTopics}) | Ritmo requerido: ${metrics.topicsPerDay} temas/día (~${metrics.minsPerDay} min/día) | Nota PEC: ${s.pecScore ?? 'N/A'} | Prioridad: ${s.priority}${pendingNames ? ` | Pendientes: ${pendingNames}` : ''}`;
        }).join('\n')
      : 'Ninguna asignatura registrada aún.';

    const todayTasksContext = tasks
      .filter((t) => t.date === getTodayStr())
      .map((t) => `- ${t.startTime}-${t.endTime}: ${t.title} [${t.category}]`)
      .join('\n') || 'Agenda de hoy libre.';

    const apiKey = getActiveGeminiKey();
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;

    let payload;

    if (aiMode === 'plan') {
      const systemInstruction = `Eres un estratega académico y planificador táctico para un estudiante de Psicología de 32 años (${profile.university || 'UNED'}).
Tu estilo es claro, directo, sin adornos innecesarios, práctico y motivador.
Datos reales del estudiante:
- Fecha de hoy: ${getTodayStr()}
- Meta diaria de estudio: ${profile.dailyStudyGoalMins} min
- Restricciones/Rutina personal: ${profile.routineConstraints || 'No especificadas'}
- Asignaturas actuales:
${subjectsContext}
- Tareas ya programadas hoy:
${todayTasksContext}

Genera un plan realista y accionable en español siguiendo exactamente el esquema JSON.`;

      payload = {
        contents: [{ parts: [{ text: aiPrompt }] }],
        systemInstruction: { parts: [{ text: systemInstruction }] },
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              summary: {
                type: 'STRING',
                description: 'Resumen táctico claro y motivador (2-3 frases) explicando la lógica del plan.'
              },
              tasks: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: {
                    date: { type: 'STRING', description: 'Fecha YYYY-MM-DD' },
                    startTime: { type: 'STRING', description: 'Hora inicio HH:MM' },
                    endTime: { type: 'STRING', description: 'Hora fin HH:MM' },
                    title: { type: 'STRING', description: 'Título claro de la sesión o tarea' },
                    category: {
                      type: 'STRING',
                      enum: ['Estudio', 'Trabajo', 'Entrenamiento', 'Personal']
                    },
                    priority: {
                      type: 'STRING',
                      enum: ['Alpha', 'Bravo', 'Charlie']
                    },
                    notes: {
                      type: 'STRING',
                      description: 'Técnica de estudio recomendada (ej. Active Recall, Esquema, Feynman) o detalle clave.'
                    }
                  },
                  required: ['date', 'startTime', 'endTime', 'title', 'category', 'priority', 'notes']
                }
              }
            },
            required: ['summary', 'tasks']
          }
        }
      };
    } else {
      const chosenSubj = subjects.find((s) => s.id === aiTargetSubjectId);
      const topicQuery = chosenSubj
        ? `Asignatura: ${chosenSubj.name}. Notas del estudiante: ${chosenSubj.notes || 'Temario general universitario de Psicología'}. Enfoque adicional: ${aiPrompt || 'Conceptos fundamentales de examen'}`
        : `Tema solicitado: ${aiPrompt}`;

      const systemInstruction = `Eres un profesor universitario y entrenador de recuperación activa (Active Recall) para un estudiante de Psicología de 32 años.
Genera 5 preguntas de autoevaluación tipo examen universitario (combinando razonamiento clínico/experimental y precisión conceptual) con respuestas claras y concisas para estudiar de forma activa.`;

      payload = {
        contents: [{ parts: [{ text: topicQuery }] }],
        systemInstruction: { parts: [{ text: systemInstruction }] },
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              summary: { type: 'STRING', description: 'Breve guía de enfoque para dominar este bloque.' },
              questions: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: {
                    question: { type: 'STRING' },
                    answer: { type: 'STRING' },
                    keyConcept: { type: 'STRING' }
                  },
                  required: ['question', 'answer', 'keyConcept']
                }
              }
            },
            required: ['summary', 'questions']
          }
        }
      };
    }

    const fetchWithBackoff = async (retries = 3, delay = 1000) => {
      for (let i = 0; i < retries; i++) {
        try {
          const res = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return await res.json();
        } catch (err) {
          if (i === retries - 1) throw err;
          await new Promise((r) => setTimeout(r, delay * Math.pow(2, i)));
        }
      }
    };

    try {
      const data = await fetchWithBackoff();
      const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!raw) throw new Error('Sin respuesta');
      const parsed = JSON.parse(raw);
      setAiResponseSummary(parsed.summary || '');
      if (aiMode === 'plan') {
        setAiSuggestedTasks(parsed.tasks || []);
      } else {
        setAiRecallQuestions(parsed.questions || []);
      }
    } catch (e) {
      notify('Error al conectar con Gemini IA. Reintenta en unos segundos.', 'error');
    } finally {
      setAiLoading(false);
    }
  };

  // --------------------------------------------------------------------------
  // CONSULTOR CLÍNICO GEMINI (DSM-5-TR / CIE-11 Y PSICOFARMACOLOGÍA)
  // --------------------------------------------------------------------------
  const runClinicalGeminiConsult = async () => {
    if (!clinicalAiQuery.trim()) {
      notify('Escribe un trastorno, caso clínico o psicofármaco a consultar.', 'error');
      return;
    }

    setClinicalAiLoading(true);
    setClinicalAiResult(null);

    const apiKey = getActiveGeminiKey();
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;

    const systemInstruction = `Eres un catedrático de Psicopatología Clínica y Psicofarmacología que asiste a un estudiante de Psicología de 32 años.
Proporciona información académica rigurosa, estructurada y actualizada según los criterios vigentes del DSM-5-TR y la CIE-11 de la OMS, así como farmacodinamia, indicaciones y precauciones clínicas.
Nota académica: incluye siempre una breve aclaración de que es material de estudio y no sustituye el juicio clínico presencial. Responde en español siguiendo exactamente el esquema JSON.`;

    const payload = {
      contents: [{ parts: [{ text: clinicalAiQuery }] }],
      systemInstruction: { parts: [{ text: systemInstruction }] },
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            title: { type: 'STRING', description: 'Título clínico de la consulta' },
            dsm5_cie11_codes: {
              type: 'STRING',
              description: 'Códigos y equivalencias DSM-5-TR y CIE-11 (o familia farmacológica si es un fármaco)'
            },
            key_criteria_or_mechanism: {
              type: 'ARRAY',
              items: { type: 'STRING' },
              description: 'Puntos clave: criterios diagnósticos centrales o mecanismo de acción e indicaciones'
            },
            differential_or_alerts: {
              type: 'STRING',
              description: 'Diagnóstico diferencial clave, diferencias DSM-5-TR vs CIE-11 o efectos adversos / alertas clínicas'
            },
            study_tip: {
              type: 'STRING',
              description: 'Regla mnemotécnica o clave de examen universitario en Psicología'
            }
          },
          required: [
            'title',
            'dsm5_cie11_codes',
            'key_criteria_or_mechanism',
            'differential_or_alerts',
            'study_tip'
          ]
        }
      }
    };

    try {
      let data = null;
      for (let i = 0; i < 3; i++) {
        try {
          const res = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          data = await res.json();
          break;
        } catch (err) {
          if (i === 2) throw err;
          await new Promise((r) => setTimeout(r, 1000 * Math.pow(2, i)));
        }
      }
      const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!raw) throw new Error('Sin respuesta');
      setClinicalAiResult(JSON.parse(raw));
    } catch (e) {
      notify('Error al consultar con Gemini Clínico. Reintenta en unos segundos.', 'error');
    } finally {
      setClinicalAiLoading(false);
    }
  };

  const insertAiTasksToAgenda = async () => {
    if (!activeUserId || aiSuggestedTasks.length === 0) return;
    const generated = aiSuggestedTasks.map((item, idx) => ({
      id: `tsk_ai_${Date.now()}_${idx}`,
      date: item.date || getTodayStr(),
      startTime: item.startTime || '09:00',
      endTime: item.endTime || '10:00',
      title: item.title,
      category: CATEGORIES[item.category] ? item.category : 'Estudio',
      priority: PRIORITIES[item.priority] ? item.priority : 'Alpha',
      reminderMinutes: '15',
      notes: item.notes || '',
      completed: false,
      createdAt: Date.now()
    }));

    const nextTasks = [...tasks, ...generated].sort((a, b) => {
      if (a.date !== b.date) return (a.date || '').localeCompare(b.date || '');
      return (a.startTime || '').localeCompare(b.startTime || '');
    });

    setTasks(nextTasks);
    persistVaultState(nextTasks, subjects, profile);
    notify(`${generated.length} bloques añadidos a tu Agenda.`);
    setAiSuggestedTasks([]);
    setAiPrompt('');
    setActiveTab('agenda');
  };

  // --------------------------------------------------------------------------
  // 7. PERFIL, SEGURIDAD (PIN SHA-256) Y RESPALDO DE DATOS
  // --------------------------------------------------------------------------
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!activeUserId) return;
    persistVaultState(tasks, subjects, profile);

    if (profile.fullName.trim()) {
      const nextReg = usersList.map((u) =>
        u.id === activeUserId
          ? { ...u, name: profile.fullName.trim(), university: profile.university }
          : u
      );
      setUsersList(nextReg);
      writeUsersRegistry(nextReg);
    }
    notify('Datos personales guardados en tu bóveda privada local.');
  };

  const handleSetSecurityPin = async () => {
    if (!/^\d{4}$/.test(newPinValue)) {
      notify('El PIN debe tener exactamente 4 dígitos numéricos.', 'error');
      return;
    }
    if (!activeUserId) return;
    const hashed = await hashPin(newPinValue);
    const updated = { ...profile, pinHash: hashed, autoLockEnabled: true };
    setProfile(updated);
    setNewPinValue('');
    persistVaultState(tasks, subjects, updated);

    const nextReg = usersList.map((u) =>
      u.id === activeUserId ? { ...u, pinHash: hashed } : u
    );
    setUsersList(nextReg);
    writeUsersRegistry(nextReg);
    notify('PIN de seguridad activado y cifrado (SHA-256).');
  };

  const handleRemovePin = async () => {
    if (!activeUserId) return;
    const updated = { ...profile, pinHash: '', autoLockEnabled: false };
    setProfile(updated);
    persistVaultState(tasks, subjects, updated);

    const nextReg = usersList.map((u) =>
      u.id === activeUserId ? { ...u, pinHash: '' } : u
    );
    setUsersList(nextReg);
    writeUsersRegistry(nextReg);
    notify('Bloqueo por PIN desactivado.');
  };

  const handleUnlockScreen = async (e) => {
    e.preventDefault();
    if (!profile.pinHash) {
      setIsLocked(false);
      return;
    }
    const inputHash = await hashPin(pinInput);
    if (inputHash === profile.pinHash) {
      setIsLocked(false);
      setPinInput('');
      setPinError('');
    } else {
      setPinError('PIN incorrecto. Acceso denegado.');
      setPinInput('');
    }
  };

  const exportBackupJson = () => {
    const backup = {
      exportedAt: new Date().toISOString(),
      app: 'PSIC-OPS // AGENDA TÁCTICA PRIVADA',
      profile: {
        fullName: profile.fullName,
        age: profile.age,
        university: profile.university,
        dailyStudyGoalMins: profile.dailyStudyGoalMins,
        routineConstraints: profile.routineConstraints,
        personalNotes: profile.personalNotes
      },
      subjects,
      tasks
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeName = (profile.fullName || 'usuario').toLowerCase().replace(/[^a-z0-9]/g, '-');
    a.download = `psicops-${safeName}-${getTodayStr()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Copia de seguridad privada descargada.');
  };

  const importBackupJson = (e) => {
    const file = e.target.files?.[0];
    if (!file || !activeUserId) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        const mergedProfile = parsed.profile
          ? { ...profile, ...parsed.profile }
          : profile;
        const importedSubjects = Array.isArray(parsed.subjects)
          ? [
              ...subjects,
              ...parsed.subjects.map((s, idx) => ({
                ...s,
                id: `sub_imp_${Date.now()}_${idx}`
              }))
            ]
          : subjects;
        const importedTasks = Array.isArray(parsed.tasks)
          ? [
              ...tasks,
              ...parsed.tasks.map((t, idx) => ({
                ...t,
                id: `tsk_imp_${Date.now()}_${idx}`
              }))
            ]
          : tasks;

        setProfile(mergedProfile);
        setSubjects(importedSubjects);
        setTasks(importedTasks);
        persistVaultState(importedTasks, importedSubjects, mergedProfile);
        notify('Respaldo restaurado en tu bóveda privada.');
      } catch (err) {
        notify('Archivo JSON inválido o corrupto.', 'error');
      }
    };
    reader.readAsText(file);
  };

  const copyShareUrlToClipboard = () => {
    const urlToCopy = window.location.href;
    const tempInput = document.createElement('input');
    tempInput.value = urlToCopy;
    document.body.appendChild(tempInput);
    tempInput.select();
    document.execCommand('copy');
    document.body.removeChild(tempInput);
    notify('Enlace de la app copiado para compartir con tus amigos.');
  };

  // --------------------------------------------------------------------------
  // MÉTRICAS CALCULADAS Y MOTOR DE PROBABILIDAD DE APROBAR
  // --------------------------------------------------------------------------
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const matchesDate = dateFilter === 'ALL' ? true : t.date === dateFilter;
      const matchesCat = categoryFilter === 'ALL' ? true : t.category === categoryFilter;
      return matchesDate && matchesCat;
    });
  }, [tasks, dateFilter, categoryFilter]);

  const todayStats = useMemo(() => {
    const todayItems = tasks.filter((t) => t.date === getTodayStr());
    const done = todayItems.filter((t) => t.completed).length;
    return { total: todayItems.length, done };
  }, [tasks]);

  const getExamCountdown = (examDateStr, examTimeStr = '09:00') => {
    if (!examDateStr) {
      return {
        hasDate: false,
        daysLeft: null,
        hoursLeft: null,
        isToday: false,
        isPast: false,
        urgency: 'none',
        countdownLabel: 'Sin fecha asignada'
      };
    }

    const now = new Date();
    const [year, month, day] = examDateStr.split('-').map(Number);
    const [hour, minute] = (examTimeStr || '09:00').split(':').map(Number);
    const examTarget = new Date(year, month - 1, day, hour || 9, minute || 0, 0);

    const diffMs = examTarget.getTime() - now.getTime();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const examStart = new Date(year, month - 1, day);
    const calendarDays = Math.round((examStart.getTime() - todayStart.getTime()) / (1000 * 60 * 60 * 24));

    if (diffMs < 0 && calendarDays < 0) {
      return {
        hasDate: true,
        daysLeft: calendarDays,
        hoursLeft: 0,
        isToday: false,
        isPast: true,
        urgency: 'past',
        countdownLabel: 'Examen finalizado'
      };
    }

    if (calendarDays === 0) {
      const hrs = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60)));
      return {
        hasDate: true,
        daysLeft: 0,
        hoursLeft: hrs,
        isToday: true,
        isPast: false,
        urgency: 'critical',
        countdownLabel: hrs > 0 ? `HOY (${hrs}h restantes)` : 'HOY EN CURSO'
      };
    }

    const totalHours = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60)));
    let urgency = 'optimal';
    if (calendarDays <= 7) urgency = 'critical';
    else if (calendarDays <= 21) urgency = 'warning';

    const label = calendarDays === 1
      ? `Mañana (${totalHours}h)`
      : `Faltan ${calendarDays} días`;

    return {
      hasDate: true,
      daysLeft: calendarDays,
      hoursLeft: totalHours,
      isToday: false,
      isPast: false,
      urgency,
      countdownLabel: label
    };
  };

  const calculatePassProbability = (subj) => {
    const totalTopics = Array.isArray(subj.topics) && subj.topics.length > 0
      ? subj.topics.length
      : Math.max(1, Number(subj.totalTopics) || 1);
    const completedTopics = Array.isArray(subj.topics) && subj.topics.length > 0
      ? subj.topics.filter((t) => t.completed).length
      : Math.min(totalTopics, Math.max(0, Number(subj.completedTopics) || 0));
    const remainingTopics = Math.max(0, totalTopics - completedTopics);
    const studyMinutes = Math.max(0, Number(subj.studiedMinutes) || 0);
    const pecScore = subj.pecScore !== null && subj.pecScore !== undefined && subj.pecScore !== ''
      ? Number(subj.pecScore)
      : null;
    const targetGrade = Number(subj.targetGrade) || 5;

    const countdown = getExamCountdown(subj.examDate, subj.examTime);
    const effectiveDays = countdown.hasDate
      ? Math.max(1, countdown.daysLeft)
      : 30;

    // 1. Cobertura del Temario (Peso: 50 puntos)
    const coverageRatio = completedTopics / totalTopics;
    const coveragePoints = coverageRatio * 50;

    // 2. Ritmo vs Tiempo Restante (Peso: 25 puntos)
    const topicsPerDay = remainingTopics / effectiveDays;
    let pacePoints = 25;
    if (remainingTopics === 0) {
      pacePoints = 25;
    } else if (countdown.isPast) {
      pacePoints = coverageRatio * 15;
    } else if (topicsPerDay <= 0.4) {
      pacePoints = 24;
    } else if (topicsPerDay <= 0.8) {
      pacePoints = 20;
    } else if (topicsPerDay <= 1.2) {
      pacePoints = 14;
    } else if (topicsPerDay <= 1.8) {
      pacePoints = 8;
    } else {
      pacePoints = 3;
    }

    // 3. Horas de Estudio Profundo Acumuladas (Peso: 15 puntos)
    const benchmarkMinutes = totalTopics * 50;
    const studyRatio = Math.min(1.2, studyMinutes / Math.max(1, benchmarkMinutes));
    const studyPoints = Math.min(15, studyRatio * 15);

    // 4. Colchón de Evaluación Continua / PEC (Peso: 10 puntos)
    let pecPoints = 5;
    if (pecScore !== null && !isNaN(pecScore)) {
      if (pecScore >= 8) pecPoints = 10;
      else if (pecScore >= 6.5) pecPoints = 8;
      else if (pecScore >= 5) pecPoints = 6;
      else pecPoints = 2;
    }

    const targetDifficultyPenalty = targetGrade > 7 ? (targetGrade - 7) * 2.5 : 0;
    const rawScore = coveragePoints + pacePoints + studyPoints + pecPoints - targetDifficultyPenalty;
    const probability = Math.min(99, Math.max(4, Math.round(rawScore)));

    const minsPerDay = remainingTopics > 0
      ? Math.min(360, Math.max(20, Math.round((remainingTopics * 50) / effectiveDays)))
      : (countdown.hasDate && !countdown.isPast ? 25 : 0);

    let statusLabel = 'Favorable';
    let colorClass = 'text-emerald-400';
    let barColor = 'bg-emerald-500';
    let badgeClass = 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';

    if (probability >= 80) {
      statusLabel = 'Muy Alta';
      colorClass = 'text-emerald-400';
      barColor = 'bg-emerald-500';
      badgeClass = 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    } else if (probability >= 60) {
      statusLabel = 'Favorable';
      colorClass = 'text-sky-400';
      barColor = 'bg-sky-500';
      badgeClass = 'bg-sky-500/15 text-sky-300 border-sky-500/30';
    } else if (probability >= 40) {
      statusLabel = 'En Riesgo';
      colorClass = 'text-amber-400';
      barColor = 'bg-amber-500';
      badgeClass = 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    } else {
      statusLabel = 'Crítica';
      colorClass = 'text-rose-400';
      barColor = 'bg-rose-500';
      badgeClass = 'bg-rose-500/15 text-rose-300 border-rose-500/30';
    }

    let nextBestAction = 'Mantén sesiones cortas de Active Recall para blindar la memoria a largo plazo.';
    if (remainingTopics > 0) {
      const stepTopics = Math.min(remainingTopics, Math.max(1, Math.ceil(remainingTopics * 0.2)));
      const simulatedCoverage = ((completedTopics + stepTopics) / totalTopics) * 50;
      const gain = Math.max(3, Math.round(simulatedCoverage - coveragePoints));
      const boosted = Math.min(99, probability + gain);
      nextBestAction = `Completa ${stepTopics} ${stepTopics === 1 ? 'tema pendiente' : 'temas pendientes'} para elevar tu probabilidad al ~${boosted}%.`;
    } else if (studyMinutes < benchmarkMinutes * 0.7) {
      nextBestAction = 'Temario cubierto: suma 2 bloques Pomodoro de simulacro de examen para consolidar.';
    }

    return {
      probability,
      statusLabel,
      colorClass,
      barColor,
      badgeClass,
      totalTopics,
      completedTopics,
      remainingTopics,
      topicsPerDay: topicsPerDay.toFixed(1),
      minsPerDay,
      breakdown: {
        coverage: Math.round(coveragePoints),
        pace: Math.round(pacePoints),
        study: Math.round(studyPoints),
        pec: Math.round(pecPoints)
      },
      nextBestAction,
      ...countdown
    };
  };

  const upcomingExamsSummary = useMemo(() => {
    return subjects
      .filter((s) => s.examDate)
      .map((s) => ({ subject: s, metrics: calculatePassProbability(s) }))
      .filter((item) => !item.metrics.isPast)
      .sort((a, b) => (a.metrics.daysLeft ?? 999) - (b.metrics.daysLeft ?? 999));
  }, [subjects]);

  const filteredDisorders = useMemo(() => {
    const q = clinicalSearch.toLowerCase().trim();
    return CLINICAL_DISORDERS.filter((item) => {
      const matchesCat =
        clinicalCategoryFilter === 'ALL' || item.category === clinicalCategoryFilter;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.dsm5Code.toLowerCase().includes(q) ||
        item.cie11Code.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.coreCriteria.some((c) => c.toLowerCase().includes(q))
      );
    });
  }, [clinicalSearch, clinicalCategoryFilter]);

  const filteredDrugs = useMemo(() => {
    const q = clinicalSearch.toLowerCase().trim();
    return PSYCHOPHARMACOLOGY_DB.filter((item) => {
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.family.toLowerCase().includes(q) ||
        item.mechanism.toLowerCase().includes(q) ||
        item.indications.toLowerCase().includes(q)
      );
    });
  }, [clinicalSearch]);

  // ==========================================================================
  // PANTALLA DE BLOQUEO POR PIN Y SELECTOR DE PERFIL PRIVADO
  // ==========================================================================
  if (isLocked) {
    const currentAccount = usersList.find((u) => u.id === activeUserId);
    return (
      <div className="min-h-screen bg-[#0B1120] text-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-[#111827] border border-slate-800 rounded-xl p-7 shadow-2xl space-y-6">
          <div className="flex flex-col items-center text-center space-y-2">
            <div className="w-12 h-12 rounded-xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center text-teal-400">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="text-lg font-bold tracking-wide text-white">
              BÓVEDA PRIVADA PROTEGIDA
            </h1>
            <p className="text-xs text-slate-400">
              Perfil activo: <strong className="text-white">{currentAccount?.name || profile.fullName || 'Usuario'}</strong>
              <br />
              Introduce tu PIN de 4 dígitos para desbloquear.
            </p>
          </div>

          <form onSubmit={handleUnlockScreen} className="space-y-4">
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              autoFocus
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
              placeholder="••••"
              className="w-full text-center text-2xl tracking-[0.75em] font-bold bg-[#0B1120] border border-slate-700 focus:border-teal-400 rounded-lg py-3 text-white outline-none"
            />
            {pinError && (
              <p className="text-xs text-rose-400 text-center font-medium">{pinError}</p>
            )}
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-bold text-sm transition-colors cursor-pointer"
            >
              Desbloquear Mi Sesión
            </button>
          </form>

          {usersList.length > 1 && (
            <div className="pt-4 border-t border-slate-800 space-y-2">
              <p className="text-[11px] text-slate-400 text-center">
                ¿Otro usuario en este dispositivo?
              </p>
              <div className="flex flex-wrap justify-center gap-1.5">
                {usersList
                  .filter((u) => u.id !== activeUserId)
                  .map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => loadVaultForUser(u.id)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 font-medium cursor-pointer"
                    >
                      Entrar como {u.name}
                    </button>
                  ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  const activeProtocolObj = STUDY_PROTOCOLS[timerProtocol] || STUDY_PROTOCOLS.pomodoro;

  // ==========================================================================
  // INTERFAZ PRINCIPAL (LIMPIA, ENERGÉTICA Y PARSIMONIOSA)
  // ==========================================================================
  return (
    <div
      className={`min-h-screen flex flex-col transition-colors duration-300 ${
        isLight
          ? 'bg-gradient-to-br from-[#F6F8FB] via-[#F2F6FA] to-[#EBF1F6] text-slate-800'
          : 'bg-[#0B1220] text-slate-100'
      }`}
    >
      {/* MODAL INSTALACIÓN EN MÓVIL Y COMPARTIR CON AMIGOS */}
      {installModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`w-full max-w-lg rounded-2xl border shadow-2xl overflow-hidden flex flex-col ${
              isLight
                ? 'bg-white border-slate-200 text-slate-800'
                : 'bg-slate-900 border-slate-800 text-slate-100'
            }`}
          >
            <div
              className={`px-5 py-4 border-b flex items-center justify-between ${
                isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/60 border-slate-800'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-teal-600 flex items-center justify-center text-white">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold">Instalar en Móvil y Compartir con Amigos</h3>
                  <p className="text-[11px] text-slate-500">
                    100% privada · Cada persona tiene su propia bóveda aislada en su dispositivo
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInstallModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs leading-relaxed">
              {deferredInstallPrompt && (
                <div className="p-3.5 rounded-xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-teal-600">Instalación directa disponible</div>
                    <div className="text-[11px] opacity-80">Añade PSIC-OPS como aplicación en tu móvil.</div>
                  </div>
                  <button
                    type="button"
                    onClick={triggerNativePwaInstall}
                    className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-bold cursor-pointer shrink-0"
                  >
                    Instalar Ahora
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div
                  className={`p-3.5 rounded-xl border space-y-1.5 ${
                    isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/60 border-slate-800'
                  }`}
                >
                  <div className="font-bold text-emerald-600">Android (Google Chrome)</div>
                  <ol className="list-decimal pl-4 space-y-1 text-[11px] opacity-90">
                    <li>Abre esta app en <strong>Chrome</strong> en tu móvil.</li>
                    <li>Pulsa el menú superior derecho (<strong>⋮</strong>).</li>
                    <li>Toca <strong>"Instalar aplicación"</strong> o <strong>"Añadir a pantalla de inicio"</strong>.</li>
                  </ol>
                </div>

                <div
                  className={`p-3.5 rounded-xl border space-y-1.5 ${
                    isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/60 border-slate-800'
                  }`}
                >
                  <div className="font-bold text-sky-600">iPhone / iPad (Safari)</div>
                  <ol className="list-decimal pl-4 space-y-1 text-[11px] opacity-90">
                    <li>Abre esta app en <strong>Safari</strong>.</li>
                    <li>Pulsa el botón inferior de <strong>Compartir</strong> (cuadrado con flecha).</li>
                    <li>Selecciona <strong>"Añadir a pantalla de inicio"</strong>.</li>
                  </ol>
                </div>
              </div>

              <div
                className={`p-3.5 rounded-xl border space-y-2.5 ${
                  isLight ? 'bg-amber-50/70 border-amber-200' : 'bg-slate-950/80 border-slate-800'
                }`}
              >
                <div className="font-bold flex items-center gap-1.5 text-amber-700">
                  <Users className="w-4 h-4" />
                  ¿Cómo la instalan tus amigos manteniendo privacidad total?
                </div>
                <p className="text-[11px] opacity-90">
                  Cuando envías el enlace de esta app a un amigo y la instala en su teléfono, <strong>todos sus datos se guardan exclusivamente en la memoria privada de su propio móvil</strong>. Nunca se mezclan ni se suben a servidores compartidos. Si dos amigos comparten un mismo teléfono o tablet, pueden crear perfiles separados con PIN propio en <strong>Perfil & Seguridad</strong>.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={copyShareUrlToClipboard}
                    className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copiar Enlace para Amigos
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setInstallModalOpen(false);
                      setActiveTab('seguridad');
                    }}
                    className="px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    Gestionar Perfiles y PIN
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL FLOTANTE: ASISTENTE DE VOZ EN TIEMPO REAL (GEMINI LIVE) */}
      {voiceModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`w-full max-w-lg rounded-2xl border shadow-2xl overflow-hidden flex flex-col ${
              isLight
                ? 'bg-white border-slate-200 text-slate-800'
                : 'bg-slate-900 border-slate-800 text-slate-100'
            }`}
          >
            <div
              className={`px-5 py-4 border-b flex items-center justify-between ${
                isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/60 border-slate-800'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-teal-500 to-emerald-500 flex items-center justify-center text-white shadow-sm">
                  <Radio className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold">Copiloto de Voz Gemini</h3>
                  <p className="text-[11px] text-slate-500">
                    Conversación hablada · Repaso oral y consulta de agenda
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setVoiceMutedOutput((m) => !m)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                    voiceMutedOutput
                      ? 'bg-rose-500/15 border-rose-500/30 text-rose-500'
                      : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-600'
                  }`}
                  title="Activar o silenciar voz de respuesta"
                >
                  {voiceMutedOutput ? 'Audio Silenciado' : 'Voz Activa'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopLiveVoiceSession();
                    setVoiceModalOpen(false);
                  }}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-5 flex flex-col items-center text-center space-y-3.5">
              <div className="relative flex items-center justify-center">
                {(voiceStatus === 'listening' || voiceStatus === 'speaking') && (
                  <span
                    className={`absolute w-24 h-24 rounded-full animate-ping opacity-25 ${
                      voiceStatus === 'speaking' ? 'bg-emerald-400' : 'bg-amber-400'
                    }`}
                  />
                )}
                <button
                  type="button"
                  onClick={() =>
                    voiceStatus === 'idle' || voiceStatus === 'error'
                      ? startLiveVoiceSession()
                      : stopLiveVoiceSession()
                  }
                  className={`relative w-18 h-18 p-5 rounded-full flex items-center justify-center text-white shadow-lg transition-transform active:scale-95 cursor-pointer ${
                    voiceStatus === 'speaking'
                      ? 'bg-gradient-to-tr from-emerald-500 to-teal-400'
                      : voiceStatus === 'listening'
                      ? 'bg-gradient-to-tr from-amber-500 to-orange-500'
                      : voiceStatus === 'connecting'
                      ? 'bg-sky-500'
                      : 'bg-slate-800 hover:bg-slate-700'
                  }`}
                >
                  {voiceStatus === 'idle' || voiceStatus === 'error' ? (
                    <Mic className="w-7 h-7" />
                  ) : (
                    <MicOff className="w-7 h-7" />
                  )}
                </button>
              </div>

              <div className="space-y-1">
                <div className="text-xs font-bold uppercase tracking-wider text-teal-600">
                  {voiceStatus === 'idle' && 'Pulsa el micrófono para hablar con Gemini'}
                  {voiceStatus === 'connecting' && 'Procesando consulta con Gemini...'}
                  {voiceStatus === 'listening' && 'Escuchando... habla con naturalidad'}
                  {voiceStatus === 'speaking' && 'Gemini respondiendo por voz...'}
                  {voiceStatus === 'error' && 'Micrófono no activo · Usa texto abajo o reintenta'}
                </div>
                {voiceErrorDetail ? (
                  <p className="text-[11px] text-rose-500 font-medium px-2">
                    {voiceErrorDetail}
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-500">
                    Prueba decir: <em>"Repasemos criterios del TEPT complejo"</em> o <em>"¿Cómo llevo mis exámenes?"</em>
                  </p>
                )}
              </div>

              <div
                className={`w-full h-44 overflow-y-auto rounded-xl border p-3.5 text-left space-y-2.5 text-xs ${
                  isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/70 border-slate-800'
                }`}
              >
                {voiceTranscripts.length === 0 && !liveUserDraft && !liveModelDraft ? (
                  <p className="text-slate-400 text-center py-10">
                    La transcripción de tu conversación aparecerá aquí. También puedes probar el audio pulsando "Probar Voz".
                  </p>
                ) : (
                  <>
                    {voiceTranscripts.map((t, i) => (
                      <div
                        key={i}
                        className={`p-2.5 rounded-lg ${
                          t.role === 'user'
                            ? isLight
                              ? 'bg-amber-50 border border-amber-200/80 text-slate-800 ml-6'
                              : 'bg-amber-500/15 border border-amber-500/30 text-amber-100 ml-6'
                            : isLight
                            ? 'bg-white border border-slate-200 text-slate-700 mr-6 shadow-xs'
                            : 'bg-slate-800/90 text-slate-200 mr-6'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-0.5">
                          <span className="text-[10px] font-bold uppercase opacity-60">
                            {t.role === 'user' ? 'Tú' : 'Gemini'}
                          </span>
                          {t.role === 'model' && (
                            <button
                              type="button"
                              onClick={() => speakTextAloud(t.text)}
                              className="text-[10px] text-teal-600 hover:underline font-semibold cursor-pointer"
                            >
                              Repetir audio
                            </button>
                          )}
                        </div>
                        {t.text}
                      </div>
                    ))}
                    {liveUserDraft && (
                      <div className="p-2 rounded-lg bg-amber-500/10 text-amber-600 italic ml-6">
                        Tú: {liveUserDraft}...
                      </div>
                    )}
                    {liveModelDraft && (
                      <div className="p-2 rounded-lg bg-teal-500/10 text-teal-600 italic mr-6">
                        Gemini: {liveModelDraft}...
                      </div>
                    )}
                  </>
                )}
              </div>

              <form onSubmit={handleSendVoiceTextFallback} className="w-full flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Escribe aquí si tu navegador bloquea el micrófono..."
                  value={voiceTextFallback}
                  onChange={(e) => setVoiceTextFallback(e.target.value)}
                  className={`flex-1 rounded-lg border px-3 py-2 text-xs outline-none ${
                    isLight
                      ? 'bg-slate-50 border-slate-300 text-slate-800 focus:border-teal-600'
                      : 'bg-slate-950 border-slate-700 text-white focus:border-teal-400'
                  }`}
                />
                <button
                  type="submit"
                  className="px-3 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  Enviar
                </button>
                <button
                  type="button"
                  onClick={() =>
                    speakTextAloud('Canal de voz de Psic Ops operativo. ¿Qué asignatura quieres repasar hoy?')
                  }
                  className={`px-2.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer shrink-0 ${
                    isLight
                      ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700'
                      : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
                  }`}
                  title="Comprobar salida de audio del dispositivo"
                >
                  Probar Voz
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* BANNER EMERGENTE DE RECORDATORIO */}
      {activeReminderBanner && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md bg-slate-900 border-2 border-amber-400 rounded-xl p-4 shadow-2xl flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-amber-500/20 text-amber-400 mt-0.5">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-bold text-amber-400 uppercase tracking-wider">
                Recordatorio Táctico · {activeReminderBanner.time}h
              </div>
              <div className="text-sm font-bold text-white mt-0.5">
                {activeReminderBanner.title}
              </div>
              <div className="flex items-center gap-2 mt-2.5">
                <button
                  onClick={() => snoozeReminder(activeReminderBanner.id)}
                  className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-amber-300 font-semibold cursor-pointer"
                >
                  Posponer +10m
                </button>
                <button
                  onClick={() => setActiveReminderBanner(null)}
                  className="px-2.5 py-1 rounded bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  Entendido
                </button>
              </div>
            </div>
          </div>
          <button
            onClick={() => setActiveReminderBanner(null)}
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* NOTIFICACIÓN DISCRETA */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50">
          <div
            className={`px-4 py-2.5 rounded-lg border shadow-xl text-xs font-medium flex items-center gap-2 ${
              toast.type === 'error'
                ? 'bg-rose-950/95 border-rose-500/50 text-rose-200'
                : 'bg-slate-900/95 border-emerald-500/50 text-emerald-200'
            }`}
          >
            {toast.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <Check className="w-4 h-4" />}
            <span>{toast.text}</span>
          </div>
        </div>
      )}

      {/* CABECERA COMPACTA Y PARSIMONIOSA */}
      <header
        className={`sticky top-0 z-30 backdrop-blur border-b transition-colors ${
          isLight
            ? 'bg-white/90 border-slate-200/90 shadow-xs'
            : 'bg-[#0F172A]/95 border-slate-800'
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* IDENTIDAD */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-600 to-emerald-600 flex items-center justify-center text-white font-black text-base shadow-sm">
              Ψ
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className={`font-bold tracking-tight text-base ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  PSIC-OPS
                </span>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                    isLight
                      ? 'bg-teal-50 text-teal-700 border-teal-200'
                      : 'bg-teal-500/15 text-teal-300 border-teal-500/30'
                  }`}
                >
                  Psicología
                </span>
              </div>
              <p className={`text-[11px] hidden sm:block ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                {profile.fullName ? `${profile.fullName} · ` : ''}
                {profile.university}
              </p>
            </div>
          </div>

          {/* ESTADO RÁPIDO + INSTALAR MÓVIL + ASISTENTE VOZ + TEMA + BLOQUEO */}
          <div className="flex items-center gap-2">
            <div
              className={`hidden lg:flex items-center gap-3 text-xs px-3 py-1.5 rounded-xl border ${
                isLight
                  ? 'bg-slate-50 border-slate-200 text-slate-600'
                  : 'bg-slate-900/90 border-slate-800 text-slate-300'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-emerald-500" />
                <strong className={isLight ? 'text-slate-900' : 'text-white'}>Local Privado</strong>
              </span>
              <span className="opacity-30">|</span>
              <span className="flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-teal-500" />
                Hoy: <strong className={isLight ? 'text-slate-900' : 'text-white'}>{todayStats.done}/{todayStats.total}</strong>
              </span>
            </div>

            <button
              type="button"
              onClick={() => setInstallModalOpen(true)}
              className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                isLight
                  ? 'bg-slate-100 hover:bg-slate-200/70 border-slate-200 text-slate-700'
                  : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
              }`}
              title="Instalar en tu móvil o compartir con amigos"
            >
              <Smartphone className="w-3.5 h-3.5 text-teal-500" />
              <span className="hidden sm:inline">Instalar App</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setVoiceModalOpen(true);
                if (voiceStatus === 'idle') startLiveVoiceSession();
              }}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
              title="Hablar con el Asistente de Voz Gemini"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>Voz IA</span>
            </button>

            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
              className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                isLight
                  ? 'bg-slate-100 hover:bg-slate-200/70 border-slate-200 text-slate-700'
                  : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-amber-300'
              }`}
              title={isLight ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro luminoso'}
            >
              {isLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            {notificationPermission !== 'granted' && (
              <button
                onClick={requestBrowserNotifications}
                className={`px-2.5 py-1.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                  isLight
                    ? 'bg-slate-100 hover:bg-slate-200/70 border-slate-200 text-slate-700'
                    : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-emerald-300'
                }`}
                title="Activar alertas del navegador"
              >
                <Bell className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Alertas</span>
              </button>
            )}

            {profile.pinHash && (
              <button
                onClick={() => setIsLocked(true)}
                className={`px-2.5 py-1.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                  isLight
                    ? 'bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-800'
                    : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-amber-300'
                }`}
                title="Bloquear pantalla con PIN"
              >
                <Lock className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* NAVEGACIÓN DE 5 PESTAÑAS CLARAS */}
        <nav className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto">
          {[
            { id: 'agenda', label: 'Agenda & Operaciones', icon: Calendar },
            { id: 'estudio', label: 'Asignaturas & Estudio', icon: BookOpen },
            { id: 'clinica', label: 'Clínica & Vademécum', icon: Stethoscope },
            { id: 'ia', label: 'Asistente IA (Gemini)', icon: Sparkles },
            { id: 'seguridad', label: 'Perfil & Seguridad', icon: Shield }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-3 text-xs sm:text-sm font-semibold flex items-center gap-2 border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? isLight
                      ? 'border-teal-600 text-teal-700'
                      : 'border-amber-400 text-amber-400'
                    : isLight
                    ? 'border-transparent text-slate-500 hover:text-slate-900'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* ESTILOS DE ADAPTACIÓN ARMÓNICA PARA MODO CLARO */}
      {isLight && (
        <style>{`
          .psic-light-theme .bg-\\[\\#1E293B\\],
          .psic-light-theme .bg-\\[\\#1E293B\\]\\/80,
          .psic-light-theme .bg-\\[\\#1E293B\\]\\/85,
          .psic-light-theme .bg-\\[\\#1E293B\\]\\/70,
          .psic-light-theme .bg-\\[\\#1E293B\\]\\/60 {
            background-color: #ffffff !important;
            box-shadow: 0 2px 10px -2px rgba(15, 23, 42, 0.05);
          }
          .psic-light-theme .bg-\\[\\#1E293B\\]\\/40 {
            background-color: rgba(255, 255, 255, 0.7) !important;
          }
          .psic-light-theme .bg-slate-950,
          .psic-light-theme .bg-slate-950\\/80,
          .psic-light-theme .bg-slate-900,
          .psic-light-theme .bg-slate-900\\/90,
          .psic-light-theme .bg-slate-900\\/80,
          .psic-light-theme .bg-slate-900\\/70,
          .psic-light-theme .bg-slate-900\\/50 {
            background-color: #f8fafc !important;
          }
          .psic-light-theme .border-slate-800,
          .psic-light-theme .border-slate-800\\/80,
          .psic-light-theme .border-slate-700,
          .psic-light-theme .border-slate-700\\/80 {
            border-color: #e2e8f0 !important;
          }
          .psic-light-theme .text-white {
            color: #0f172a !important;
          }
          .psic-light-theme .text-slate-100,
          .psic-light-theme .text-slate-200 {
            color: #1e293b !important;
          }
          .psic-light-theme .text-slate-300 {
            color: #334155 !important;
          }
          .psic-light-theme .text-slate-400 {
            color: #64748b !important;
          }
          .psic-light-theme .text-amber-400,
          .psic-light-theme .text-amber-300 {
            color: #0f766e !important;
          }
          .psic-light-theme .text-emerald-300,
          .psic-light-theme .text-emerald-400 {
            color: #047857 !important;
          }
          .psic-light-theme .text-sky-300,
          .psic-light-theme .text-sky-400 {
            color: #0369a1 !important;
          }
          .psic-light-theme .text-rose-300,
          .psic-light-theme .text-rose-400 {
            color: #be123c !important;
          }
          .psic-light-theme .bg-emerald-950\\/25,
          .psic-light-theme .bg-emerald-950\\/20 {
            background-color: #ecfdf5 !important;
          }
          .psic-light-theme .bg-sky-950\\/25 {
            background-color: #f0f9ff !important;
          }
          .psic-light-theme .bg-rose-950\\/25,
          .psic-light-theme .bg-rose-950\\/15 {
            background-color: #fff1f2 !important;
          }
          .psic-light-theme .text-emerald-100,
          .psic-light-theme .text-emerald-200 {
            color: #065f46 !important;
          }
          .psic-light-theme .text-sky-100 {
            color: #075985 !important;
          }
          .psic-light-theme .text-rose-200 {
            color: #9f1239 !important;
          }
          .psic-light-theme .text-amber-200 {
            color: #92400e !important;
          }
          .psic-light-theme button.bg-amber-500,
          .psic-light-theme button.bg-emerald-500,
          .psic-light-theme button.bg-sky-500 {
            color: #ffffff !important;
          }
          .psic-light-theme button.bg-amber-500 {
            background-color: #0d9488 !important;
          }
          .psic-light-theme button.bg-amber-500:hover {
            background-color: #0f766e !important;
          }
        `}</style>
      )}

      {/* CONTENIDO PRINCIPAL */}
      <main className={`flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 ${isLight ? 'psic-light-theme' : ''}`}>
        {loading ? (
          <div className="py-20 text-center text-sm text-slate-400">
            Cargando entorno seguro...
          </div>
        ) : (
          <>
            {/* ================================================================
                VISTA 1: AGENDA & OPERACIONES
               ================================================================ */}
            {activeTab === 'agenda' && (
              <div className="space-y-5">
                {upcomingExamsSummary.length > 0 && (
                  <div className="bg-[#1E293B]/70 border border-slate-800 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
                      <Calendar className="w-4 h-4" />
                      <span>PRÓXIMOS EXÁMENES:</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 flex-1">
                      {upcomingExamsSummary.slice(0, 3).map(({ subject, metrics }) => (
                        <button
                          key={subject.id}
                          onClick={() => setActiveTab('estudio')}
                          className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-xs flex items-center gap-2 transition-colors cursor-pointer"
                        >
                          <span className="font-semibold text-white">{subject.name}</span>
                          <span
                            className={`font-mono font-bold px-1.5 py-0.5 rounded text-[11px] ${
                              metrics.urgency === 'critical'
                                ? 'bg-rose-500/20 text-rose-300'
                                : metrics.urgency === 'warning'
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-emerald-500/20 text-emerald-300'
                            }`}
                          >
                            {metrics.countdownLabel}
                          </span>
                          <span className={`font-bold ${metrics.colorClass}`}>
                            {metrics.probability}% aprob.
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 bg-[#1E293B]/60 border border-slate-800 p-4 rounded-xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => setDateFilter(getTodayStr())}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        dateFilter === getTodayStr()
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      Hoy
                    </button>
                    <button
                      onClick={() => setDateFilter(getTomorrowStr())}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        dateFilter === getTomorrowStr()
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      Mañana
                    </button>
                    <button
                      onClick={() => setDateFilter('ALL')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        dateFilter === 'ALL'
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      Todo
                    </button>
                    <input
                      type="date"
                      value={dateFilter === 'ALL' ? '' : dateFilter}
                      onChange={(e) => setDateFilter(e.target.value || 'ALL')}
                      className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:border-amber-400 outline-none"
                    />
                  </div>

                  <button
                    onClick={openNewTaskModal}
                    className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                  >
                    <Plus className="w-4 h-4" />
                    Nueva Actividad
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setCategoryFilter('ALL')}
                    className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                      categoryFilter === 'ALL'
                        ? 'bg-slate-700 border-slate-500 text-white'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Todas las áreas
                  </button>
                  {Object.keys(CATEGORIES).map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                        categoryFilter === cat
                          ? CATEGORIES[cat].badge
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {showTaskForm && (
                  <form
                    onSubmit={handleSaveTask}
                    className="bg-[#1E293B] border border-amber-500/40 rounded-xl p-5 space-y-4 shadow-xl"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-amber-400">
                        {editingTaskId ? 'Editar Actividad' : 'Programar Nueva Actividad'}
                      </h3>
                      <button
                        type="button"
                        onClick={() => setShowTaskForm(false)}
                        className="text-slate-400 hover:text-white cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Fecha</label>
                        <input
                          type="date"
                          required
                          value={taskForm.date}
                          onChange={(e) => setTaskForm({ ...taskForm, date: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-amber-400 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Inicio</label>
                        <input
                          type="time"
                          required
                          value={taskForm.startTime}
                          onChange={(e) => setTaskForm({ ...taskForm, startTime: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-amber-400 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Fin</label>
                        <input
                          type="time"
                          required
                          value={taskForm.endTime}
                          onChange={(e) => setTaskForm({ ...taskForm, endTime: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-amber-400 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Área</label>
                        <select
                          value={taskForm.category}
                          onChange={(e) => setTaskForm({ ...taskForm, category: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-amber-400 outline-none"
                        >
                          {Object.keys(CATEGORIES).map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] text-slate-400 mb-1">Título de la actividad</label>
                        <input
                          type="text"
                          required
                          placeholder="Ej. Estudio Tema 3 Psicología Fisiológica"
                          value={taskForm.title}
                          onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-amber-400 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Prioridad</label>
                        <select
                          value={taskForm.priority}
                          onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-amber-400 outline-none"
                        >
                          {Object.entries(PRIORITIES).map(([k, v]) => (
                            <option key={k} value={k}>{v.label}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">
                          Vincular asignatura (opcional)
                        </label>
                        <select
                          value={taskForm.subjectId}
                          onChange={(e) => setTaskForm({ ...taskForm, subjectId: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-amber-400 outline-none"
                        >
                          <option value="">-- Ninguna --</option>
                          {subjects.map((s) => (
                            <option key={s.id} value={s.id}>{s.name}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Recordatorio</label>
                        <select
                          value={taskForm.reminderMinutes}
                          onChange={(e) => setTaskForm({ ...taskForm, reminderMinutes: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-amber-400 outline-none"
                        >
                          <option value="none">Sin recordatorio</option>
                          <option value="0">A la hora exacta</option>
                          <option value="5">5 min antes</option>
                          <option value="15">15 min antes</option>
                          <option value="30">30 min antes</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Notas / Objetivo concreto</label>
                        <input
                          type="text"
                          placeholder="Ej. Subrayar y hacer esquema de 1 página"
                          value={taskForm.notes}
                          onChange={(e) => setTaskForm({ ...taskForm, notes: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-amber-400 outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setShowTaskForm(false)}
                        className="px-3.5 py-2 rounded-lg text-xs text-slate-400 hover:text-white cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
                      >
                        Guardar en Agenda
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-2.5">
                  {filteredTasks.length === 0 ? (
                    <div className="bg-[#1E293B]/40 border border-dashed border-slate-800 rounded-xl p-10 text-center space-y-2">
                      <p className="text-sm font-medium text-slate-300">
                        No hay actividades programadas para este filtro.
                      </p>
                      <p className="text-xs text-slate-400">
                        Añade una actividad manualmente o pídele al Asistente IA que organice tu jornada.
                      </p>
                    </div>
                  ) : (
                    filteredTasks.map((task) => {
                      const catStyle = CATEGORIES[task.category] || CATEGORIES.Estudio;
                      const prioStyle = PRIORITIES[task.priority] || PRIORITIES.Bravo;
                      const linkedSubj = subjects.find((s) => s.id === task.subjectId);

                      return (
                        <div
                          key={task.id}
                          className={`p-4 rounded-xl border transition-all flex items-start justify-between gap-4 ${
                            task.completed
                              ? 'bg-slate-900/50 border-slate-800/80 opacity-60'
                              : 'bg-[#1E293B]/80 border-slate-800 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-start gap-3.5">
                            <button
                              onClick={() => toggleTaskCompleted(task)}
                              className="mt-0.5 text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer"
                            >
                              {task.completed ? (
                                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                              ) : (
                                <Circle className="w-5 h-5" />
                              )}
                            </button>

                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                <span className="font-mono font-bold text-amber-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                                  {dateFilter === 'ALL' ? `${task.date} · ` : ''}
                                  {task.startTime} - {task.endTime}
                                </span>
                                <span className={`px-2 py-0.5 rounded border font-medium ${catStyle.badge}`}>
                                  {task.category}
                                </span>
                                <span className={`px-2 py-0.5 rounded border font-semibold ${prioStyle.badge}`}>
                                  {prioStyle.short}
                                </span>
                                {linkedSubj && (
                                  <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                                    {linkedSubj.name}
                                  </span>
                                )}
                                {task.reminderMinutes && task.reminderMinutes !== 'none' && (
                                  <span className="px-2 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800 flex items-center gap-1">
                                    <Bell className="w-3 h-3 text-amber-400" />
                                    {task.reminderMinutes === '0' ? 'Hora exacta' : `-${task.reminderMinutes}m`}
                                  </span>
                                )}
                              </div>

                              <h4
                                className={`text-sm font-semibold ${
                                  task.completed ? 'line-through text-slate-500' : 'text-white'
                                }`}
                              >
                                {task.title}
                              </h4>

                              {task.notes && (
                                <p className="text-xs text-slate-400">{task.notes}</p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() => openEditTask(task)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-slate-800 transition-colors cursor-pointer"
                              title="Editar"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => deleteTask(task.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors cursor-pointer"
                              title="Eliminar"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* ================================================================
                VISTA 2: ASIGNATURAS & ESTUDIO (GESTOR ACADÉMICO + CRONÓMETRO PSICOLÓGICO)
               ================================================================ */}
            {activeTab === 'estudio' && (
              <div className="space-y-6">
                {upcomingExamsSummary.length > 0 && (
                  <div className="bg-[#1E293B]/85 border border-slate-800 rounded-xl p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Target className="w-4 h-4 text-amber-400" />
                        <h2 className="text-sm font-bold text-white uppercase tracking-wide">
                          Radar de Exámenes y Probabilidad de Aprobar
                        </h2>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        Ordenado por cercanía del examen
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {upcomingExamsSummary.map(({ subject, metrics }) => {
                        const urgencyBorder =
                          metrics.urgency === 'critical'
                            ? 'border-rose-500/40 bg-rose-950/15'
                            : metrics.urgency === 'warning'
                            ? 'border-amber-500/40 bg-amber-950/10'
                            : 'border-emerald-500/30 bg-slate-900/70';

                        const urgencyBadge =
                          metrics.urgency === 'critical'
                            ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                            : metrics.urgency === 'warning'
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                            : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';

                        return (
                          <div
                            key={subject.id}
                            className={`rounded-xl border p-3.5 flex flex-col justify-between space-y-2.5 ${urgencyBorder}`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="text-xs font-bold text-white line-clamp-1">
                                  {subject.name}
                                </div>
                                <div className="text-[11px] text-slate-400 mt-0.5">
                                  {subject.examDate} · {subject.examTime || '09:00'}h
                                  {subject.examLocation ? ` · ${subject.examLocation}` : ''}
                                </div>
                              </div>
                              <span className={`px-2 py-0.5 rounded border text-[11px] font-bold shrink-0 ${urgencyBadge}`}>
                                {metrics.countdownLabel}
                              </span>
                            </div>

                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-xs">
                                <span className="text-slate-400">Probabilidad de aprobar:</span>
                                <span className={`font-extrabold ${metrics.colorClass}`}>
                                  {metrics.probability}% ({metrics.statusLabel})
                                </span>
                              </div>
                              <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden">
                                <div
                                  className={`h-full transition-all duration-300 ${metrics.barColor}`}
                                  style={{ width: `${metrics.probability}%` }}
                                />
                              </div>
                            </div>

                            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-0.5">
                              <span>
                                Temas: <strong className="text-slate-200">{metrics.completedTopics}/{metrics.totalTopics}</strong>
                              </span>
                              <span>
                                Meta: <strong className="text-amber-300">{metrics.topicsPerDay} temas/día</strong>
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-8 space-y-4">
                    <div className="flex items-center justify-between bg-[#1E293B]/60 border border-slate-800 p-4 rounded-xl">
                      <div>
                        <h2 className="text-base font-bold text-white">Mis Asignaturas y Temario</h2>
                        <p className="text-xs text-slate-400">
                          Configura fechas de examen, marca temas estudiados y mide tu probabilidad real de aprobar
                        </p>
                      </div>
                      <button
                        onClick={openNewSubjectModal}
                        className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        Añadir Asignatura
                      </button>
                    </div>

                    {showSubjectForm && (
                      <form
                        onSubmit={handleSaveSubject}
                        className="bg-[#1E293B] border border-amber-500/40 rounded-xl p-5 space-y-4"
                      >
                        <div className="flex items-center justify-between">
                          <h3 className="text-sm font-bold text-amber-400">
                            {editingSubjectId ? 'Editar Asignatura y Datos de Examen' : 'Registrar Asignatura y Examen'}
                          </h3>
                          <button
                            type="button"
                            onClick={() => setShowSubjectForm(false)}
                            className="text-slate-400 hover:text-white cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div className="sm:col-span-2">
                            <label className="block text-[11px] text-slate-400 mb-1">Nombre de la asignatura</label>
                            <input
                              type="text"
                              required
                              placeholder="Ej. Psicología Social / Psicobiología"
                              value={subjectForm.name}
                              onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-amber-400 outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-400 mb-1">Código (opcional)</label>
                            <input
                              type="text"
                              placeholder="Ej. 62011020"
                              value={subjectForm.code}
                              onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })}
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-amber-400 outline-none"
                            />
                          </div>
                        </div>

                        <div className="p-3.5 rounded-lg bg-slate-900/80 border border-slate-800 space-y-3">
                          <div className="text-[11px] font-bold text-amber-400 uppercase tracking-wide flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5" />
                            Convocatoria de Examen y Evaluación Continua
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                            <div>
                              <label className="block text-[11px] text-slate-400 mb-1">Fecha Examen</label>
                              <input
                                type="date"
                                value={subjectForm.examDate}
                                onChange={(e) => setSubjectForm({ ...subjectForm, examDate: e.target.value })}
                                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-amber-400 outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] text-slate-400 mb-1">Hora Examen</label>
                              <input
                                type="time"
                                value={subjectForm.examTime}
                                onChange={(e) => setSubjectForm({ ...subjectForm, examTime: e.target.value })}
                                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-amber-400 outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] text-slate-400 mb-1">Nota PEC (0-10)</label>
                              <input
                                type="number"
                                step="0.1"
                                min="0"
                                max="10"
                                placeholder="Opcional"
                                value={subjectForm.pecScore}
                                onChange={(e) => setSubjectForm({ ...subjectForm, pecScore: e.target.value })}
                                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-amber-400 outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] text-slate-400 mb-1">Nota Objetivo</label>
                              <input
                                type="number"
                                step="0.5"
                                min="5"
                                max="10"
                                value={subjectForm.targetGrade}
                                onChange={(e) => setSubjectForm({ ...subjectForm, targetGrade: e.target.value })}
                                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-amber-400 outline-none"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-400 mb-1">
                              Centro Asociado / Aula / Tribunal (opcional)
                            </label>
                            <input
                              type="text"
                              placeholder="Ej. Centro Asociado Madrid - Aula 204"
                              value={subjectForm.examLocation}
                              onChange={(e) => setSubjectForm({ ...subjectForm, examLocation: e.target.value })}
                              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-amber-400 outline-none"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-[11px] text-slate-400 mb-1">Temas Totales</label>
                            <input
                              type="number"
                              min="1"
                              max="60"
                              required
                              value={subjectForm.totalTopics}
                              onChange={(e) => setSubjectForm({ ...subjectForm, totalTopics: e.target.value })}
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-amber-400 outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-400 mb-1">Temas Estudiados</label>
                            <input
                              type="number"
                              min="0"
                              max="60"
                              required
                              value={subjectForm.completedTopics}
                              onChange={(e) => setSubjectForm({ ...subjectForm, completedTopics: e.target.value })}
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-amber-400 outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-400 mb-1">Prioridad</label>
                            <select
                              value={subjectForm.priority}
                              onChange={(e) => setSubjectForm({ ...subjectForm, priority: e.target.value })}
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-amber-400 outline-none"
                            >
                              {Object.entries(PRIORITIES).map(([k, v]) => (
                                <option key={k} value={k}>{v.label}</option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] text-slate-400 mb-1">
                            Bibliografía, PECs o notas clave
                          </label>
                          <textarea
                            rows={2}
                            placeholder="Ej. Manual Morales. PEC obligatoria antes del 15 de abril. Tipo test 30 preguntas."
                            value={subjectForm.notes}
                            onChange={(e) => setSubjectForm({ ...subjectForm, notes: e.target.value })}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-amber-400 outline-none resize-none"
                          />
                        </div>

                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setShowSubjectForm(false)}
                            className="px-3.5 py-2 rounded-lg text-xs text-slate-400 hover:text-white cursor-pointer"
                          >
                            Cancelar
                          </button>
                          <button
                            type="submit"
                            className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer"
                          >
                            Guardar Asignatura
                          </button>
                        </div>
                      </form>
                    )}

                    {subjects.length === 0 ? (
                      <div className="bg-[#1E293B]/40 border border-dashed border-slate-800 rounded-xl p-10 text-center space-y-2">
                        <p className="text-sm font-medium text-slate-300">
                          Aún no has registrado asignaturas.
                        </p>
                        <p className="text-xs text-slate-400">
                          Añade tus asignaturas, configura la fecha del examen y marca cada tema estudiado para calcular tu probabilidad de aprobar.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {subjects.map((subj) => {
                          const metrics = calculatePassProbability(subj);
                          const pct = Math.round((metrics.completedTopics / metrics.totalTopics) * 100);
                          const prio = PRIORITIES[subj.priority] || PRIORITIES.Alpha;
                          const hoursStudied = ((Number(subj.studiedMinutes) || 0) / 60).toFixed(1);

                          const topicsList = Array.isArray(subj.topics) && subj.topics.length > 0
                            ? subj.topics
                            : Array.from({ length: metrics.totalTopics }, (_, i) => ({
                                id: `fallback_${i}`,
                                title: `Tema ${i + 1}`,
                                completed: i < metrics.completedTopics
                              }));

                          const pendingTopics = topicsList.filter((t) => !t.completed);
                          const studiedTopics = topicsList.filter((t) => t.completed);
                          const isTopicsOpen = !!expandedSubjects[subj.id];
                          const isProbOpen = !!expandedProbability[subj.id];

                          const examBadgeStyle =
                            metrics.urgency === 'critical'
                              ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                              : metrics.urgency === 'warning'
                              ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                              : metrics.urgency === 'optimal'
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                              : 'bg-slate-800 text-slate-400 border-slate-700';

                          return (
                            <div
                              key={subj.id}
                              className="bg-[#1E293B]/80 border border-slate-800 rounded-xl p-4 sm:p-5 space-y-4"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="space-y-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    {subj.code && (
                                      <span className="text-[10px] font-mono text-slate-400 bg-slate-900 px-1.5 py-0.5 rounded">
                                        {subj.code}
                                      </span>
                                    )}
                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${prio.badge}`}>
                                      {prio.short}
                                    </span>
                                    <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded border flex items-center gap-1 ${examBadgeStyle}`}>
                                      <Calendar className="w-3 h-3" />
                                      {metrics.countdownLabel}
                                    </span>
                                  </div>
                                  <h3 className="text-base font-bold text-white pt-1">
                                    {subj.name}
                                  </h3>
                                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                                    {subj.examDate ? (
                                      <span>
                                        Fecha: <strong className="text-slate-200">{subj.examDate} ({subj.examTime || '09:00'}h)</strong>
                                        {subj.examLocation ? ` · ${subj.examLocation}` : ''}
                                      </span>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => openEditSubject(subj)}
                                        className="text-amber-400 hover:underline font-medium cursor-pointer"
                                      >
                                        + Añadir fecha de examen
                                      </button>
                                    )}
                                    {subj.pecScore !== null && subj.pecScore !== undefined && subj.pecScore !== '' && (
                                      <span>
                                        PEC: <strong className="text-emerald-300">{subj.pecScore}/10</strong>
                                      </span>
                                    )}
                                    <span>
                                      Estudio acumulado: <strong className="text-slate-200">{hoursStudied} h</strong>
                                    </span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    onClick={() => openEditSubject(subj)}
                                    className="px-2.5 py-1.5 rounded-lg text-xs text-slate-300 hover:text-amber-400 bg-slate-900/80 hover:bg-slate-800 border border-slate-700/80 flex items-center gap-1 cursor-pointer"
                                    title="Editar fecha de examen, PEC y datos"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                    <span className="hidden sm:inline">Editar / Examen</span>
                                  </button>
                                  <button
                                    onClick={() => deleteSubject(subj.id)}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 cursor-pointer"
                                    title="Eliminar asignatura"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>

                              <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-2">
                                    <Award className={`w-4 h-4 ${metrics.colorClass}`} />
                                    <span className="text-xs font-semibold text-slate-300">
                                      Posibilidad de aprobar:
                                    </span>
                                    <span className={`text-sm font-black ${metrics.colorClass}`}>
                                      {metrics.probability}%
                                    </span>
                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${metrics.badgeClass}`}>
                                      {metrics.statusLabel}
                                    </span>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedProbability((prev) => ({
                                        ...prev,
                                        [subj.id]: !prev[subj.id]
                                      }))
                                    }
                                    className="text-[11px] text-slate-400 hover:text-amber-400 underline cursor-pointer"
                                  >
                                    {isProbOpen ? 'Ocultar cálculo' : 'Ver cálculo y plan'}
                                  </button>
                                </div>

                                <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden">
                                  <div
                                    className={`h-full transition-all duration-300 ${metrics.barColor}`}
                                    style={{ width: `${metrics.probability}%` }}
                                  />
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                                  <span>
                                    {metrics.remainingTopics > 0 ? (
                                      <>
                                        Ritmo necesario:{' '}
                                        <strong className="text-white">
                                          {metrics.topicsPerDay} temas/día (~{metrics.minsPerDay} min/día)
                                        </strong>
                                      </>
                                    ) : (
                                      <strong className="text-emerald-400">
                                        Temario 100% cubierto · Fase de repaso activo
                                      </strong>
                                    )}
                                  </span>
                                  <span>
                                    Nota objetivo: <strong className="text-slate-200">{subj.targetGrade || 5}/10</strong>
                                  </span>
                                </div>

                                {isProbOpen && (
                                  <div className="pt-2.5 border-t border-slate-800 space-y-2.5 text-xs">
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                      <div className="bg-slate-950/80 p-2 rounded-lg border border-slate-800/80">
                                        <div className="text-[10px] text-slate-400">Cobertura Temario</div>
                                        <div className="font-bold text-white">{metrics.breakdown.coverage} / 50 pts</div>
                                      </div>
                                      <div className="bg-slate-950/80 p-2 rounded-lg border border-slate-800/80">
                                        <div className="text-[10px] text-slate-400">Margen de Tiempo</div>
                                        <div className="font-bold text-white">{metrics.breakdown.pace} / 25 pts</div>
                                      </div>
                                      <div className="bg-slate-950/80 p-2 rounded-lg border border-slate-800/80">
                                        <div className="text-[10px] text-slate-400">Horas Estudio</div>
                                        <div className="font-bold text-white">{metrics.breakdown.study} / 15 pts</div>
                                      </div>
                                      <div className="bg-slate-950/80 p-2 rounded-lg border border-slate-800/80">
                                        <div className="text-[10px] text-slate-400">Colchón PEC</div>
                                        <div className="font-bold text-white">{metrics.breakdown.pec} / 10 pts</div>
                                      </div>
                                    </div>
                                    <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-200">
                                      <strong>Acción recomendada: </strong>
                                      {metrics.nextBestAction}
                                    </div>
                                  </div>
                                )}
                              </div>

                              {subj.notes && (
                                <p className="text-xs text-slate-300 bg-slate-900/70 p-2.5 rounded-lg border border-slate-800/80">
                                  {subj.notes}
                                </p>
                              )}

                              <div className="space-y-2 pt-2 border-t border-slate-800">
                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                  <span className="text-slate-300 font-medium">
                                    Temario: <strong className="text-emerald-400">{studiedTopics.length} estudiados</strong> ·{' '}
                                    <strong className="text-amber-400">{pendingTopics.length} pendientes</strong> ({pct}%)
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedSubjects((prev) => ({
                                        ...prev,
                                        [subj.id]: !prev[subj.id]
                                      }))
                                    }
                                    className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                                  >
                                    <Layers className="w-3.5 h-3.5" />
                                    {isTopicsOpen ? 'Ocultar Temas' : 'Gestionar Temas'}
                                  </button>
                                </div>

                                <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-emerald-500 transition-all duration-300"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>

                              {isTopicsOpen && (
                                <div className="pt-3 border-t border-slate-800 space-y-4">
                                  <div className="flex gap-2">
                                    <input
                                      type="text"
                                      placeholder="Nombre del tema (ej. Tema 4: Memoria operativa)..."
                                      value={newTopicText[subj.id] || ''}
                                      onChange={(e) =>
                                        setNewTopicText((prev) => ({
                                          ...prev,
                                          [subj.id]: e.target.value
                                        }))
                                      }
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                          e.preventDefault();
                                          addCustomTopicToSubject(subj);
                                        }
                                      }}
                                      className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:border-amber-400 outline-none"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => addCustomTopicToSubject(subj)}
                                      className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
                                    >
                                      + Tema
                                    </button>
                                  </div>

                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                      <div className="text-[11px] font-bold text-amber-400 uppercase tracking-wider">
                                        Pendientes ({pendingTopics.length})
                                      </div>
                                      {pendingTopics.length === 0 ? (
                                        <p className="text-xs text-slate-500 italic">
                                          ¡Todos los temas completados!
                                        </p>
                                      ) : (
                                        <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                                          {pendingTopics.map((t) => (
                                            <div
                                              key={t.id}
                                              className="flex items-center justify-between gap-2 bg-slate-900/90 border border-slate-800 px-2.5 py-2 rounded-lg text-xs"
                                            >
                                              <button
                                                type="button"
                                                onClick={() => toggleTopicStatus(subj, t.id)}
                                                className="flex items-center gap-2 text-left text-slate-200 hover:text-emerald-300 flex-1 cursor-pointer"
                                              >
                                                <Circle className="w-4 h-4 text-slate-500 shrink-0" />
                                                <span>{t.title}</span>
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => deleteTopicFromSubject(subj, t.id)}
                                                className="text-slate-600 hover:text-rose-400 p-0.5 cursor-pointer"
                                                title="Eliminar tema"
                                              >
                                                <X className="w-3.5 h-3.5" />
                                              </button>
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>

                                    <div className="space-y-2">
                                      <div className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
                                        Estudiados ({studiedTopics.length})
                                      </div>
                                      {studiedTopics.length === 0 ? (
                                        <p className="text-xs text-slate-500 italic">
                                          Marca un tema pendiente al terminarlo.
                                        </p>
                                      ) : (
                                        <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                                          {studiedTopics.map((t) => (
                                            <div
                                              key={t.id}
                                              className="flex items-center justify-between gap-2 bg-emerald-950/20 border border-emerald-500/20 px-2.5 py-2 rounded-lg text-xs"
                                            >
                                              <button
                                                type="button"
                                                onClick={() => toggleTopicStatus(subj, t.id)}
                                                className="flex items-center gap-2 text-left text-emerald-200 line-through opacity-85 hover:opacity-100 flex-1 cursor-pointer"
                                              >
                                                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                                <span>{t.title}</span>
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => deleteTopicFromSubject(subj, t.id)}
                                                className="text-slate-600 hover:text-rose-400 p-0.5 cursor-pointer"
                                                title="Eliminar tema"
                                              >
                                                <X className="w-3.5 h-3.5" />
                                              </button>
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* COLUMNA DERECHA (4 COLS): CRONÓMETRO PSICOLÓGICO DE ESTUDIO */}
                  <div className="lg:col-span-4">
                    <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-5 sticky top-36">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-emerald-400" />
                          <h3 className="text-sm font-bold text-white">Cronómetro Cognitivo</h3>
                        </div>
                        <span
                          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${
                            timerPhase === 'study'
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                              : 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                          }`}
                        >
                          {timerPhase === 'study' ? 'Fase Estudio' : 'Descanso'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        {Object.values(STUDY_PROTOCOLS).map((proto) => (
                          <button
                            key={proto.id}
                            type="button"
                            onClick={() => selectStudyProtocol(proto.id)}
                            className={`p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                              timerProtocol === proto.id
                                ? 'bg-amber-500/15 border-amber-400 text-amber-300'
                                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            <div className="text-[11px] font-bold truncate">{proto.name}</div>
                            <div className="text-[10px] opacity-80">
                              {proto.studyMins}m / {proto.breakMins}m
                            </div>
                          </button>
                        ))}
                      </div>

                      <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800 text-[11px] text-slate-300 leading-relaxed">
                        {activeProtocolObj.principle}
                      </div>

                      <div className="bg-slate-950 border border-slate-800 rounded-xl py-6 text-center space-y-1">
                        <div
                          className={`text-4xl font-mono font-black tracking-wider ${
                            timerPhase === 'study' ? 'text-white' : 'text-sky-400'
                          }`}
                        >
                          {formatTimerClock(secondsLeft)}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {activeProtocolObj.name} ·{' '}
                          {timerPhase === 'study'
                            ? `${activeProtocolObj.studyMins} min enfoque`
                            : `${activeProtocolObj.breakMins} min pausa`}
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">
                          Registrar minutos en asignatura:
                        </label>
                        <select
                          value={selectedTimerSubjectId}
                          onChange={(e) => setSelectedTimerSubjectId(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-amber-400 outline-none"
                        >
                          <option value="">-- Estudio general (sin vincular) --</option>
                          {subjects.map((s) => (
                            <option key={s.id} value={s.id}>{s.name}</option>
                          ))}
                        </select>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setTimerRunning((r) => !r)}
                          className={`flex-1 py-2.5 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                            timerRunning
                              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                              : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                          }`}
                        >
                          {timerRunning ? (
                            <>
                              <Pause className="w-4 h-4" /> Pausar
                            </>
                          ) : (
                            <>
                              <Play className="w-4 h-4" /> Iniciar Sesión
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => resetProtocol(timerProtocol)}
                          className="p-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                          title="Reiniciar bloque"
                        >
                          <RotateCcw className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ================================================================
                VISTA CLÍNICA: DIAGNÓSTICOS DSM-5-TR / CIE-11 Y PSICOFÁRMACOS
               ================================================================ */}
            {activeTab === 'clinica' && (
              <div className="space-y-5">
                <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                        <Stethoscope className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="text-base font-bold text-white">
                          Manuales Diagnósticos y Vademécum Psicofarmacológico
                        </h2>
                        <p className="text-xs text-slate-400">
                          Referencia rápida actualizada (DSM-5-TR · CIE-11 OMS) y farmacología clínica
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 bg-slate-900 p-1 rounded-lg border border-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          setClinicalSubTab('manuales');
                          setClinicalSearch('');
                        }}
                        className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                          clinicalSubTab === 'manuales'
                            ? 'bg-amber-500 text-slate-950'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        DSM-5-TR / CIE-11
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setClinicalSubTab('farmacos');
                          setClinicalSearch('');
                        }}
                        className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                          clinicalSubTab === 'farmacos'
                            ? 'bg-emerald-500 text-slate-950'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        <Pill className="w-3.5 h-3.5" />
                        Psicofármacos
                      </button>
                      <button
                        type="button"
                        onClick={() => setClinicalSubTab('consultor')}
                        className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                          clinicalSubTab === 'consultor'
                            ? 'bg-sky-500 text-slate-950'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Consultor IA
                      </button>
                    </div>
                  </div>

                  {clinicalSubTab !== 'consultor' && (
                    <div className="flex flex-col sm:flex-row gap-3">
                      <div className="relative flex-1">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          placeholder={
                            clinicalSubTab === 'manuales'
                              ? 'Buscar trastorno, código CIE-11 (ej. 6B41), DSM-5-TR o síntoma...'
                              : 'Buscar fármaco (ej. Sertralina, Litio), receptor (5-HT1A, GABA) o indicación...'
                          }
                          value={clinicalSearch}
                          onChange={(e) => setClinicalSearch(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-xs text-white focus:border-amber-400 outline-none"
                        />
                      </div>

                      {clinicalSubTab === 'manuales' && (
                        <select
                          value={clinicalCategoryFilter}
                          onChange={(e) => setClinicalCategoryFilter(e.target.value)}
                          className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-amber-400 outline-none"
                        >
                          <option value="ALL">Todos los grupos diagnósticos</option>
                          {[...new Set(CLINICAL_DISORDERS.map((d) => d.category))].map((cat) => (
                            <option key={cat} value={cat}>{cat}</option>
                          ))}
                        </select>
                      )}
                    </div>
                  )}
                </div>

                {clinicalSubTab === 'manuales' && (
                  <div className="space-y-3">
                    {filteredDisorders.length === 0 ? (
                      <div className="bg-[#1E293B]/40 border border-dashed border-slate-800 rounded-xl p-8 text-center text-xs text-slate-400">
                        No se encontraron trastornos con ese filtro. Usa el <strong className="text-sky-400">Consultor IA</strong> para buscar cualquier cuadro del DSM-5-TR o CIE-11.
                      </div>
                    ) : (
                      filteredDisorders.map((dis) => {
                        const isOpen = !!expandedClinicalIds[dis.id];
                        return (
                          <div
                            key={dis.id}
                            className="bg-[#1E293B]/80 border border-slate-800 rounded-xl p-4 sm:p-5 space-y-3"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="space-y-1.5">
                                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                  <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 font-mono font-bold">
                                    {dis.dsm5Code}
                                  </span>
                                  <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30 font-mono font-bold">
                                    {dis.cie11Code}
                                  </span>
                                  <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                                    {dis.category}
                                  </span>
                                </div>
                                <h3 className="text-base font-bold text-white">{dis.name}</h3>
                                <p className="text-xs text-slate-400">
                                  Criterio temporal: <strong className="text-slate-200">{dis.duration}</strong>
                                </p>
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedClinicalIds((prev) => ({
                                    ...prev,
                                    [dis.id]: !prev[dis.id]
                                  }))
                                }
                                className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-amber-300 cursor-pointer"
                              >
                                {isOpen ? 'Contraer ficha' : 'Ver criterios y CIE-11'}
                              </button>
                            </div>

                            {isOpen && (
                              <div className="pt-3 border-t border-slate-800 space-y-3 text-xs">
                                <div>
                                  <div className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider mb-1.5">
                                    Criterios Diagnósticos Nucleares
                                  </div>
                                  <ul className="space-y-1.5 text-slate-200 list-disc pl-4 leading-relaxed">
                                    {dis.coreCriteria.map((crit, i) => (
                                      <li key={i}>{crit}</li>
                                    ))}
                                  </ul>
                                </div>

                                <div className="p-3 rounded-lg bg-sky-950/25 border border-sky-500/30 text-sky-100 leading-relaxed">
                                  <strong className="text-sky-300">Actualización CIE-11 vs DSM-5-TR: </strong>
                                  {dis.cie11Notes}
                                </div>

                                <div className="p-3 rounded-lg bg-slate-900/90 border border-slate-800 text-slate-300 leading-relaxed">
                                  <strong className="text-amber-300">Diagnóstico Diferencial: </strong>
                                  {dis.differential}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                {clinicalSubTab === 'farmacos' && (
                  <div className="space-y-3">
                    {filteredDrugs.length === 0 ? (
                      <div className="bg-[#1E293B]/40 border border-dashed border-slate-800 rounded-xl p-8 text-center text-xs text-slate-400">
                        No hay resultados en la guía rápida. Consulta cualquier principio activo en el <strong className="text-sky-400">Consultor IA</strong>.
                      </div>
                    ) : (
                      filteredDrugs.map((drug) => {
                        const isOpen = !!expandedClinicalIds[drug.id];
                        return (
                          <div
                            key={drug.id}
                            className="bg-[#1E293B]/80 border border-slate-800 rounded-xl p-4 sm:p-5 space-y-3"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="space-y-1">
                                <span className="inline-block text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                                  {drug.family}
                                </span>
                                <h3 className="text-base font-bold text-white pt-0.5">{drug.name}</h3>
                                <p className="text-xs text-slate-400">
                                  Latencia / Inicio de acción: <strong className="text-slate-200">{drug.onset}</strong>
                                </p>
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedClinicalIds((prev) => ({
                                    ...prev,
                                    [drug.id]: !prev[drug.id]
                                  }))
                                }
                                className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-emerald-300 cursor-pointer"
                              >
                                {isOpen ? 'Ocultar ficha' : 'Ver mecanismo y alertas'}
                              </button>
                            </div>

                            {isOpen && (
                              <div className="pt-3 border-t border-slate-800 space-y-2.5 text-xs leading-relaxed">
                                <div className="p-3 rounded-lg bg-slate-900/90 border border-slate-800 text-slate-200">
                                  <strong className="text-amber-300 block mb-0.5">Mecanismo de Acción (Farmacodinamia):</strong>
                                  {drug.mechanism}
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                  <div className="p-3 rounded-lg bg-slate-900/70 border border-slate-800 text-slate-300">
                                    <strong className="text-emerald-300 block mb-0.5">Indicaciones Principales:</strong>
                                    {drug.indications}
                                  </div>
                                  <div className="p-3 rounded-lg bg-slate-900/70 border border-slate-800 text-slate-300">
                                    <strong className="text-sky-300 block mb-0.5">Efectos Adversos Frecuentes:</strong>
                                    {drug.sideEffects}
                                  </div>
                                </div>
                                <div className="p-3 rounded-lg bg-rose-950/25 border border-rose-500/30 text-rose-200">
                                  <strong className="text-rose-300">Precauciones y Seguridad Clínica: </strong>
                                  {drug.clinicalAlerts}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                {clinicalSubTab === 'consultor' && (
                  <div className="max-w-4xl mx-auto space-y-4">
                    <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-4">
                      <div>
                        <h3 className="text-sm font-bold text-white">
                          Consultor Clínico y Psicofarmacológico (Gemini IA)
                        </h3>
                        <p className="text-xs text-slate-400">
                          Consulta cualquier trastorno completo de DSM-5-TR / CIE-11, diagnósticos diferenciales o fichas de psicofármacos específicos.
                        </p>
                      </div>

                      <textarea
                        rows={3}
                        placeholder="Ej. Compara criterios DSM-5-TR vs CIE-11 para el Trastorno de Duelo Prolongado (6B42) y su diferencial con Depresión Mayor. / O: Explica farmacodinamia e interacciones de Quetiapina."
                        value={clinicalAiQuery}
                        onChange={(e) => setClinicalAiQuery(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-xs text-white focus:border-sky-400 outline-none resize-none"
                      />

                      <div className="flex justify-end">
                        <button
                          type="button"
                          disabled={clinicalAiLoading}
                          onClick={runClinicalGeminiConsult}
                          className="px-5 py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center gap-2 cursor-pointer"
                        >
                          <Sparkles className="w-4 h-4" />
                          {clinicalAiLoading ? 'Consultando literatura clínica...' : 'Consultar con Gemini'}
                        </button>
                      </div>
                    </div>

                    {clinicalAiResult && (
                      <div className="bg-[#1E293B] border border-sky-500/30 rounded-xl p-5 space-y-4 text-xs">
                        <div className="space-y-1">
                          <span className="inline-block font-mono text-[11px] font-bold px-2.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30">
                            {clinicalAiResult.dsm5_cie11_codes}
                          </span>
                          <h4 className="text-base font-bold text-white pt-1">
                            {clinicalAiResult.title}
                          </h4>
                        </div>

                        <div>
                          <div className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider mb-1.5">
                            Criterios / Mecanismo y Claves Clínicas
                          </div>
                          <ul className="space-y-1.5 text-slate-200 list-disc pl-4 leading-relaxed">
                            {(clinicalAiResult.key_criteria_or_mechanism || []).map((pt, i) => (
                              <li key={i}>{pt}</li>
                            ))}
                          </ul>
                        </div>

                        <div className="p-3 rounded-lg bg-slate-900/90 border border-slate-800 text-slate-200 leading-relaxed">
                          <strong className="text-amber-300 block mb-0.5">
                            Diagnóstico Diferencial / Alertas Clínicas:
                          </strong>
                          {clinicalAiResult.differential_or_alerts}
                        </div>

                        <div className="p-3 rounded-lg bg-emerald-950/25 border border-emerald-500/30 text-emerald-100 leading-relaxed">
                          <strong className="text-emerald-300">Clave de Estudio / Examen: </strong>
                          {clinicalAiResult.study_tip}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ================================================================
                VISTA 3: ASISTENTE IA (GEMINI)
               ================================================================ */}
            {activeTab === 'ia' && (
              <div className="max-w-4xl mx-auto space-y-5">
                <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                        <Sparkles className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="text-base font-bold text-white">Asistente Estratégico Gemini</h2>
                        <p className="text-xs text-slate-400">
                          Conectado en tiempo real a tus asignaturas, fechas de examen y probabilidad de aprobar
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-lg border border-slate-800">
                      <button
                        type="button"
                        onClick={() => setAiMode('plan')}
                        className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                          aiMode === 'plan'
                            ? 'bg-amber-500 text-slate-950'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Planificar Agenda
                      </button>
                      <button
                        type="button"
                        onClick={() => setAiMode('recall')}
                        className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                          aiMode === 'recall'
                            ? 'bg-emerald-500 text-slate-950'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Test Active Recall
                      </button>
                    </div>
                  </div>

                  {aiMode === 'recall' && (
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">
                        Asignatura a evaluar (opcional)
                      </label>
                      <select
                        value={aiTargetSubjectId}
                        onChange={(e) => setAiTargetSubjectId(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-emerald-400 outline-none"
                      >
                        <option value="">-- Seleccionar asignatura o escribir tema abajo --</option>
                        {subjects.map((s) => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">
                      {aiMode === 'plan'
                        ? '¿Qué necesitas organizar hoy o esta semana?'
                        : 'Tema específico o conceptos que quieres poner a prueba'}
                    </label>
                    <textarea
                      rows={3}
                      placeholder={
                        aiMode === 'plan'
                          ? 'Ej. Organízame hoy de 16:00 a 21:00 priorizando la asignatura con menor probabilidad de aprobar y dejando 45 min para entrenar.'
                          : 'Ej. Condicionamiento operante de Skinner, programas de reforzamiento y extinción.'
                      }
                      value={aiPrompt}
                      onChange={(e) => setAiPrompt(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-xs text-white focus:border-amber-400 outline-none resize-none"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={aiLoading}
                      onClick={runGeminiAssistant}
                      className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {aiLoading
                        ? 'Procesando con Gemini...'
                        : aiMode === 'plan'
                        ? 'Generar Plan Táctico'
                        : 'Generar Preguntas de Examen'}
                    </button>
                  </div>
                </div>

                {aiResponseSummary && (
                  <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-4">
                    <div className="p-3.5 rounded-lg bg-slate-900/90 border border-slate-800 text-xs text-slate-200 leading-relaxed">
                      <strong className="text-amber-400 block mb-1">Análisis Estratégico:</strong>
                      {aiResponseSummary}
                    </div>

                    {aiMode === 'plan' && aiSuggestedTasks.length > 0 && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                            Bloques Propuestos ({aiSuggestedTasks.length})
                          </h3>
                          <button
                            type="button"
                            onClick={insertAiTasksToAgenda}
                            className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                          >
                            <Check className="w-4 h-4" />
                            Volcar Todo a Mi Agenda
                          </button>
                        </div>

                        <div className="space-y-2">
                          {aiSuggestedTasks.map((item, idx) => (
                            <div
                              key={idx}
                              className="p-3 rounded-lg bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                            >
                              <div className="space-y-1">
                                <div className="flex items-center gap-2 text-[11px]">
                                  <span className="font-mono font-bold text-amber-400">
                                    {item.date} · {item.startTime} - {item.endTime}
                                  </span>
                                  <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                                    {item.category}
                                  </span>
                                </div>
                                <div className="text-xs font-bold text-white">{item.title}</div>
                                <div className="text-[11px] text-slate-400">{item.notes}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {aiMode === 'recall' && aiRecallQuestions.length > 0 && (
                      <div className="space-y-3">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                          <Brain className="w-4 h-4" />
                          Entrenamiento de Evocación Activa
                        </h3>
                        <div className="space-y-3">
                          {aiRecallQuestions.map((q, idx) => {
                            const isShown = !!revealedAnswers[idx];
                            return (
                              <div
                                key={idx}
                                className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5"
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div className="text-xs font-bold text-white leading-relaxed">
                                    {idx + 1}. {q.question}
                                  </div>
                                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-800 text-amber-300 shrink-0">
                                    {q.keyConcept}
                                  </span>
                                </div>

                                <button
                                  type="button"
                                  onClick={() =>
                                    setRevealedAnswers((prev) => ({
                                      ...prev,
                                      [idx]: !prev[idx]
                                    }))
                                  }
                                  className="text-xs text-emerald-400 hover:underline flex items-center gap-1.5 font-medium cursor-pointer"
                                >
                                  {isShown ? (
                                    <>
                                      <EyeOff className="w-3.5 h-3.5" /> Ocultar respuesta
                                    </>
                                  ) : (
                                    <>
                                      <Eye className="w-3.5 h-3.5" /> Comprobar respuesta
                                    </>
                                  )}
                                </button>

                                {isShown && (
                                  <div className="p-3 rounded-lg bg-emerald-950/25 border border-emerald-500/30 text-xs text-emerald-100 leading-relaxed">
                                    {q.answer}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ================================================================
                VISTA 4: PERFIL & SEGURIDAD (BÓVEDA PRIVADA + MULTI-PERFIL + PIN)
               ================================================================ */}
            {activeTab === 'seguridad' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 space-y-5">
                  <form
                    onSubmit={handleSaveProfile}
                    className="bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="text-base font-bold text-white">Bóveda Privada del Dispositivo</h2>
                        <p className="text-xs text-slate-400">
                          Tus datos nunca salen de este dispositivo · Aislamiento local por perfil
                        </p>
                      </div>
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        100% Local
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-xs text-slate-400 mb-1">Nombre o Alias Operativo</label>
                        <input
                          type="text"
                          placeholder="Ej. Carlos M."
                          value={profile.fullName}
                          onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-amber-400 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-400 mb-1">Edad</label>
                        <input
                          type="number"
                          value={profile.age}
                          onChange={(e) => setProfile({ ...profile, age: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-amber-400 outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-slate-400 mb-1">Universidad / Centro</label>
                        <input
                          type="text"
                          value={profile.university}
                          onChange={(e) => setProfile({ ...profile, university: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-amber-400 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-400 mb-1">
                          Meta diaria de estudio (minutos)
                        </label>
                        <input
                          type="number"
                          min="30"
                          max="720"
                          value={profile.dailyStudyGoalMins}
                          onChange={(e) =>
                            setProfile({ ...profile, dailyStudyGoalMins: Number(e.target.value) })
                          }
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-amber-400 outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs text-slate-400 mb-1">
                        API Key propia de Google AI Studio / Gemini (opcional)
                      </label>
                      <input
                        type="password"
                        placeholder="AIzaSy... (Déjalo vacío si usas la clave integrada del entorno)"
                        value={profile.geminiApiKey || ''}
                        onChange={(e) => setProfile({ ...profile, geminiApiKey: e.target.value })}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-amber-400 outline-none"
                      />
                      <p className="text-[11px] text-slate-400 mt-1">
                        Si tú o tus amigos instaláis la app fuera de este entorno, cada uno puede pegar aquí su propia clave gratuita de Google AI Studio.
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs text-slate-400 mb-1">
                        Horarios fijos / Restricciones de rutina (trabajo, gimnasio, descansos)
                      </label>
                      <textarea
                        rows={2}
                        placeholder="Ej. Trabajo de 08:30 a 14:30. Entreno fuerza lunes, miércoles y viernes a las 19:30."
                        value={profile.routineConstraints}
                        onChange={(e) =>
                          setProfile({ ...profile, routineConstraints: e.target.value })
                        }
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-amber-400 outline-none resize-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-400 mb-1">
                        Notas personales privadas / Objetivos del año
                      </label>
                      <textarea
                        rows={2}
                        placeholder="Apuntes personales, metas semestrales, recordatorios importantes..."
                        value={profile.personalNotes}
                        onChange={(e) => setProfile({ ...profile, personalNotes: e.target.value })}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-amber-400 outline-none resize-none"
                      />
                    </div>

                    <div className="pt-1 flex justify-end">
                      <button
                        type="submit"
                        className="px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer"
                      >
                        Guardar en Bóveda Privada
                      </button>
                    </div>
                  </form>
                </div>

                <div className="lg:col-span-5 space-y-5">
                  <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <Users className="w-4 h-4 text-sky-400" />
                        Perfiles en este Dispositivo
                      </h3>
                      <button
                        type="button"
                        onClick={() => setShowNewUserForm((v) => !v)}
                        className="px-2.5 py-1 rounded-lg bg-sky-500/15 text-sky-300 border border-sky-500/30 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        Nuevo Perfil
                      </button>
                    </div>

                    <p className="text-xs text-slate-400 leading-relaxed">
                      Cada perfil tiene su propia agenda, asignaturas y PIN completamente independientes. Ideal si compartes dispositivo con compañeros de carrera.
                    </p>

                    {showNewUserForm && (
                      <form
                        onSubmit={handleCreateNewUserProfile}
                        className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-700 space-y-2.5"
                      >
                        <input
                          type="text"
                          required
                          placeholder="Nombre del estudiante / amigo"
                          value={newUserName}
                          onChange={(e) => setNewUserName(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white outline-none"
                        />
                        <input
                          type="text"
                          placeholder="Universidad / Grado (opcional)"
                          value={newUserUni}
                          onChange={(e) => setNewUserUni(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white outline-none"
                        />
                        <input
                          type="password"
                          inputMode="numeric"
                          maxLength={4}
                          placeholder="PIN privado de 4 dígitos (opcional)"
                          value={newUserPin}
                          onChange={(e) => setNewUserPin(e.target.value.replace(/\D/g, ''))}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white outline-none"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setShowNewUserForm(false)}
                            className="px-2.5 py-1 text-xs text-slate-400 cursor-pointer"
                          >
                            Cancelar
                          </button>
                          <button
                            type="submit"
                            className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs cursor-pointer"
                          >
                            Crear Bóveda
                          </button>
                        </div>
                      </form>
                    )}

                    <div className="space-y-2">
                      {usersList.map((u) => {
                        const isCurrent = u.id === activeUserId;
                        return (
                          <div
                            key={u.id}
                            className={`p-2.5 rounded-lg border flex items-center justify-between gap-2 text-xs ${
                              isCurrent
                                ? 'bg-emerald-950/25 border-emerald-500/40'
                                : 'bg-slate-900/80 border-slate-800'
                            }`}
                          >
                            <div>
                              <div className="font-bold text-white flex items-center gap-1.5">
                                <span>{u.name}</span>
                                {u.pinHash && <Lock className="w-3 h-3 text-amber-400" />}
                                {isCurrent && (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                                    Activo
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-400">{u.university}</div>
                            </div>

                            <div className="flex items-center gap-1.5">
                              {!isCurrent && (
                                <button
                                  type="button"
                                  onClick={() => loadVaultForUser(u.id)}
                                  className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-white font-semibold flex items-center gap-1 cursor-pointer"
                                >
                                  <LogOut className="w-3 h-3" /> Cambiar
                                </button>
                              )}
                              {usersList.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteUserProfile(u.id)}
                                  className="p-1.5 text-slate-400 hover:text-rose-400 cursor-pointer"
                                  title="Eliminar perfil"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <KeyRound className="w-4 h-4 text-amber-400" />
                        Bloqueo de Seguridad (PIN)
                      </h3>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                          profile.pinHash
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {profile.pinHash ? 'Activo (SHA-256)' : 'Desactivado'}
                      </span>
                    </div>

                    <p className="text-xs text-slate-400 leading-relaxed">
                      Protege tu bóveda personal con un PIN de 4 dígitos cifrado con hash SHA-256.
                    </p>

                    <div className="flex gap-2">
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        placeholder="Nuevo PIN (4 dígitos)"
                        value={newPinValue}
                        onChange={(e) => setNewPinValue(e.target.value.replace(/\D/g, ''))}
                        className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:border-amber-400 outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleSetSecurityPin}
                        className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
                      >
                        {profile.pinHash ? 'Cambiar' : 'Activar PIN'}
                      </button>
                    </div>

                    {profile.pinHash && (
                      <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                        <button
                          type="button"
                          onClick={() => setIsLocked(true)}
                          className="text-xs text-amber-400 hover:underline font-medium flex items-center gap-1 cursor-pointer"
                        >
                          <Lock className="w-3.5 h-3.5" /> Bloquear ahora
                        </button>
                        <button
                          type="button"
                          onClick={handleRemovePin}
                          className="text-xs text-rose-400 hover:underline cursor-pointer"
                        >
                          Desactivar PIN
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-3">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Shield className="w-4 h-4 text-emerald-400" />
                      Respaldo y Portabilidad
                    </h3>
                    <p className="text-xs text-slate-400">
                      Tus datos viven exclusivamente en este dispositivo. Exporta copias JSON cifrables para migrar entre móviles.
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={exportBackupJson}
                        className="flex-1 py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-emerald-400" />
                        Exportar Copia
                      </button>
                      <label className="flex-1 py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer">
                        <Upload className="w-3.5 h-3.5 text-amber-400" />
                        Importar Copia
                        <input
                          type="file"
                          accept=".json"
                          onChange={importBackupJson}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
