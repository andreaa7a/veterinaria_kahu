import type { Species } from '../types';

export interface DailyTip {
  titulo: string;
  consejo: string;
  categoria: string;
  emoji: string;
}

const DOG_TIPS: DailyTip[] = [
  {
    titulo: 'Agua fresca todo el día',
    consejo:
      'Cambia el agua de su bebedero al menos dos veces al día y lávalo con esponja suave para evitar biopelícula. La hidratación constante cuida sus riñones y su digestión.',
    categoria: 'Hidratación',
    emoji: '💧',
  },
  {
    titulo: 'Revisa sus almohadillas después del paseo',
    consejo:
      'Al regresar de caminar sobre asfalto o pisos húmedos, limpia y seca sus patitas con una toalla húmeda. Así previenes grietas, hongos y molestias entre los dedos.',
    categoria: 'Cuidado diario',
    emoji: '🐾',
  },
  {
    titulo: 'Cepillado dental y premios masticables',
    consejo:
      'Cepillar sus dientes 3 veces por semana con crema veterinaria (nunca crema humana) reduce el sarro y cuida su corazón y encías a largo plazo.',
    categoria: 'Higiene oral',
    emoji: '🦷',
  },
  {
    titulo: 'No cambies su concentrado de golpe',
    consejo:
      'Si vas a cambiar de marca o referencia, haz una transición gradual de 7 días mezclando el alimento anterior con el nuevo para evitar diarreas o gases.',
    categoria: 'Nutrición',
    emoji: '🥣',
  },
  {
    titulo: 'Paseos con olfateo tranquilo',
    consejo:
      'Dejar que huela el pasto y los árboles durante 10 minutos en cada paseo equivale a un gran ejercicio mental que reduce el estrés y mejora su descanso en casa.',
    categoria: 'Bienestar mental',
    emoji: '🌿',
  },
  {
    titulo: 'Oídos secos después del baño o la lluvia',
    consejo:
      'Si tu perrito tiene orejas caídas, sécalas suavemente con una gasa limpia después de mojarse. La humedad acumulada favorece otitis incómodas.',
    categoria: 'Prevención',
    emoji: '👂',
  },
  {
    titulo: 'Porciones medidas según su peso',
    consejo:
      'Pesa o mide con taza dosificadora su ración diaria de concentrado. Mantener su peso ideal protege sus articulaciones, especialmente en perros adultos mayores.',
    categoria: 'Peso saludable',
    emoji: '⚖️',
  },
  {
    titulo: 'Alimentos prohibidos en la cocina',
    consejo:
      'Recuerda mantener fuera de su alcance chocolate, uvas, pasas, cebolla, ajo, aguacate y huesos cocidos astillables, incluso en porciones pequeñas.',
    categoria: 'Seguridad en casa',
    emoji: '🚫',
  },
  {
    titulo: 'Desparasitación puntual cada 3 meses',
    consejo:
      'Aunque no salga mucho, los huevos de parásitos pueden entrar en las suelas de nuestros zapatos. Cumplir su calendario trimestral protege a toda la familia.',
    categoria: 'Medicina preventiva',
    emoji: '💊',
  },
  {
    titulo: 'Cama cómoda y lejos de corrientes frías',
    consejo:
      'En perros mayores de 7 años, una colchoneta ortopédica o gruesa en un rincón tibio ayuda muchísimo a aliviar la rigidez articular al despertar.',
    categoria: 'Confort senior',
    emoji: '🛏️',
  },
];

const CAT_TIPS: DailyTip[] = [
  {
    titulo: 'Varios puntos de agua lejos de la comida',
    consejo:
      'A los gatos no les gusta tomar agua justo al lado de su plato ni de su arenero. Pon dos tazones de cerámica o acero en zonas tranquilas para estimular que tome más agua.',
    categoria: 'Hidratación felina',
    emoji: '💧',
  },
  {
    titulo: 'Arenero limpio y en un lugar silencioso',
    consejo:
      'Retira los desechos todos los días y lava la caja semanalmente con jabón neutro sin aromas fuertes. Un arenero limpio evita estrés y problemas urinarios.',
    categoria: 'Higiene',
    emoji: '🧼',
  },
  {
    titulo: 'Juego de caza antes de la cena',
    consejo:
      'Dedica 10 minutos con una caña o pluma antes de darle su comida nocturna. Cazar, atrapar y luego comer respeta su instinto natural y ayuda a que duerma mejor.',
    categoria: 'Enriquecimiento',
    emoji: '🪶',
  },
  {
    titulo: 'Cepillado para prevenir bolas de pelo',
    consejo:
      'Cepillar su pelaje 2 o 3 veces por semana retira el pelo suelto antes de que lo trague al acicalarse y fortalece el vínculo contigo.',
    categoria: 'Pelaje',
    emoji: '🪮',
  },
  {
    titulo: 'Rascadores verticales y horizontales',
    consejo:
      'Ubica un rascador cerca de donde duerme o de la ventana favorita. Rascar le permite estirar la espalda, liberar tensión y renovar sus uñas naturalmente.',
    categoria: 'Comportamiento',
    emoji: '🪵',
  },
  {
    titulo: 'Cuidado con plantas ornamentales en casa',
    consejo:
      'Verifica que no tengas lirios, azucenas ni dieffenbachia cerca; muchas plantas de interior son tóxicas para los gatos si muerden sus hojas.',
    categoria: 'Seguridad en casa',
    emoji: '🪴',
  },
  {
    titulo: 'Guacal visible como refugio positivo',
    consejo:
      'Deja el guacal abierto en la sala con una cobijita y premios ocasionales. Así, el día que venga a control en KAHU viajará mucho más tranquilo.',
    categoria: 'Visitas sin estrés',
    emoji: '🧳',
  },
  {
    titulo: 'Alturas seguras para observar el mundo',
    consejo:
      'A los gatos les da seguridad mirar desde lo alto. Una repisa despejada o un gimnasio cerca de la ventana reduce el aburrimiento en apartamentos.',
    categoria: 'Bienestar mental',
    emoji: '🪟',
  },
  {
    titulo: 'Vacunas y desparasitación aunque viva adentro',
    consejo:
      'Los gatos de interior también necesitan sus refuerzos anuales y control de parásitos, pues algunos virus y pulgas ingresan desde el exterior en ropa o visitas.',
    categoria: 'Medicina preventiva',
    emoji: '💉',
  },
  {
    titulo: 'Observa cambios sutiles en su apetito',
    consejo:
      'Si notas que deja comida, se esconde más de lo habitual o cambia su rutina en el arenero por más de 24 horas, escríbenos de una vez para orientarte.',
    categoria: 'Señales tempranas',
    emoji: '🩺',
  },
];

/**
 * Devuelve el consejo del día para una especie determinada.
 * Cambia automáticamente cada día calendario del sistema (y permite offset opcional para previsualizar).
 */
export function getDailyTipForPet(
  especie: Species,
  dayOffset: number = 0,
  referenceDate: Date = new Date()
): DailyTip {
  const tips = especie === 'Canino' ? DOG_TIPS : CAT_TIPS;
  const utcDayNumber = Math.floor(
    Date.UTC(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate()
    ) / 86400000
  );
  const index =
    (((utcDayNumber + dayOffset) % tips.length) + tips.length) % tips.length;
  return tips[index];
}
