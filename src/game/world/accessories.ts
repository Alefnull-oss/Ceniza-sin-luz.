import type { AccessoryDef, AccessoryId, FoodId, ShopKeeper } from '../types';

/**
 * Catalogue of the merchants' wares. Accessories are cosmetic and drawn on the pilgrim
 * (`playerRenderer` / `swimRenderer`); they are equipped from the inventory. Food is eaten on
 * the spot. `soldBy` decides whose stall carries what: Kan (the Hormiguero and its Aldea) or
 * Kenji (the Ciudad del Bambú); `both` is caravan goods both stock.
 */
export interface FoodDef {
  id: FoodId;
  name: string;
  price: number;
  restores: 'hp' | 'lucidez' | 'both';
  soldBy: ShopKeeper | 'both';
  description: string;
  lore: string;
}

export const ACCESSORIES: AccessoryDef[] = [
  {
    id: 'antennaCopper',
    name: 'Antena de Cobre',
    kind: 'Accesorio · Cabeza',
    price: 30,
    soldBy: 'kan',
    description: 'Varilla de cobre con un disco pálido en la punta. Se inclina hacia donde sopla el viento, como si buscara algo que todavía no existe.',
    lore: '«La llevan los que aún miran arriba.» — oyente del Común de la Luna',
  },
  {
    id: 'saltHat',
    name: 'Sombrero de Paja de Sal',
    kind: 'Accesorio · Cabeza',
    price: 45,
    soldBy: 'kan',
    description: 'Trenzado con paja de sal y fibra de ceniza. Aquí no llueve, pero una hormiga precavida vale por dos.',
    lore: '«El que nace bajo el cielo cosido no se quita el sombrero ni bajo tierra.» — Botera Zazil',
  },
  {
    id: 'fireflyLantern',
    name: 'Farol de Luciérnaga',
    kind: 'Accesorio · Espalda',
    price: 60,
    soldBy: 'kan',
    description: 'Una luciérnaga encerrada que aceptó el trato a cambio de migas. Alumbra un poco más que tu brasa y no pide turno de guardia.',
    lore: '«Luz que se paga con migas es la única luz honrada.» — el mercader, cobrando',
  },
  {
    id: 'ashCloak',
    name: 'Manto de Ceniza Clara',
    kind: 'Accesorio · Manto',
    price: 80,
    soldBy: 'kan',
    description: 'Un manto gris claro con forro carmesí. «Así nadie te confunde con la plaga», dijo el mercader. Lo dijo para vender.',
    lore: 'Para las hormigas siempre has sido «el de la capa roja». Este manto no va a cambiar eso; a ellas les gusta tu capa roja.',
  },
  {
    id: 'jadeMask',
    name: 'Media Careta de Jade',
    kind: 'Accesorio · Rostro',
    price: 110,
    soldBy: 'both',
    description: 'Media careta de jade del cenote, fría en la cara. Los que la usan juran que el agua les habla; el agua no responde preguntas.',
    lore: '«El jade se saca del ojo del cenote y se devuelve cuando el portador ya no tiene cara.» — Aprendiz Teya',
  },

  // ── Puesto de Kenji · Ciudad del Bambú ──
  {
    id: 'omamoriCharm',
    name: 'Omamori de Nudo de Bambú',
    kind: 'Accesorio · Cintura',
    price: 25,
    soldBy: 'kenji',
    description: 'Saquito brocado con un nudo por dentro. Kenji insiste en que no invoca a nadie: solo sirve para acordarse de volver a casa.',
    lore: '«Aquí no pedimos favores a arriba. Un nudo bien hecho y a trabajar.» — Artesano Haru',
  },
  {
    id: 'bambooKasa',
    name: 'Kasa de Bambú Tejida',
    kind: 'Accesorio · Cabeza',
    price: 35,
    soldBy: 'kenji',
    description: 'Sombrero cónico trenzado con tiras de bambú tierno por Sora, la tejedora. Ancho arriba, discreto abajo: como la gente de aquí.',
    lore: '«Con esto no te moja la lluvia porque aquí no llueve, pero sirve de bandeja si te invitan a dango.» — Vecina Sora',
  },
  {
    id: 'koiSash',
    name: 'Faja de Carpa',
    kind: 'Accesorio · Cintura',
    price: 55,
    soldBy: 'kenji',
    description: 'Faja roja y blanca tejida con el dibujo de una carpa remontando la corriente. Mochi dice que la suya se parece a Nori.',
    lore: '«Las carpas remontan la corriente. Nosotros la esquivamos y seguimos andando.» — Pequeño Mochi',
  },
  {
    id: 'chochinLantern',
    name: 'Farol de Chōchin',
    kind: 'Accesorio · Espalda',
    price: 70,
    soldBy: 'kenji',
    description: 'Farol de papel de arroz pegado por Haru, colgado de una caña. No lo apaga el viento porque aquí abajo no sopla: así lo vende él.',
    lore: '«Papel de arroz, varilla de bambú y nada de plegarias. Y aun así alumbra.» — Artesano Haru, Maestro de Faroles',
  },
  {
    id: 'kitsuneMask',
    name: 'Careta de Zorro de Papel',
    kind: 'Accesorio · Rostro',
    price: 90,
    soldBy: 'kenji',
    description: 'Careta blanca de zorro con pinturas rojas, traída por una caravana del este. Te la cuelgan del lado de la cabeza «por si vuelven las pulgas».',
    lore: '«El zorro de papel no engaña a nadie. Es de papel.» — Kenji, negociando',
  },
];

export const FOOD: FoodDef[] = [
  {
    id: 'saltBread',
    name: 'Pan de Sal Negra',
    price: 8,
    restores: 'hp',
    soldBy: 'kan',
    description: 'Duro como una losa, más caliente por dentro de lo que aparenta. Restaura toda la Vitalidad.',
    lore: 'El pan del Hormiguero se hornea con la veta y se muerde con paciencia.',
  },
  {
    id: 'vetHoneyRoll',
    name: 'Bollo de Miel de Veta',
    price: 10,
    restores: 'lucidez',
    soldBy: 'kan',
    description: 'Dulce, tibio y con un regusto a cristal. Restaura toda la Lucidez.',
    lore: 'La miel sale de la veta cuando la veta está contenta, y casi nunca está contenta.',
  },
  {
    id: 'ashBroth',
    name: 'Caldo de Ceniza',
    price: 14,
    restores: 'both',
    soldBy: 'kan',
    description: 'Un tazón humeante que huele a chimenea ajena. Restaura Vitalidad y Lucidez al máximo.',
    lore: 'La receta la trajo un viajero del este que se aburrió de las ciudades grandes.',
  },
  {
    id: 'bambooDango',
    name: 'Dango de Brotes de Bambú',
    price: 9,
    restores: 'lucidez',
    soldBy: 'kenji',
    description: 'Tres bolitas verdes ensartadas en una caña, dulces y un poco gomosas. Restaura toda la Lucidez.',
    lore: 'El puesto de la plaza los hace con brotes de la mañana; para la tarde ya están duros como piedras pequeñas.',
  },
  {
    id: 'bambooTea',
    name: 'Té de Hojas de Bambú',
    price: 8,
    restores: 'hp',
    soldBy: 'kenji',
    description: 'Un tazón verde y humeante que la Maestra Hana sirve «para el cuerpo, no para el alma, que eso no lo cobro». Restaura toda la Vitalidad.',
    lore: 'El té de la casa devuelve el ánimo a cualquiera menos al que ya lo tenía.',
  },
  {
    id: 'takenokoBowl',
    name: 'Cuenco de Brotes al Vapor',
    price: 14,
    restores: 'both',
    soldBy: 'kenji',
    description: 'Brotes tiernos de bambú sobre arroz, con una pizca de sal del cenote. Restaura Vitalidad y Lucidez al máximo.',
    lore: 'La cosecha de brotes salió buena este año: hasta los guardias comieron dos.',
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

/** True when the given merchant's stall carries this ware (`both` = caravan goods both stock). */
export function accessorySoldBy(item: AccessoryDef, keeper: ShopKeeper): boolean {
  return item.soldBy === 'both' || item.soldBy === keeper;
}

export function foodSoldBy(food: FoodDef, keeper: ShopKeeper): boolean {
  return food.soldBy === 'both' || food.soldBy === keeper;
}

/** Stall dressing for the shop panel, per merchant. */
export const SHOP_INFO: Record<ShopKeeper, { title: string; foodLabel: string; accessoryLabel: string; quotes: string[] }> = {
  kan: {
    title: 'Tienda del Mercader Kan',
    foodLabel: 'Comida del Hormiguero',
    accessoryLabel: 'Accesorios · se equipan desde el inventario',
    quotes: [
      '«Yo no pregunto de dónde vienes. Yo pregunto si pagas en Naureis.»',
      '«Toca todo lo que quieras. Lo que se rompe, se cuenta.»',
      '«Comida hecha aquí, accesorios de muy lejos. Todo sale de la misma bolsa.»',
      '«Si no tienes Naureis, la fauna de la veta los traga. Digo yo.»',
    ],
  },
  kenji: {
    title: 'Puesto del Mercader Kenji',
    foodLabel: 'Cocina de la Ciudad del Bambú',
    accessoryLabel: 'Accesorios del valle · se equipan desde el inventario',
    quotes: [
      '«Especias de acá, papel de arroz de allá, y un nudo que no invoca a nadie. Todo a precio de vecino.»',
      '«Si lo tocas y te gusta, cómpralo. Si lo tocas y no te gusta, también estaba tocado.»',
      '«La caravana trae tres cosas: jade, máscaras y rumor. Del rumor no me quedo con nada.»',
      '«Aquí no se regatea con dioses: se regatea conmigo, y yo sí contesto.»',
    ],
  },
};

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
    case 'loomAutomaton':
      return 3 + Math.floor(Math.random() * 3);
    case 'tuningMoth':
      return 2 + Math.floor(Math.random() * 3);
    case 'crimsonBrute':
    case 'crystalScarab':
    case 'prismaticSentinel':
      return 5 + Math.floor(Math.random() * 4);
    default:
      return 0;
  }
}
