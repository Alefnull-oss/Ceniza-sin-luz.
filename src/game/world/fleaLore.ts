import type { LoreTablet } from '../types';

/**
 * The Avatar of the Flea (spirit of 毒雾子母刀) speaks for itself.
 *
 * Canon kept: the Avatar is the memory of a blade, not a divine — it asks for no faith and
 * gives none ("el acero no bendice"), which sits well with the bamboo valley's motto. It has
 * followers in a land so far away its name means nothing here; they rehearse its dance without
 * ever having seen it. The pilgrim is not one of them, and that is exactly why the Avatar
 * addresses them: a good performer recognises another.
 */

/** Caption beats of the 3D intro, keyed on elapsed seconds (pure so tests can read them). */
export interface MistFleaIntroCaption {
  key: string;
  subtitle?: string;
  title: string;
  /** The Avatar's own words under the title */
  line?: string;
}

export const MIST_FLEA_INTRO_DURATION = 7.4;

export function mistFleaIntroCaption(t: number, duration = MIST_FLEA_INTRO_DURATION): MistFleaIntroCaption | null {
  if (t < 2.2) {
    return { key: 'mist', subtitle: 'Santuario de la Niebla Venenosa', title: 'La niebla cobra voluntad…' };
  }
  if (t < 4.7) {
    return {
      key: 'avatar',
      subtitle: 'Espíritu de la Pulga',
      title: 'Danzante de acero perforado',
      line:
        '«Al otro lado de un mar que aquí no tiene nombre hay quienes repiten mis pasos sin haberme visto. Tú ni siquiera sabes cuáles son. Enséñame los tuyos.»',
    };
  }
  if (t < duration - 0.6) {
    return {
      key: 'blades',
      subtitle: 'Dú wù zǐ mǔ dāo',
      title: '毒雾子母刀',
      line: '«No le reces a una hoja. Que baile.»',
    };
  }
  return null;
}

/** One-time speech after the Avatar yields (shown before the weapon card). */
export const FLEA_AVATAR_RESPECT_LORE: LoreTablet = {
  id: 'lore_flea_avatar_respect',
  x: 0,
  y: 0,
  title: 'El Avatar de Acero',
  subtitle: 'El danzante baja los sables y, por primera vez, habla',
  kind: 'echo',
  lines: [
    'La niebla se posa como polvo. El Avatar de la Pulga recoge los sables perforados, los mira de nuevo y te los tiende con las dos manos, como quien devuelve una herramienta prestada.',
    '«Tengo seguidores en una tierra muy, muy lejana. Tan lejana que su nombre aquí se oye como el viento en una caña. Repiten esta danza paso a paso, cada estación, sin haberme visto nunca. Ensayan para mí, y yo no les respondo.»',
    '«Tú no me sigues. Ni sabes cómo se llama mi danza. Y aun así has llegado hasta aquí leyendo mis pasos por tu cuenta, con esa capa que ya trae su propio agujero. A los seguidores los ignoro; a ti te he tenido que corregir un movimiento.»',
    '«No te pido fe ni te la ofrezco: el acero no bendice. Pero un buen ejecutante reconoce a otro, aunque baile con capa. Quédate los sables, viajero rojo. Que te pesen más de lo que cuestan.»',
  ],
};

/** Flag recorded once the Avatar has spoken (the speech never repeats). */
export const FLEA_AVATAR_RESPECT_FLAG = 'flea_avatar_respect';
