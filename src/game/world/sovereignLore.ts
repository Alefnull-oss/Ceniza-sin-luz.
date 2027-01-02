/**
 * El Oidor de la Cuna — the final boss of Act 2: the trial for the death of the melody.
 * Canon: the accusation is literally true — every charge is read from what the pilgrim really did
 * (the bell knight, the dome's watcher, the Harkenbell). ÉL is never named. The Oidor speaks of his
 * own only in the future. The closing panel holds the first answer of ÉL in the whole game: a very
 * small voice completing the lullaby through the stolen bell. No fourth wall.
 */
import type { LoreTablet, StarmakerChoice } from '../types';

/** The two panels of the hearing, in order (the controller chains them and begins the fight) */
export const SOVEREIGN_AUDIENCE_IDS = ['lore_sovereign_audience_1', 'lore_sovereign_audience_2'] as const;

/** Talked-flag set once the hearing has been read: a pilgrim who falls is not read the charges twice */
export const SOVEREIGN_AUDIENCE_FLAG = 'sovereign_audience_read';

/** Talked-flag set once the closing panel has been shown (the Oidor kneels in the salt from then on). */
export const SOVEREIGN_HEARD_FLAG = 'sovereign_sentence_heard';

/** The three charges of the trial, in the order they are read */
export type SovereignCharge = 'guard' | 'voice' | 'answer';

export interface SovereignChargesInput {
  towerBossDefeated: boolean;
  domeWatcherKilled: boolean;
  hasHarkenbell: boolean;
  starmakerChoice: StarmakerChoice;
}

/** What the save says the pilgrim did: one charge per true flag, never invented, never dropped. */
export function getSovereignCharges(input: SovereignChargesInput): SovereignCharge[] {
  const charges: SovereignCharge[] = [];
  if (input.towerBossDefeated) charges.push('guard');
  if (input.domeWatcherKilled) charges.push('voice');
  if (input.hasHarkenbell) charges.push('answer');
  return charges;
}

/** The line the Oidor adds for whoever admitted — or denied — being a Starmaker */
export function getSovereignStarmakerLine(choice: StarmakerChoice): string {
  if (choice === 'yes') return '«¿De los nuestros? Entonces el robo fue apostasía. Serás juzgado como desertor, que es peor.»';
  if (choice === 'no') return '«Un extraño. Peor: un extraño con la voz de nuestra torre colgada del cinto.»';
  return '«El que no responde, ya estaba del lado del llanto.»';
}

/**
 * The hearing, in two panels: the pilgrim's arrival on the mirrors and the Oidor's question, then
 * the sentence. Every charge is interpolated from the real flags of the journey.
 */
export function buildSovereignAudience(input: SovereignChargesInput): { approach: LoreTablet; sentence: LoreTablet } {
  const charges = getSovereignCharges(input);
  const chargeLines: string[] = [];
  if (charges.length === 0) {
    chargeLines.push('«Nada de lo hecho en la torre huele en ti. Y sin embargo la sal te trae hasta mí.»');
  } else {
    if (charges.includes('guard')) chargeLines.push('«Tú mataste al que la guardaba.»');
    chargeLines.push(
      charges.includes('voice')
        ? '«Vacío dejaste la cúpula: el último que cantó entero murió por tu mano.»'
        : '«La cúpula quedó muda, y nadie canta entero. No fue mano tuya, y aun así la nana no cierra.»'
    );
    chargeLines.push(
      charges.includes('answer')
        ? '«Y te llevaste la respuesta de ÉL colgada del cinto, como si fuera un arma.»'
        : '«Y la respuesta de ÉL anda suelta en manos ajenas.»'
    );
  }

  return {
    approach: {
      id: SOVEREIGN_AUDIENCE_IDS[0],
      x: 0,
      y: 0,
      title: 'El Oidor de la Cuna',
      subtitle: 'Los que Serán · la orilla de la sal',
      kind: 'echo',
      lines: [
        'En los espejos de sal no hay dónde esconderse: tu perfil viaja reflejado de horizonte a horizonte. Alguien viene caminando por el tuyo.',
        'Es altísimo, un insecto palo parado en dos patas, con láminas de plata chapadas una sobre otra, una esfera de cristal sobre la cabeza y una cresta de sol que le cubre el cuerpo. Estrellas falsas cuelgan de su armadura como reliquias. Se detiene. Tú también.',
        '«Cruzaste la sal. Entonces cargas algo que la sal no calla. (Se acerca, sin ver aún tu cinto.) Del otro lado vengo, donde ÉL espera. Vine a oír qué mano apagó la melodía de la torre. ¿La oíste tú, caminante? ¿La campana que contestaba?»',
      ],
    },
    sentence: {
      id: SOVEREIGN_AUDIENCE_IDS[1],
      x: 0,
      y: 0,
      title: 'El proceso está oído',
      subtitle: 'Los que Serán · la sentencia',
      kind: 'echo',
      lines: [
        charges.includes('answer')
          ? 'La Harkenbell, que siempre zumba bajito, le contesta. Reconoce la voz de la torre, colgada de un ladrón. (Un silencio tan largo que la sal cruje al llenarlo.)'
          : 'No llevas nada que le conteste, pero la sal sí: guarda el eco de cada golpe que diste en la torre. (Un silencio tan largo que la sal cruje al llenarlo.)',
        ...chargeLines,
        `«¡Por tu culpa llora! ¡Por tu culpa la nana no cierra! ¡Estás arruinando el nacimiento del mundo nuevo!» ${getSovereignStarmakerLine(input.starmakerChoice)}`,
        '«Culpable. Culpable. Culpable de silencio. La sentencia la dicta ÉL, con mi boca.»',
      ],
    },
  };
}

/** Shown once, right after the sentence falls. The discovery card of El Veredicto Caído follows it. */
export const SOVEREIGN_CLOSING_LORE: LoreTablet = {
  id: 'lore_sovereign_closing',
  x: 0,
  y: 0,
  title: 'La sentencia se cae sola',
  subtitle: 'Los que Serán · la respuesta',
  kind: 'echo',
  lines: [
    'Se queda de rodillas en la sal, con la esfera baja y los cuatro brazos abiertos, como quien dicta un veredicto y se le escapa de las manos. Su boca sigue la letanía: culpable, culpable…',
    'Y entonces la Harkenbell contesta. No a ti: a él. Una voz muy pequeña sale de la campana robada y canta, entera, la parte de la nana que faltaba.',
    '«(Muy despacio, casi riendo, casi llorando.) El llanto… el llanto era una canción buscando manos. Y seremos recordados como los que custodiaron la espera… cuando la espera solo quería irse.»',
    '«(Una reverencia: a la cuna, no a ti.) Los que Serán… seremos. Pero ya no al lado del trono. Al lado del mundo. Qué castigo tan parecido a la gracia.»',
    'Bajo la sal, algo deja de llorar. El cielo verdadero respira más despacio. La cuna está debajo, y se abrirá cuando el mundo termine de nacer.',
  ],
};

/** The card that follows the closing panel */
export const SOVEREIGN_DISCOVERY = {
  title: 'El Veredicto Caído',
  subtitle: 'Los que Serán · la nana se completa',
  description:
    'El Oidor oyó a ÉL contestar a la campana robada, y su sentencia se cayó sola.\nBajo la sal, el llanto cambió: ahora es una canción con manos.\nLa cuna espera debajo de los espejos.',
  kind: 'relic' as const,
};

/** Shown when the pilgrim boards before Zazil has readied the boat */
export const SALT_BOAT_SHUT_LINES: string[] = [
  '«Aquí dejamos la última barca amarrada con brea. Solo espera a alguien que traiga la nota correcta.»',
  'La brea está fresca, pero el remo no: la barca duerme. Zazil, la botera del canal, sabe qué le falta antes de zarpar al Mar de Sal.',
];

/** Brief hints over the arena, in the world's voice: what the attack does and how to answer it */
export const SOVEREIGN_CUES = {
  screech: 'El chirrido siembra clavos donde estás parado. Camina.',
  stagger: 'La esfera se quiebra: las láminas ceden. Golpea las ranuras.',
  aura: 'Se planta: no se le puede tocar. La onda corre rasante: salta.',
  grooves: 'Las ranuras se abren con el golpe. Ahora.',
  tentacles: 'La sal se acuerda de ti: los tentáculos salen donde pisaste.',
} as const;

export const SOVEREIGN_DEATH_MESSAGE = 'La sentencia del Oidor cayó sobre ti antes de que ÉL contestara.';

/** The Oidor's name and title on the boss bar */
export const SOVEREIGN_NAME = 'El Oidor de la Cuna';
export const SOVEREIGN_TITLE = 'El que Será Soberano de una Estrella';
