import type { SaveData } from './types';

export type EchoKey = 'voice' | 'step' | 'silence';

export interface Act2ProgressState {
  act2Beat0Seen: boolean;
  echoVoice: boolean;
  echoStep: boolean;
  echoSilence: boolean;
  moonChoirDefeated: boolean;
  laNotaFound: boolean;
  boatRecovered: boolean;
  tideReaderReady: boolean;
  aqueductGateOpened: boolean;
  saltSeaReady: boolean;
  /** The trial on the salt mirrors is heard */
  sovereignDefeated: boolean;
}

export interface EchoBannerPayload {
  kicker: string;
  title: string;
  subtitle: string;
  tone: 'silver' | 'crimson' | 'jade';
}

export const EMPTY_ACT2_PROGRESS: Act2ProgressState = {
  act2Beat0Seen: false,
  echoVoice: false,
  echoStep: false,
  echoSilence: false,
  moonChoirDefeated: false,
  laNotaFound: false,
  boatRecovered: false,
  tideReaderReady: false,
  aqueductGateOpened: false,
  saltSeaReady: false,
  sovereignDefeated: false,
};

/** How many of the three echoes of the lullaby the player has gathered (0..3). */
export function countAct2Echoes(state: Pick<Act2ProgressState, 'echoVoice' | 'echoStep' | 'echoSilence'>): number {
  return (state.echoVoice ? 1 : 0) + (state.echoStep ? 1 : 0) + (state.echoSilence ? 1 : 0);
}

/** Beat 3 unlocks when the player knows at least 2 echoes OR has already entered the Lunar East. */
export function isMelchorBeat3Ready(
  state: Pick<Act2ProgressState, 'echoVoice' | 'echoStep' | 'echoSilence'>,
  visitedMoonEast: boolean
): boolean {
  return countAct2Echoes(state) >= 2 || visitedMoonEast;
}

/** How many Beat 4 toll pieces are ready for crossing to the Mar de Sal (Act 2.5). */
export function countSaltSeaToll(
  state: Pick<Act2ProgressState, 'boatRecovered' | 'tideReaderReady' | 'aqueductGateOpened'>
): number {
  return (state.boatRecovered ? 1 : 0) + (state.tideReaderReady ? 1 : 0) + (state.aqueductGateOpened ? 1 : 0);
}

/** True when every Act 2 gate is cleared and the boat is ready to cross to Act 2.5 (Mar de Sal). */
export function isSaltSeaCrossingReady(state: Act2ProgressState): boolean {
  return state.laNotaFound && state.boatRecovered && state.tideReaderReady && state.aqueductGateOpened;
}

/** Human-readable eastern map label for WorldMapModal (always reflects real Act 2 progress). */
export function getSaltSeaMapLabel(state: Act2ProgressState): { title: string; subtitle: string; ready: boolean } {
  if (state.sovereignDefeated) {
    return {
      title: 'La cuna ↓',
      subtitle: 'Bajo los espejos',
      ready: true,
    };
  }
  if (isSaltSeaCrossingReady(state)) {
    return {
      title: 'Mar de Sal →',
      subtitle: 'Barca lista',
      ready: true,
    };
  }
  if (state.laNotaFound) {
    const toll = countSaltSeaToll(state);
    return {
      title: 'Mar de Sal →',
      subtitle: `Peaje ${toll}/3 · Con La Nota`,
      ready: false,
    };
  }
  const echoes = countAct2Echoes(state);
  if (echoes > 0 || state.act2Beat0Seen) {
    return {
      title: 'Mar de Sal →',
      subtitle: echoes >= 2 ? 'Sin barca · Ve al Ocular' : `Sin barca · Ecos ${echoes}/3`,
      ready: false,
    };
  }
  return {
    title: 'Mar de Sal →',
    subtitle: 'Sin barca',
    ready: false,
  };
}

export type EchoEvent = 'beat0' | 'echoVoice' | 'echoStep' | 'echoSilence' | 'laNota' | 'feverHalted' | 'saltSeaReady';

export interface EchoBannerContext {
  /** Echoes gathered when the banner fires (1..3); the banner names the count, not a fixed order */
  echoCount?: number;
  /** True when the pilgrim carries 毒雾子母刀: then the hum lives in the hoja menor */
  hasSabers?: boolean;
}

/**
 * Zone-style banner shown when a major Act 2 milestone triggers. The banners point (a question,
 * an observation); they never hand over the answer.
 */
export function getEchoBanner(event: EchoEvent, context: EchoBannerContext = {}): EchoBannerPayload {
  const ordinal = ['I', 'II', 'III'][Math.max(0, Math.min(2, (context.echoCount ?? 1) - 1))];
  switch (event) {
    case 'beat0':
      return {
        kicker: 'Pregunta del este',
        title: '¿Qué canta al este?',
        subtitle: context.hasSabers ? 'La hoja menor zumba, apuntando al este.' : 'Un zumbido bajo se cuela desde el este.',
        tone: context.hasSabers ? 'jade' : 'silver',
      };
    case 'echoVoice':
      return {
        kicker: `Eco ${ordinal} de III`,
        title: 'La Voz',
        subtitle: 'Los marcados duermen tarareando la misma mitad.',
        tone: 'crimson',
      };
    case 'echoStep':
      return {
        kicker: `Eco ${ordinal} de III`,
        title: 'El Paso',
        subtitle: 'Los sables guardan un compás que no es tuyo.',
        tone: 'jade',
      };
    case 'echoSilence':
      return {
        kicker: `Eco ${ordinal} de III`,
        title: 'El Silencio',
        subtitle: 'Algo bajo el agua quieta escuchó la nana.',
        tone: 'silver',
      };
    case 'laNota':
      return {
        kicker: 'La nana se rompió',
        title: 'La Nota',
        subtitle: 'La mitad que nadie cantó, hecha objeto.',
        tone: 'silver',
      };
    case 'feverHalted':
      return {
        kicker: 'Deuda de la Veta',
        title: 'Compuertas Abiertas',
        subtitle: 'La fiebre descansa una estación.',
        tone: 'crimson',
      };
    case 'saltSeaReady':
      return {
        kicker: 'Rumbo al este',
        title: 'Barca Lista',
        subtitle: 'El canal tira hacia el Mar de Sal.',
        tone: 'silver',
      };
  }
}

/** Extract safe Act 2 defaults from a loaded SaveData record. */
export function extractAct2ProgressFromSave(save: Partial<SaveData> | null | undefined): Act2ProgressState {
  if (!save) return { ...EMPTY_ACT2_PROGRESS };
  return {
    act2Beat0Seen: Boolean(save.act2Beat0Seen),
    echoVoice: Boolean(save.echoVoice),
    echoStep: Boolean(save.echoStep),
    echoSilence: Boolean(save.echoSilence),
    moonChoirDefeated: Boolean(save.moonChoirDefeated),
    laNotaFound: Boolean(save.laNotaFound),
    boatRecovered: Boolean(save.boatRecovered),
    tideReaderReady: Boolean(save.tideReaderReady),
    aqueductGateOpened: Boolean(save.aqueductGateOpened),
    saltSeaReady: Boolean(save.saltSeaReady),
    sovereignDefeated: Boolean(save.sovereignDefeated),
  };
}
