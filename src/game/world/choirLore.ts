/**
 * El Coro de Plata — the two lore panels of the mandatory boss of Act 2's first part.
 * Canon: the boy is not the boss; the nana is. The name crossed out in Melchor's notebooks is
 * never written; the Moon and the Distant Star remain separate divines; no fourth wall.
 */
import type { LoreTablet } from '../types';

/** Talked-flag set once the Moon Child has climbed to the Ocular, asleep (he leaves the Barrio). */
export const NINO_CLIMB_FLAG = 'nino_luna_listened';
/** Talked-flag set when the pilgrim has told the Moon Child how a place sounds (first scene). */
export const NINO_HEARD_FLAG = 'nino_luna_heard';
/** Talked-flag set the moment the Coro breaks; wakes the Moon Child as an NPC in the Ocular. */
export const CHOIR_BROKEN_FLAG = 'moon_choir_broken';

/** Shown before the fight, once per journey. Dismissing it begins the Coro. */
export const CHOIR_INTRO_LORE: LoreTablet = {
  id: 'lore_choir_intro',
  x: 0,
  y: 0,
  title: 'El Coro de Plata',
  subtitle: 'La nana se termina sola',
  kind: 'echo',
  lines: [
    'La plata encendida barre la cúpula. Uno a uno, los cinco aros se iluminan con la misma nota, y las cuerdas del barrio contestan desde abajo. No hay nadie cantando: canta todo.',
    'Melchor, al pie del andamio, no mira la cuna: mira los aros. «El niño no canta. Le cantan. Acuérdate cuando levantes el brazo.»',
  ],
};

/** Shown once, right after the last ring shatters. The discovery card of La Nota follows it. */
export const CHOIR_WAKE_LORE: LoreTablet = {
  id: 'lore_choir_wake',
  x: 0,
  y: 0,
  title: 'El Niño de la Luna',
  subtitle: 'El último aro se apaga',
  kind: 'echo',
  lines: [
    'El quinto aro se apaga y la cúpula queda en silencio por primera vez desde que Melchor encendió la plata. En la cuna, el niño abre los ojos como quien sale de un agua muy larga.',
    '«¿Ya terminó la nana?… Yo no la empecé.»',
    'Melchor baja del andamio sin mirar la lente rota. «Nadie la empezó. Por eso importa cómo termina.»',
    'El niño bosteza. En el aire queda colgada una nota, sola, como si hubiera salido de él y no supiera volver. La coges: tiembla.',
  ],
};

/** Second scene with the boy: he asks what lies past the 27th step, and every answer is right. */
export const NINO_CLIMB_ANSWERS: Record<'sal' | 'ciclo' | 'nada', string> = {
  sal: '«Sal… Suena como el silencio cuando alguien lo guarda.»',
  ciclo: '«Entonces la nana también vuelve a empezar. Qué cansancio.»',
  nada: '«Yo tampoco. Por eso quiero soñarlo.»',
};

export const NINO_CLIMB_LINES = [
  '*(Se echa de espaldas y tararea, muy bajito, dos notas que se quedan colgadas de una tercera que no llega.)*',
  '«Esta es la parte que nadie canta. Me la enseñó el espejo… o yo al espejo.»',
  '«Ya me da sueño. Vete: quiero oírla sin que me veas.»',
];
