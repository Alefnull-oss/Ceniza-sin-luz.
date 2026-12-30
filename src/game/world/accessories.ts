import type { AccessoryDef, AccessoryId } from '../types';

/**
 * Catalogue of the merchants' wares. Accessories are cosmetic and drawn on the pilgrim
 * (`playerRenderer`); they are equipped from the inventory. Food is eaten on the spot.
 */
export interface FoodDef {
  id: 'saltBread' | 'vetHoneyRoll' | 'ashBroth';
  name: string;
  price: number;
  restores: 'hp' | 'lucidez' | 'both';
  description: string;
  lore: string;
}

export const ACCESSORIES: AccessoryDef[] = [
  {
    id: 'antennaCopper',
    name: 'Antena de Cobre',
    kind: 'Accesorio · Cabeza',
    price: 30,
    description: 'Varilla de cobre con un disco pálido en la punta. Se inclina hacia donde sopla el viento, como si buscara algo que todavía no existe.',
    lore: '«La llevan los que aún miran arriba.» — oyente del Común de la Luna',
  },
  {
    id: 'saltHat',
    name: 'Sombrero de Paja de Sal',
    kind: 'Accesorio · Cabeza',
    price: 45,
    description: 'Trenzado con paja de sal y fibra de ceniza. Aquí no llueve, pero una hormiga precavida vale por dos.',
    lore: '«El que nace bajo el cielo cosido no se quita el sombrero ni bajo tierra.» — Botera Zazil',
  },
  {
    id: 'fireflyLantern',
    name: 'Farol de Luciérnaga',
    kind: 'Accesorio · Espalda',
    price: 60,
    description: 'Una luciérnaga encerrada que aceptó el trato a cambio de migas. Alumbra un poco más que tu brasa y no pide turno de guardia.',
    lore: '«Luz que se paga con migas es la única luz honrada.» — el mercader, cobrando',
  },
  {
    id: 'ashCloak',
    name: 'Manto de Ceniza Clara',
    kind: 'Accesorio · Manto',
    price: 80,
    description: 'Un manto gris claro con forro carmesí. «Así nadie te confunde con la plaga», dijo el mercader. Lo dijo para vender.',
    lore: 'Para las hormigas siempre has sido «el de la capa roja». Este manto no va a cambiar eso; a ellas les gusta tu capa roja.',
  },
  {
    id: 'jadeMask',
    name: 'Media Careta de Jade',
    kind: 'Accesorio · Rostro',
    price: 110,
    description: 'Media careta de jade del cenote, fría en la cara. Los que la usan juran que el agua les habla; el agua no responde preguntas.',
    lore: '«El jade se saca del ojo del cenote y se devuelve cuando el portador ya no tiene cara.» — Aprendiz Teya',
  },
];

export const FOOD: FoodDef[] = [
  {
    id: 'saltBread',
    name: 'Pan de Sal Negra',
    price: 8,
    restores: 'hp',
    description: 'Duro como una losa, más caliente por dentro de lo que aparenta. Restaura toda la Vitalidad.',
    lore: 'El pan del Hormiguero se hornea con la veta y se muerde con paciencia.',
  },
  {
    id: 'vetHoneyRoll',
    name: 'Bollo de Miel de Veta',
    price: 10,
    restores: 'lucidez',
    description: 'Dulce, tibio y con un regusto a cristal. Restaura toda la Lucidez.',
    lore: 'La miel sale de la veta cuando la veta está contenta, y casi nunca está contenta.',
  },
  {
    id: 'ashBroth',
    name: 'Caldo de Ceniza',
    price: 14,
    restores: 'both',
    description: 'Un tazón humeante que huele a chimenea ajena. Restaura Vitalidad y Lucidez al máximo.',
    lore: 'La receta la trajo un viajero del este que se aburrió de las ciudades grandes.',
  },
];

export const ALL_ACCESSORY_IDS: AccessoryId[] = ACCESSORIES.map((a) => a.id);

export function getAccessory(id: string | null | undefined): AccessoryDef | null {
  if (!id) return null;
  return ACCESSORIES.find((a) => a.id === id) ?? null;
}

export function getFood(id: string): FoodDef | null {
  return FOOD.find((f) => f.id === id) ?? null;
}

/** Naureis dropped by a defeated enemy, by kind (0 = no drop). Only the Act 2 fauna and ants carry coins. */
export function naureisDroppedFor(kind: string): number {
  switch (kind) {
    case 'crystalMite':
      return 1 + Math.floor(Math.random() * 2);
    case 'cenoteSkimmer':
    case 'antZealot':
      return 2 + Math.floor(Math.random() * 3);
    case 'shieldAnt':
    case 'moonAcolyte':
      return 3 + Math.floor(Math.random() * 3);
    case 'crimsonBrute':
    case 'crystalScarab':
      return 5 + Math.floor(Math.random() * 4);
    default:
      return 0;
  }
}
