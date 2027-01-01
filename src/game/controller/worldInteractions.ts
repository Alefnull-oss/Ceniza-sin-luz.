import { countSaltSeaToll, isMelchorBeat3Ready, isSaltSeaCrossingReady } from '../act2Progress';
import { CHOIR_BROKEN_FLAG, NINO_CLIMB_ANSWERS, NINO_CLIMB_FLAG, NINO_CLIMB_LINES, NINO_HEARD_FLAG } from '../world/choirLore';
import { rectsOverlap } from '../physics';
import type { CompanionState, DialogueOption, NpcDef, PickupItem, RoomId } from '../types';
import { restoreCompanion } from './companionSystem';
import { spawnEnemiesForRoom } from './enemySystem';
import { startHotSpring } from './services';
import type { ControllerContext } from './types';

const HARKENBELL_COMPANION_QUESTION: {
  title: string;
  lines: string[];
  options: DialogueOption[];
} = {
  title: 'Una campana desconocida',
  lines: [
    '¡Oye, espera un segundo, hermano de ceniza! ¿Qué es esa campana tan rara de bronce y plata que llevas colgando del manto?',
    'No la tenías antes de perderte allá arriba… dime la verdad: ¿a dónde fuiste y de dónde sacaste esa campana?',
  ],
  options: [
    {
      id: 'opt_comp_bell_tower',
      label: 'Subí a la Atalaya y vencí al Vigía',
      tone: 'curious',
      recordsFlags: ['companion_bell_asked', 'companion_bell_tower'],
      nextSubtitle: 'El secreto de la Atalaya Plateada',
      nextLines: [
        '¿Hasta la mismísima Atalaya Plateada…? Con razón sentí zumbar todo el aire desde aquí abajo.',
        'Así que el Vigía de la Cúpula escuchaba raíces blancas subiendo hacia la Estrella Lejana… qué escalofrío me recorre las seis patas.',
        'Guarda bien esa campana, hermano. No suena como el acero común; vibra como si las falsas estrellas la recordaran.',
      ],
    },
    {
      id: 'opt_comp_bell_secret',
      label: 'La tomé en una cúpula silenciosa',
      tone: 'warning',
      recordsFlags: ['companion_bell_asked', 'companion_bell_secret'],
      nextSubtitle: 'Bronce de mal augurio',
      nextLines: [
        '¿Una cúpula tan alta que ni el viento entra…? Ya veo por qué prefieres no darme muchos detalles.',
        'Tiene una hendidura plateada que parece un ojo cerrado. Me da mala espina, la verdad… aunque si abre paso en la oscuridad, valdrá la pena.',
        'Solo ten cuidado cuando la hagas tañer en estas cuevas: todo lo vivo aquí abajo reacciona a su eco.',
      ],
    },
  ],
};

const TOWN_BELL_REACTIONS: Record<string, { labelSubtitle: string; lines: string[]; reminder: string }> = {
  npc_vecino_puerta: {
    labelSubtitle: 'Espanto en el umbral',
    lines: [
      '¡Puaj! ¡Guarda esa campana tan fea y lúgubre antes de que la hagas sonar dentro de mi sala sin puerta!',
      'Tiene una grieta que parece un ojo partido mirándome fijo… y huele a bronce viejo y a velorio. No me la vuelvas a enseñar.',
    ],
    reminder: '¿Sigues cargando esa campana horrible en el cinto? Al menos tápala con tu manto mientras estés en mi sala.',
  },
  npc_marta: {
    labelSubtitle: 'Rechazo de la costurera',
    lines: [
      '¡Ay, por los telares! ¡No nos enseñes esa campana tan fea, pequeño!',
      'Parece arrancada de la garganta de un santo loco. Aléjala de mis telas antes de que la plata fría les contagie ese zumbido.',
    ],
    reminder: 'Sigo viendo la sombra de esa campana fea bajo tu capa… cúbrela bien, por favor.',
  },
  npc_lia: {
    labelSubtitle: 'Escalofrío junto a la vela',
    lines: [
      '¡Quita, quita! ¡No me enseñes esa campana tan fea!',
      'Hasta la llama de mi vela se encogió cuando la sacaste… parece una cabeza de hierro mirándonos sin pestañear.',
    ],
    reminder: 'Por favor no toques esa campana fea aquí adentro; ya bastante miedo dan los ojos del cielo ahí fuera.',
  },
  npc_barrendero: {
    labelSubtitle: 'Desagrado en la plaza',
    lines: [
      '¡Aparta ese cacharro tan feo y maldito de mi vista!',
      'Bastante cuesta ya barrer ceniza bajo este cielo que nos mira sin parpadear como para que encima andes presumiendo una campana de velorio.',
    ],
    reminder: 'Guarda esa campana lúgubre lejos de mi escoba, muchacho.',
  },
  npc_ultimo_peregrino: {
    labelSubtitle: 'Advertencia bajo la venda',
    lines: [
      'Esa campana de bronce partido… ¡escóndela bajo el manto, viajero! Es la Harkenbell de la Cúpula.',
      'Es un objeto tétrico e impío. Que nadie en esta aldea muerta la vea ni oiga su tañido: despierta por igual lo que duerme arriba y la fiebre roja de abajo.',
    ],
    reminder: 'Mantén oculta esa campana profana mientras camines entre los pocos vecinos que quedan en pie.',
  },
};

export function buildCompanionDialogue(
  ctx: ControllerContext,
  comp: CompanionState
): { title: string; lines: string[]; options?: DialogueOption[] } {
  if (ctx.bossDefeated && !ctx.talkedNpcs.has('companion_post_boss')) {
    ctx.talkedNpcs.add('companion_post_boss');
    const wearNote =
      comp.hp <= 2 || comp.action === 'ko'
        ? 'Ay… esa bestia me dio un par de zarpazos que casi me doblan las patas, y el aceite de mi lámpara quedó tiritando, pero valió cada chispa.'
        : comp.action === 'tired'
          ? 'Uf… dame un segundo para recuperar el aliento. Saltar y barrer con esta lámpara pesada sí que cansa.'
          : 'Para haber empezado charlando en una aldea vacía, vaya dúo que hacemos con tu mandoble y mi lámpara.';
    return {
      title: 'Victoria sobre la cuna',
      lines: [
        '¡Por todas las cenizas… cayó! Todavía siento el zumbido de esos hilos en las seis patas.',
        'Esa pobre criatura sufría bajo la plaga escarlata, atrapada en su propia cuna. Al menos nuestra llama y tu filo le dieron descanso.',
        wearNote,
        'El portón del este hacia el observatorio ya está abierto. Cuando quieras, sígueme para ver qué oculta el horizonte.',
      ],
    };
  }

  if (comp.action === 'ko') {
    return {
      title: 'Magullado y agotado',
      lines: [
        'Ugh… mis patas todavía están entumecidas por ese golpe. Necesito unos instantes en el suelo antes de volver a saltar.',
        'Si pasamos por algún brasero encendido, su calor me devolverá las fuerzas en seguida.',
      ],
    };
  }

  if (comp.action === 'tired') {
    return {
      title: 'Recuperando el aliento',
      lines: [
        'Dame un respiro… uff… estirar las patas como resorte para seguirte el doble salto me deja sin aire.',
        'Ya casi recupero el ritmo. En un momento vuelvo a agitar la lámpara.',
      ],
    };
  }

  if (comp.hp <= 2) {
    return {
      title: 'Caparazón herido',
      lines: [
        'Recibí varios golpes duros en el camino… siento el caparazón agrietado.',
        'No te preocupes, sigo en pie mientras quede una brasa en mi lámpara, aunque un descanso en un brasero no me vendría nada mal.',
      ],
    };
  }

  if (ctx.hasHarkenbell && !ctx.talkedNpcs.has('companion_bell_asked')) {
    return {
      title: HARKENBELL_COMPANION_QUESTION.title,
      lines: HARKENBELL_COMPANION_QUESTION.lines,
      options: HARKENBELL_COMPANION_QUESTION.options,
    };
  }

  if (
    ctx.domeWatcherKilled &&
    !ctx.talkedNpcs.has('companion_dark_sky') &&
    (ctx.room.biome === 'sky' ||
      ctx.room.biome === 'sanctuary' ||
      ctx.room.biome === 'desert' ||
      ctx.room.biome === 'ruins' ||
      ctx.room.biome === 'ribs')
  ) {
    ctx.talkedNpcs.add('companion_dark_sky');
    return {
      title: 'Cielo inmóvil',
      lines: [
        '¿Alzaste la vista desde que bajaste de la torre…? El cielo se volvió mucho más oscuro y pesado.',
        'Las luces falsas dejaron de parpadear. Siento como si cientos de pupilas nos siguieran a cada paso… caminemos atentos, hermano.',
      ],
    };
  }

  const preBossRoomLines: Partial<Record<RoomId, string[]>> = {
    dunas_origen: [
      'A cielo abierto el viento apaga cualquier antorcha común, pero el bronce de mi lámpara resiste.',
      'Si subes a los salientes altos con el doble salto, estirar mis patas me cuesta algo de aliento, ¡pero te sigo!',
    ],
    ruina_vigia: [
      'Estas columnas rotas crujen cuando salto de una a otra. Vigila las polillas desde arriba.',
    ],
    puente_costillas: [
      'Estos huesos gigantes… ¿qué clase de criatura tuvo costillas del tamaño de una avenida?',
    ],
    camara_arana: [
      'Qué silencio más denso… prepara tu filo, la dueña de esta cuna está muy cerca.',
    ],
    fosa_sal: [
      'Aquí abajo el aire es espeso y frío. Qué bueno que mi lámpara alumbra entre tanta sal.',
    ],
    pasaje_seda: [
      'Cuánta seda negra… mis patas se sienten nerviosas aquí abajo, pero no me separo.',
    ],
    cripta_olvidada: [
      'Tumbas viejas y sellos olvidados. Caminemos con tiento.',
    ],
    observatorio_roto: [
      'Desde este mirador las falsas estrellas casi nos rozan el capuchón… qué sensación tan extraña.',
    ],
    osario_cordyceps: [
      'Esos insectos muertos tienen tallos blancos saliendo de la nuca… ¡brillan exactamente igual que las estrellas falsas!',
    ],
    invernadero_micelio: [
      'Celdas de cultivo… aquí fue donde los Starmakers aprendieron a convertir huéspedes en luceros muertos.',
    ],
  };

  if (ctx.bossDefeated) {
    const postRoomLines: Partial<Record<RoomId, string[]>> = {
      ...preBossRoomLines,
      camara_arana: [
        'Sin los gritos de la araña, esta cuna parece casi en paz… aunque esas perlas colgantes arriba me siguen dando escalofríos.',
      ],
      observatorio_roto: [
        'Qué calma tan fría entre estos bronces rotos… y si escuchas bien detrás del muro del fondo, parece crujir algo seco y vivo a la vez.',
      ],
      santuario_ojos: [
        'Vaya cristalera… desde aquí se ve todo el mar de sal negra. Ese telescopio apunta justo hacia las falsas estrellas.',
      ],
      nido_estelar: [
        ctx.domeWatcherKilled
          ? 'Desde que bajaste de la Atalaya, todas esas falsas estrellas nos miran fijas en silencio. Pensemos bien nuestro próximo paso, hermano.'
          : 'Míralas de cerca… no son estrellas de verdad. Son ojos cosidos con hilos sobre nuestras cabezas.',
        'Pase lo que pase, llegamos hasta el corazón de la bóveda juntos, hermano de ceniza.',
      ],
      osario_cordyceps: [
        '¡Puaj! ¿Ves esos caparazones huecos? Algo blanco les reventó desde dentro y floreció igual que las estrellas del cielo…',
        'No respires muy hondo el polvillo pálido. Mi lámpara chirría cada vez que una de esas esporas roza la llama.',
      ],
      invernadero_micelio: [
        'Los Starmakers no tallaban vidrio ni piedra… ¡cultivaban esto dentro de insectos vivos!',
        'Siento la piel bajo mi caparazón erizada. Tomemos lo que haya que tomar y no miremos demasiado tiempo a los bulbos blancos.',
      ],
      atalaya_portal: [
        'La gran Puerta de la Semilla… incluso desde este atrio se oye el zumbido de bronce de la torre.',
      ],
      atalaya_vestibulo: [
        '¡Tanta plata y tanto silencio sagrado! Esas campanas vibran incluso si nadie las toca.',
        'Prueba a golpear una con tu mandoble cuando los acólitos se acerquen: su eco congela el aire.',
      ],
      atalaya_ascenso: [
        'Qué vértigo entre estas cornisas de seda y púas de plata… ¡pero el sonido del coro allá arriba nos está llamando!',
      ],
      atalaya_trono: [
        'Una armadura enorme agrietada… y ese martillo es una campana entera. ¡Cuidado con sus saltos!',
      ],
      atalaya_cupula: [
        'Mira hacia fuera de la cúpula… esas raíces blancas gigantes se alzan hacia la estrella lejana.',
        'Y ese vigía habla como si le ardiera la cabeza… no dejes que su melodía te atrape.',
      ],
      umbral_escarlata: [
        'Qué raro… debajo de toda esa seda negra había una veta tibia exhalando vapor rojo.',
        ctx.talkedNpcs.has('companion_bell_tower')
          ? 'Esa hormiga enorme no parece atacarnos… solo tapa el paso con la frente. Quizá tu campana la despierte demasiado.'
          : 'El acero rebota contra su testa. Prueba hacer sonar la campana cerca de la grieta para que su fiebre la saque de allí.',
      ],
      cuevas_carmesies: [
        'Los acueductos cortan toda la cueva… vigila la corriente si saltas cerca del agua.',
        'Me duele pensar en la obrera que selló la entrada. No lo hizo por maldad, solo tenía miedo del frío de arriba.',
      ],
      cenote_escarlata: [
        'Qué lugar tan tranquilo… el agua aquí sigue limpia y fresca, casi como si recordara un tiempo antes de la niebla.',
        'Cuidado con esos insectos plateados que planean sobre el pozo.',
      ],
      acueducto_sangre: [
        'Construyeron compuertas enteras para desviar el agua tibia hacia la ciudad. Fíjate en las flechas de la corriente.',
      ],
      galerias_vetas: [
        'Excavaron vetas enteras para no depender del fuego de leña. Sus herramientas están gastadas de tanto trabajar en la oscuridad.',
        ctx.talkedNpcs.has('quest_mark_accepted') && !ctx.collectedPickups.has('pickup_qc_galerias')
          ? 'Siento un cristal tibio zumbando en el saliente alto del este… debe ser uno de los que olvidó Ixbal.'
          : 'Dicen que hasta caravanas de otros reinos vienen hasta estas galerías buscando esquirlas rojas.',
      ],
      ciudad_hormigas: [
        'Pirámides escalonadas, rotundas circulares… y cada rincón lleno de braseros para ahuyentar el silencio del cielo.',
        ctx.talkedNpcs.has('quest_mark_completed')
          ? 'Ayudamos a Ixbal a terminar el ritual… pero no dejo de preguntarme si Teya se sentirá más libre o solo más atada.'
          : ctx.talkedNpcs.has('quest_mark_refused')
            ? 'Creo que hicimos bien en no cargar con esos cristales, hermano. Ojalá encuentren otra forma de abrigarse.'
            : 'Me encoge el corazón ver cómo se abrazan al calor rojo sabiendo que los lastima poco a poco…',
      ],
      barrio_canales: [
        'Este barrio sobre el agua se siente vivo a pesar de todo. Las linternas colgadas sobre los canales me recuerdan un puerto antiguo.',
        'Escucha al peregrino que descansa en el balcón: si otros pueblos también veneran la veta roja, la desesperación llega mucho más lejos de lo que pensábamos.',
      ],
      santuario_hormiguero: [
        'Desde esta altura hasta el humo huele a tristeza. Nadie aquí adora una guerra: solo le tienen pavor a volver a quedarse a oscuras.',
      ],
      cenote_canales_altos: [
        '¡Qué altura y qué verde más limpio! Estos canales altos son un reto de verdad para saltar entre pilares y rebotar sobre púas.',
        'Fíjate en las cornisas superiores: entre la niebla siempre suele haber algún tesoro escondido.',
      ],
      cenote_gruta_verde: [
        'Qué maravilla… el agua esmeralda cae en cascadas suaves y los lotos flotan en calma. Qué contraste con las cavernas rojas.',
      ],
      bosque_bambu: [
        'Este debe ser el bosque del que hablaba el Maestro Kuwagata en las termas… huele a lluvia, madera fresca y hojas de bambú.',
        'No siento la presencia fría de las estrellas falsas aquí. Hasta el viento suena distinto.',
      ],
      puertas_bambu: [
        ctx.bambooBossDefeated
          ? 'Menudo combate de honor con Kurokabu… no hace falta matar a alguien que solo cuida a su gente.'
          : 'Un escarabajo rinoceronte enorme custodia la entrada. Se nota que no es hostil por maldad: solo cumple su deber.',
      ],
      ciudad_bambu: [
        '¡Mira cuántos faroles, vapor de té y carpas al viento! Esta ciudad está de verdad viva.',
        'Aquí nadie teme a un dios ni mira al cielo buscando señales… solo viven el día con sus oficios.',
      ],
      comun_lunar: [
        'Telescopios de cobre contra el miedo a las estrellas falsas… Melchor tiene agallas para desafiar al cielo entero.',
        'Me gusta este rincón: aquí miran arriba con números y sin hoguera.',
      ],
      barrio_cuerdas: [
        '¿Oyes ese zumbido? Son los alambres tensos sobre los tejados… vibran solos cuando baja la brisa.',
        ctx.talkedNpcs.has(NINO_CLIMB_FLAG)
          ? 'El niño ya subió dormido por los veintisiete peldaños. Alcancémoslo antes de que esa nana lo atrape.'
          : 'Dicen que entre las cuerdas vive un pequeño que oye la otra mitad del canto. Conviene escucharlo antes de subir.',
      ],
      taller_hilos: [
        'Planos de bronce, bobinas de aceite frío y cinco aros afinados en la menor… qué obsesión la de Melchor.',
        'Me da escalofrío pensar que fabricaron un coro entero solo para que cierta canción no terminara nunca.',
      ],
      escalera_vigilia: [
        'Veintisiete peldaños hasta el gran ojo… y qué vértigo entre estas pasarelas de cobre.',
        'Golpea hacia abajo sobre los diapasones suspendidos para impulsarte en el aire y afinar los sellos del abismo.',
      ],
      celda_oyentes: [
        'Shh… baja la voz, hermano. En esta celda hasta el agua del cuenco parece guardar la respiración.',
        'Entiendo por qué nadie quiere despertar al niño de golpe: cuando el sueño sostiene a tantos, romperlo da miedo.',
      ],
      ocular_mayor: ctx.moonChoirDefeated
        ? [
            'Por fin calló la cúpula… qué alivio respirar sin ese zumbido de plata encima.',
            'El niño respira tranquilo y la costa de sal ya nos espera al otro lado del canal.',
          ]
        : [
            'Los cinco aros giran como cuchillas afinadas… mantén el compás con los pies.',
            'Rompe el metal, hermano, no al pequeño.',
          ],
      embarcadero_hundido: [
        'Brea, cables rotos y el agua quieta del cenote oriental… qué bien que la última barca siga a flote.',
        'Si encuentras la escotilla de drenaje, nos ahorra toda la vuelta hasta el barrio de las cuerdas.',
      ],
    };
    return {
      title: 'Compañero de Lámpara',
      lines: postRoomLines[ctx.room.id] ?? [
        'Después de vencer a la araña de la cuna, hasta el viento de sal se siente distinto.',
        'Sigue adelante, yo cubro tu espalda y salto tras de ti en cuanto tomes altura.',
      ],
    };
  }

  return {
    title: 'Compañero de Lámpara',
    lines: preBossRoomLines[ctx.room.id] ?? [
      'Aquí sigo, hermano de ceniza. Mi llama arde contigo mientras me queden fuerzas.',
    ],
  };
}

/**
 * Act 2 — Melchor's single, reluctant fragment about La Estrella Lejana. He studied the Starmakers but
 * never got to measure their masterwork: he only knows the notebooks stopped speaking of a lamp and began
 * speaking of a cradle, and a half-sung lullaby. The name stays crossed out — the player assembles the
 * truth from this and the tower's own breadcrumbs (the infant echo, the bell that answered).
 */
/**
 * Mercader Kan — the Hormiguero's treasurer. Sells food and accessories for Naureis; once the
 * chat turns to how bored he is, he opens a second stall in the (equally empty) Aldea de la Ceniza.
 */
function buildMerchantDialogue(ctx: ControllerContext, npc: NpcDef, alreadyTalked: boolean): {
  title: string;
  lines: string[];
  options: DialogueOption[];
} {
  const inBambooCity = ctx.room.id === 'ciudad_bambu';
  if (inBambooCity) {
    return {
      title: npc.title,
      lines: alreadyTalked
        ? ['¡Bienvenido de vuelta al puesto de Kenji! El té está caliente y los precios son los de siempre.']
        : [
            '¡Hola, viajero de capa roja! Pasa, mira sin prisa: especias, provisiones y algún amuleto que trajeron las caravanas del cenote.',
            'Como ya pasaste la prueba de Kurokabu, aquí en la Ciudad del Bambú eres bienvenido. ¿Qué te pongo?',
          ],
      options: [
        {
          id: 'opt_shop_open',
          label: `Ver la tienda (${ctx.naureis ?? 0} Naureis)`,
          tone: 'curious',
          opensShop: true,
          nextLines: ['Toma lo que necesites para el camino.'],
        },
        {
          id: 'opt_kenji_wares',
          label: '¿Qué me recomiendas de tu tierra?',
          nextSubtitle: 'Recomendación del mercader',
          nextLines: [
            'La faja de carpa la teje Sora; el farol lo pega Haru; la kasa es de caña tierna. Nada de eso hace milagros: por eso lo vendo barato y duermo bien.',
            'Y si te cuelgas la careta de zorro, no es para disfrazarte de nada. Es para acordarte de que un papel con cara también asusta, si lo miran con prisa.',
          ],
        },
      ],
    };
  }
  const inAldea = ctx.room.id === 'aldea_ceniza';
  const options: DialogueOption[] = [
    {
      id: 'opt_shop_open',
      label: `Ver la tienda (${ctx.naureis ?? 0} Naureis)`,
      tone: 'curious',
      opensShop: true,
      nextLines: ['Mira, toca, pregunta. Pero si lo tocas y lo preguntas, cómpralo.'],
    },
    {
      id: 'opt_shop_coins',
      label: '¿Qué son los Naureis?',
      nextSubtitle: 'Una lección de economía',
      nextLines: [
        'Naureis: moneda de cobre con una hormiga acuñada. Vale lo que vale porque todos acuerdan en que vale. Como casi todo en este mundo, ahora que lo piendas.',
        'La fauna de la veta a veces suelta Naureis al morir. Se los traga, digo yo. No preguntes cómo; yo pregunté y me arrepentí.',
        'También hay bolsas perdidas por cuevas, cenotes y canales. Los peregrinos vienen de lejos con la bolsa suelta y se les va el contento por el camino.',
      ],
    },
  ];
  if (!inAldea) {
    options.push({
      id: 'opt_shop_aldea',
      label: '¿Y no te aburres aquí, en una ciudad tan grande?',
      recordsFlags: ['shop_aldea_open'],
      nextSubtitle: 'Un plan comercial',
      nextLines: [
        '¿Aburrirme? ¡Me ABURRO! Una ciudad enorme, con plaza de mercado y todo, y ni una sola tienda. No sé en qué estaban pensando sus arquitectos.',
        'He decidido abrir otro puesto en la Aldea de la Ceniza. También es grande, también está vacía. Es mi tipo de ciudad.',
        'Si pasas por allá, búscame junto al mercado vacío. Llevaré lo mismo y cobraré lo mismo. No es por quererte: es por no llevar dos listas de precios.',
      ],
    });
  }
  if (inAldea) {
    options.push({
      id: 'opt_shop_two_stalls',
      label: '¿Y la tienda de la Ciudad de las Hormigas?',
      nextSubtitle: 'Cuestión de logística',
      nextLines: [
        'Sigue ahí. Y esta también. Los dos puestos soy yo: es lo más parecido a estar en todas partes que he conseguido sin moverme.',
        'No me preguntes cómo. Los comerciantes tenemos métodos. Generalmente consisten en caminar mucho.',
      ],
    });
  }

  if (alreadyTalked) {
    return {
      title: inAldea ? 'Mercader del Mercado Vacío' : npc.title,
      lines: inAldea
        ? [
            'El mercado vacío ya no está tan vacío: tiene tienda. Progreso.',
            '¿Qué te pongo? Lo mismo que siempre, al mismo precio que siempre.',
          ]
        : ['Tú otra vez. La bolsa también. ¿Qué te pongo?'],
      options,
    };
  }
  return {
    title: inAldea ? 'Mercader del Mercado Vacío' : npc.title,
    lines: inAldea
      ? [
          '¡Capa roja! ¿Ves? Lo dije: puesto en la Aldea. Ciudad grande, ciudad vacía, alquiler cero.',
          'Traje lo mismo que en el Hormiguero y cobro lo mismo. No es por quererte: es por no llevar dos listas de precios.',
        ]
      : [
          '¡Alto ahí, capa roja! ¿Sabes lo que es esto? —Kan sacude una bolsa que suena a cascada— Naureis. La moneda del Hormiguero. Los de la Veta la traen, los del este la piden, y yo la cambio por cosas bonitas.',
          'Se me da bien porque en este pueblo hay mucho de todo, excepto cosas que comprar. Hasta ahora. Yo soy la cosa que comprar.',
          'Mira: comida hecha aquí y accesorios de comerciantes que llegaron desde más lejos que tú. ¿Qué te pongo?',
        ],
    options,
  };
}

const MELCHOR_STAR_LINES = [
  '¿La Estrella Lejana? Eso no es mi Luna, forastero: otro cuerpo, otra voz, otro silencio.',
  'De todo lo que tejieron, es lo único que no me dejaron medir. Robé una noche sus cuadernos: ya no hablaban de encender una lámpara. Hablaban de terminar una cuna, y de una nana que llevaba siglos a medio cantar.',
  'Al pie de la página, tachado tantas veces que apenas se lee: «…no es que la canción la cante quien la mece». Lo demás no lo sé. Pero si algún día oyes el nombre tachado, ya sabrás que Él terminó de nacer.',
];

export function buildNpcDialoguePayload(
  ctx: ControllerContext,
  npc: NpcDef,
  alreadyTalked: boolean
): {
  title: string;
  lines: string[];
  options?: DialogueOption[];
  isHostile?: boolean;
  isSilent?: boolean;
} {
  const isStarmaker = ctx.starmakerChoice === 'yes';
  const hasAskedAlready = ctx.starmakerChoice !== 'none';

  if (npc.isRecruitableExplorer) {
    if (!isStarmaker && ctx.hasHarkenbell && !ctx.talkedNpcs.has('companion_bell_asked')) {
      return HARKENBELL_COMPANION_QUESTION;
    }
    const availableRelics = Math.max(0, ctx.relicsFound - ctx.relicsSpent);
    const introPool =
      ctx.bossDefeated && npc.postBossLines && npc.postBossLines.length > 0
        ? npc.postBossLines
        : alreadyTalked
          ? npc.repeatLines
          : npc.introLines;

    if (availableRelics >= 1) {
      return {
        title: ctx.bossDefeated ? 'Asombrado por tu victoria' : npc.title,
        lines: introPool,
        options: [
          {
            id: 'opt_recruit_yes',
            label: 'Dar 1 reliquia (Reclutar)',
            recruitsExplorer: true,
            nextSubtitle: 'Compañero de Lámpara',
            nextLines: [
              'Un trato justo, hermano de ceniza. Siento el calor de tu reliquia en el bronce de mi lámpara.',
              'Iré a tu lado por las dunas y los santuarios. Cuando barra con la llama, los enemigos arderán despacio.',
            ],
          },
          {
            id: 'opt_recruit_no',
            label: 'Ahora no',
            nextLines: [
              'Como gustes. Mantendré la llama viva junto al puente hasta que me necesites.',
            ],
          },
        ],
      };
    }
    return {
      title: ctx.bossDefeated ? 'Asombrado por tu victoria' : npc.title,
      lines: [
        ...introPool,
        'No llevas reliquias libres ahora mismo. Busca alguna en los salientes altos de las Dunas, en la Ruina del Vigía o en el Observatorio y vuelve conmigo.',
      ],
    };
  }

  if (npc.isMerchant) {
    return buildMerchantDialogue(ctx, npc, alreadyTalked);
  }

  if (npc.id === 'npc_kurokabu_guard') {
    if (ctx.bambooBossDefeated) {
      return {
        title: npc.title,
        lines: npc.repeatLines,
      };
    }
    return {
      title: npc.title,
      lines: npc.introLines,
      options: npc.question?.options,
    };
  }

  if (isStarmaker) {
    const silentPilgrim = Boolean(npc.special);
    return {
      title: silentPilgrim ? 'Silencio absoluto' : 'Vecino hostil',
      lines: silentPilgrim
        ? ['...', 'El Último Peregrino mantiene la mirada baja bajo la venda. Ya no te dirigirá la palabra.']
        : npc.hostileLines,
      isHostile: true,
      isSilent: silentPilgrim,
    };
  }

  // Act 2 — El Niño de la Luna, awake under the wires. Two short scenes before the Coro: he asks
  // how a place sounds, then what lies past the 27th step. Every answer is right. Then he climbs.
  if (npc.id === 'npc_nino_luna') {
    const climbOption = (id: string, label: string, answer: string): DialogueOption => ({
      id,
      label,
      tone: 'curious',
      recordsFlags: [NINO_CLIMB_FLAG],
      act2Event: 'ninoClimbed',
      nextSubtitle: 'El sueño sube',
      nextLines: [answer, ...NINO_CLIMB_LINES],
    });
    if (!ctx.talkedNpcs.has(NINO_HEARD_FLAG)) {
      return {
        title: npc.title,
        lines: npc.introLines,
        options: [
          {
            id: 'opt_nino_bambu',
            label: 'Contarle del bosque de bambú y del mar sin nombre',
            tone: 'curious',
            recordsFlags: [NINO_HEARD_FLAG],
            nextSubtitle: 'Un río de cañas',
            nextLines: [
              '«Cañas más altas que las antenas… y un mar del que nadie dice el nombre.»',
              '*(Cierra los ojos y tararea dos notas que bajan, como quien sigue la corriente.)*',
            ],
          },
          {
            id: 'opt_nino_hormiguero',
            label: 'Contarle de la Ciudad de las Hormigas y su fogata',
            tone: 'curious',
            recordsFlags: [NINO_HEARD_FLAG],
            nextSubtitle: 'Una hoguera que canta',
            nextLines: [
              '«Una hoguera que no se apaga nunca, y ríos por debajo de las casas… ¿La hoguera canta?»',
              '*(Tararea una nota larga y grave, y se ríe sin hacer ruido.)*',
            ],
          },
          {
            id: 'opt_nino_ceniza',
            label: 'Contarle de tu aldea y de la ceniza',
            tone: 'curious',
            recordsFlags: [NINO_HEARD_FLAG],
            nextSubtitle: 'Ceniza que se queda',
            nextLines: [
              '«Ceniza que no se va… y aun así te fuiste.»',
              '*(Señala tu capa roja con la barbilla y tararea tres notas, la última muy alta.)*',
            ],
          },
        ],
      };
    }
    return {
      title: npc.title,
      lines: [
        'Cuando cierre los ojos lo voy a soñar. Así duermo los lugares: de día los oigo, de noche los sueño.',
        'Las cuerdas de arriba dicen que hay una escalera de veintisiete peldaños, y que después del veintisiete no hay nada escrito.',
        '¿Tú qué crees que hay?',
      ],
      options: [
        climbOption('opt_nino_sal', 'El Mar de Sal', NINO_CLIMB_ANSWERS.sal),
        climbOption('opt_nino_ciclo', 'Nada: el ciclo vuelve a empezar', NINO_CLIMB_ANSWERS.ciclo),
        climbOption('opt_nino_nada', 'No lo sé. Nunca llegué tan lejos', NINO_CLIMB_ANSWERS.nada),
      ],
    };
  }

  // Act 2 — Naya once the boy has climbed, asleep
  if (npc.id === 'npc_hiladora_naya' && ctx.talkedNpcs.has(NINO_CLIMB_FLAG) && !ctx.moonChoirDefeated) {
    return {
      title: npc.title,
      lines: [
        'El niño subió dormido, con los ojos abiertos: fue subiendo los veintisiete peldaños sin despertar, tarareando.',
        'No lo despierten. Los viejos dicen que quien despierta a un sonámbulo se queda con su sueño.',
        'Al este sube la Escalera de Vigilia. Si vas a subir, sube con el compás en los pies.',
      ],
    };
  }

  // Act 2 — Melchor at the Ocular: empty cradle, sleeping child, or the broken lens
  if (npc.id === 'npc_melchor_ocular') {
    if (ctx.moonChoirDefeated) {
      return {
        title: npc.title,
        lines: [
          'La lente está partida… y no pienso repararla.',
          'La Luna sigue arriba; el espejo era solo para aprender a mirarla.',
          'Ve con el niño. Despierta despacio, y tú tienes parte en eso.',
        ],
      };
    }
    if (!ctx.talkedNpcs.has(NINO_CLIMB_FLAG)) {
      return {
        title: npc.title,
        lines: [
          'La cuna está vacía. El niño duerme despierto abajo, entre las cuerdas del barrio, tarareando lo que nadie canta.',
          'No pienso romper una nana que tú no has oído. Baja, escúchalo, y vuelve.',
        ],
      };
    }
    return {
      title: npc.title,
      lines: alreadyTalked ? npc.repeatLines : npc.introLines,
      options: npc.question?.options,
    };
  }

  // Act 2 — Tejedor Olin reacts to the tuning vitrine, Carrete de Plata Muda, and 3 Echoes
  if (npc.id === 'npc_tejedor_olin') {
    const allEchoes = Boolean(ctx.echoVoice && ctx.echoStep && ctx.echoSilence);
    const hasCarrete = ctx.collectedPickups.has('pickup_vessel_taller');
    const vitrineOpen = ctx.talkedNpcs.has('taller_vitrine_open');
    const lines: string[] = [];
    if (hasCarrete) {
      lines.push(
        'Te llevaste el Carrete de Plata Muda… bien. Al menos en tus manos servirá para callar el espejo y no para seguir estirando cables.'
      );
      if (ctx.talkedNpcs.has('taller_automaton_released')) {
        lines.push('Siento lo del autómata tejedor: dejé su escotilla enlazada al seguro de la vitrina.');
      }
    } else if (vitrineOpen) {
      lines.push(
        '¡Lo afinaste en orden! La vitrina de bronce ya cedió: el Carrete de Plata Muda es tuyo si lo necesitas.'
      );
    } else {
      lines.push(...(alreadyTalked ? npc.repeatLines : npc.introLines));
      lines.push(
        'Si buscas el carrete de aceite frío, está bajo llave en la vitrina. Tañe los tres carretes marcados con tiza en orden ascendente: I, II y III.'
      );
    }
    if (allEchoes) {
      lines.push(
        'Espera… sientes ese pulso bajo tu manto, ¿verdad? Traes los tres ecos juntos: la voz, el paso y el silencio. Cuando entres al Ocular, los cinco aros lo van a notar antes de que empieces.'
      );
    }
    return {
      title: hasCarrete ? 'Taller sin seguro' : npc.title,
      lines,
    };
  }

  // Act 2 — Oyente Tlaloc reacts to the Diapasón de Plata and 3 Echoes
  if (npc.id === 'npc_oyente_tlaloc') {
    const allEchoes = Boolean(ctx.echoVoice && ctx.echoStep && ctx.echoSilence);
    const hasDiapason = ctx.collectedPickups.has('pickup_relic_diapason');
    const bowlRevealed = ctx.talkedNpcs.has('celda_bowl_revealed');
    const lines: string[] = [];
    if (hasDiapason) {
      lines.push(
        'Llevas el Diapasón de Plata… se nota hasta en el agua. Si algún hilo de la nana se tensa en el Ocular, una sola vibra del diapasón lo quiebra.'
      );
      lines.push('Y cuando golpees al compás allá arriba, te devolverá un hilo de Lucidez.');
    } else if (bowlRevealed) {
      lines.push(
        '¡El cuenco cantó! Mira la pared: las marcas despertaron y el nicho del Diapasón de Plata quedó abierto encima.'
      );
    } else {
      lines.push(...(alreadyTalked ? npc.repeatLines : npc.introLines));
      lines.push(
        'Si te atreves, roza suavemente el cuenco de agua: guarda una nota dormida que desvela lo que escondemos tras la cal.'
      );
    }
    if (allEchoes) {
      lines.push(
        'Has reunido los tres ecos… qué silencio tan lleno cargas ahora. Ni siquiera la cúpula de plata podrá sostener su armonía entera frente a ti.'
      );
    }
    return {
      title: hasDiapason ? 'Nota guardada' : npc.title,
      lines,
    };
  }

  // Act 2 — Tejedor Olin reacts to the tuning vitrine, Carrete de Plata Muda, and 3 Echoes
  if (npc.id === 'npc_tejedor_olin') {
    const allEchoes = Boolean(ctx.echoVoice && ctx.echoStep && ctx.echoSilence);
    const hasCarrete = ctx.collectedPickups.has('pickup_vessel_taller');
    const vitrineOpen = ctx.talkedNpcs.has('taller_vitrine_open');
    const lines: string[] = [];
    if (hasCarrete) {
      lines.push(
        'Te llevaste el Carrete de Plata Muda… bien. Al menos en tus manos servirá para callar el espejo y no para seguir estirando cables.'
      );
      if (ctx.talkedNpcs.has('taller_automaton_released')) {
        lines.push('Siento lo del autómata tejedor: dejé su escotilla enlazada al seguro de la vitrina.');
      }
    } else if (vitrineOpen) {
      lines.push(
        '¡Lo afinaste en orden! La vitrina de bronce ya cedió: el Carrete de Plata Muda es tuyo si lo necesitas.'
      );
    } else {
      lines.push(...(alreadyTalked ? npc.repeatLines : npc.introLines));
      lines.push(
        'Si buscas el carrete de aceite frío, está bajo llave en la vitrina. Tañe los tres carretes marcados con tiza en orden ascendente: I, II y III.'
      );
    }
    if (allEchoes) {
      lines.push(
        'Espera… sientes ese pulso bajo tu manto, ¿verdad? Traes los tres ecos juntos: la voz, el paso y el silencio. Cuando entres al Ocular, los cinco aros lo van a notar antes de que empieces.'
      );
    }
    return {
      title: hasCarrete ? 'Taller sin seguro' : npc.title,
      lines,
    };
  }

  // Act 2 — Oyente Tlaloc reacts to the Diapasón de Plata and 3 Echoes
  if (npc.id === 'npc_oyente_tlaloc') {
    const allEchoes = Boolean(ctx.echoVoice && ctx.echoStep && ctx.echoSilence);
    const hasDiapason = ctx.collectedPickups.has('pickup_relic_diapason');
    const bowlRevealed = ctx.talkedNpcs.has('celda_bowl_revealed');
    const lines: string[] = [];
    if (hasDiapason) {
      lines.push(
        'Llevas el Diapasón de Plata… se nota hasta en el agua. Si algún hilo de la nana se tensa en el Ocular, una sola vibra del diapasón lo quiebra.'
      );
      lines.push('Y cuando golpees al compás allá arriba, te devolverá un hilo de Lucidez.');
    } else if (bowlRevealed) {
      lines.push(
        '¡El cuenco cantó! Mira la pared: las marcas despertaron y el nicho del Diapasón de Plata quedó abierto encima.'
      );
    } else {
      lines.push(...(alreadyTalked ? npc.repeatLines : npc.introLines));
      lines.push(
        'Si te atreves, roza suavemente el cuenco de agua: guarda una nota dormida que desvela lo que escondemos tras la cal.'
      );
    }
    if (allEchoes) {
      lines.push(
        'Has reunido los tres ecos… qué silencio tan lleno cargas ahora. Ni siquiera la cúpula de plata podrá sostener su armonía entera frente a ti.'
      );
    }
    return {
      title: hasDiapason ? 'Nota guardada' : npc.title,
      lines,
    };
  }

  if (npc.question && !hasAskedAlready) {
    return {
      title: npc.title,
      lines: npc.introLines,
      options: npc.question.options,
    };
  }

  // Non-recruited Explorer in Aldea de la Ceniza also reacts to the Harkenbell
  if (npc.id === 'npc_primer_peregrino' && ctx.hasHarkenbell && !ctx.talkedNpcs.has('companion_bell_asked')) {
    return HARKENBELL_COMPANION_QUESTION;
  }

  // Aldea de la Ceniza villagers notice and react to the Harkenbell Inaudita
  const townBellReaction = TOWN_BELL_REACTIONS[npc.id];
  if (ctx.room.id === 'aldea_ceniza' && ctx.hasHarkenbell && townBellReaction) {
    const flagId = `bell_shown_${npc.id}`;
    if (!ctx.talkedNpcs.has(flagId)) {
      const darkSkyFallback = ctx.domeWatcherKilled
        ? [
            'Ah… perdona el susto. Es solo que el cielo afuera dejó de parpadear y pesa más oscuro que nunca.',
            'No sé qué pasó arriba de las dunas, pero camina con cuidado, pequeño manto rojo.',
          ]
        : ['Está bien, sigamos con calma. Qué silencio tan raro pesa hoy sobre la ceniza.'];
      return {
        title: npc.title,
        lines: [
          npc.id === 'npc_ultimo_peregrino'
            ? 'Espera, pequeño manto rojo… siento vibrar un bronce helado bajo tu capa. ¿Qué trajiste de las alturas?'
            : 'Oye… ¿qué es ese bulto de bronce tan raro que asoma bajo tu manto rojo?',
        ],
        options: [
          {
            id: `opt_show_bell_${npc.id}`,
            label: 'Enseñar la campana',
            tone: 'curious',
            recordsFlags: [flagId],
            nextSubtitle: townBellReaction.labelSubtitle,
            nextLines: townBellReaction.lines,
          },
          {
            id: `opt_hide_bell_${npc.id}`,
            label: 'Ocultarla bajo el manto',
            tone: 'normal',
            nextLines: darkSkyFallback,
          },
        ],
      };
    }
  }

  // Side Quest: Los Cristales del Marcado (Marcador Ixbal) with El Explorador choice
  if (npc.id === 'npc_ant_marcador') {
    const qcIds = ['pickup_qc_cuevas', 'pickup_qc_galerias', 'pickup_qc_cenote'];
    const foundCount = qcIds.filter((id) => ctx.collectedPickups.has(id)).length;
    const accepted = ctx.talkedNpcs.has('quest_mark_accepted');
    const refused = ctx.talkedNpcs.has('quest_mark_refused');
    const completed = ctx.talkedNpcs.has('quest_mark_completed');

    if (completed) {
      return {
        title: 'Marca Completada',
        lines: [
          'Teya ya duerme junto al brasero sin temblar… gracias por no juzgarnos, viajero.',
          'Aunque… su voz sonó un poco más baja al despertar. Ojalá solo sea el cansancio.',
        ],
      };
    }

    if (refused) {
      return {
        title: 'Escriba de la Veta',
        lines: [
          'No te culpo por haber dicho que no… quizá tenga que bajar yo mismo aunque me tiemblen las rodillas.',
          'El Explorador tenía razón en dudar. Aun así, ojalá nunca tengáis que elegir entre el frío y el ardor.',
          'Lo que más me asusta no es la fiebre: es cómo todos los marcados empiezan a susurrar la misma frase dormidos.',
        ],
        options: !ctx.echoVoice
          ? [
              {
                id: 'opt_echo_voice_refused',
                label: 'Escuchar esa frase que repiten',
                tone: 'curious',
                act2Event: 'echoVoice',
                nextSubtitle: 'Primer Eco · La Voz',
                nextLines: [
                  '«No es calor lo que piden… repiten la primera mitad de una nana, siempre cortada en el mismo punto.»',
                  '«A veces creo que la fiebre no nos consume. Que guarda. Como quien junta coro para una respuesta que no llega.»',
                ],
              },
            ]
          : undefined,
      };
    }

    if (accepted) {
      if (foundCount >= 3) {
        return {
          title: 'Los Tres Cristales',
          lines: [
            '¡Has vuelto con los tres Cristales de Veta! Mira cómo siguen tibios en tus manos…',
            'Teya ya lleva toda la vigilia esperando junto al altar. ¿Me los entregas para terminar la marca?',
          ],
          options: [
            {
              id: 'opt_mark_deliver',
              label: 'Entregar los cristales',
              tone: 'curious',
              completesQuest: 'markQuest',
              recordsFlags: ['quest_mark_completed'],
              nextSubtitle: 'Recompensa de la Vigilia (+1 HP, +1 Reliquia)',
              nextLines: [
                'Que el calor te acompañe allá donde el cielo guarde silencio… toma esta máscara y una moneda antigua de nuestra colmena.',
                ctx.explorerRecruited
                  ? 'El Explorador baja la lámpara en silencio: «Ojalá esto le traiga alivio de verdad, hermano…»'
                  : 'Teya sonríe al sentir el cristal contra el pecho, aunque una pequeña tos le corta el aliento.',
              ],
            },
            {
              id: 'opt_mark_hold',
              label: 'Guardarlos un momento',
              tone: 'normal',
              nextLines: ['Como prefieras, viajero… estaré aquí junto al altar cuando te decidas.'],
            },
          ],
        };
      }
      return {
        title: 'Cristales Extraviados',
        lines: [
          `Llevas ${foundCount} de 3 Cristales de Veta.`,
          'Los dejé olvidados en las Cuevas Carmesíes, las Galerías de Vetas y la terraza oriental del Cenote.',
        ],
      };
    }

    const explorerNote = ctx.explorerRecruited
      ? 'Tu compañero El Explorador te murmura al oído: «No me gusta cómo les cambia la voz… pero ella está temblando de frío. Tú decides si bajamos.»'
      : 'La joven a su lado se abraza los hombros en silencio, esperando junto al brasero.';
    return {
      title: 'Los Cristales del Marcado',
      lines: [...npc.introLines, explorerNote],
      options: [
        {
          id: 'opt_mark_accept',
          label: 'Aceptar y buscar los cristales',
          tone: 'curious',
          recordsFlags: ['quest_mark_accepted'],
          nextSubtitle: 'Misión iniciada (0/3 Cristales)',
          nextLines: [
            '¡Oh, gracias de verdad! Brillarás más que cualquier brasero si vuelves con ellos.',
            ctx.explorerRecruited
              ? 'El Explorador asiente con calma: «Bajemos juntos por las cuevas. Si vemos algo raro, nos cubrimos la espalda.»'
              : 'Te esperaré aquí mismo, sin apartarme de la plaza.',
          ],
        },
        {
          id: 'opt_mark_refuse',
          label: 'Negarnos a ayudar',
          tone: 'warning',
          recordsFlags: ['quest_mark_refused'],
          nextSubtitle: 'Decisión tomada',
          nextLines: [
            'Entiendo… supongo que tampoco es fácil mirar estas piedras desde fuera.',
            ctx.explorerRecruited
              ? 'El Explorador exhala aliviado: «Gracias por detenerte, hermano. No me gustaría contribuir a algo que no entendemos.»'
              : 'Veré cómo consigo una esquirla antes de que termine la noche.',
          ],
        },
      ],
    };
  }

  // Act 2 contextual bell reactions for ant NPCs
  if (ctx.hasHarkenbell && npc.id === 'npc_hormiga_exiliada' && !ctx.talkedNpcs.has('ant_exiled_bell')) {
    ctx.talkedNpcs.add('ant_exiled_bell');
    return {
      title: 'Mirada hacia el bronce',
      lines: [
        ...npc.introLines,
        'Y esa campana plateada que llevas al cinto… así que su tañido fue lo que rompió la fiebre que retenía a mi hermana como cerrojo.',
      ],
    };
  }

  if (ctx.hasHarkenbell && npc.id === 'npc_ant_fanatico_plaza' && !ctx.talkedNpcs.has('ant_zealot_bell')) {
    ctx.talkedNpcs.add('ant_zealot_bell');
    return {
      title: 'Recelo ante la campana',
      lines: [
        ...npc.introLines,
        '¡Y guarda esa campana pálida! Su eco hiede al silencio frío de la torre blanca… aquí solo honramos el calor de la veta.',
      ],
    };
  }

  // Act 2 — Orador Rojo fallback for Echo 1 ("La Voz") + subtle Avatar rumor (no softlock if Ixbal skipped)
  if (npc.id === 'npc_ant_fanatico_plaza') {
    const waitingForMoonReaction =
      ctx.talkedNpcs.has('moon_melchor_met') &&
      Boolean(npc.moonLines?.length) &&
      !ctx.talkedNpcs.has(`moon_${npc.id}`);
    // The Avatar's deed travels as a rumor; the Orador calls it a tall tale (only once it happened)
    const feverLine =
      'Y en las noches altas nos llega un rumor del este de los bambúes: un danzante sin rostro que dejó en rodillas a la niebla. Yo digo que es cuento de caña.';
    if (!ctx.echoVoice && !waitingForMoonReaction) {
      return {
        title: 'Tos de la Vigilia',
        lines: [
          ...(alreadyTalked ? npc.repeatLines : npc.introLines),
          '*(Una tos roja le corta el sermón. Antes de callar, tararea tres notas idénticas a la grieta del Umbral.)*',
          ...(ctx.fleaBossDefeated ? [feverLine] : []),
        ],
        options: [
          {
            id: 'opt_echo_voice_orador',
            label: 'Reconocer esas notas',
            tone: 'curious',
            act2Event: 'echoVoice',
            nextSubtitle: 'Primer Eco · La Voz',
            nextLines: [
              '«¿Que si canto una nana? ¡No! Es… la voz de la veta cuando dormimos.»',
              '*(Se aprieta la garganta. Bajo la plaza, cien tos tartamudean las mismas tres notas.)*',
            ],
          },
        ],
      };
    }
  }

  // Act 2 — Custodio Ahau: Beat 4 aqueduct gate opens BY DEBT, NOT BY FAITH
  if (npc.id === 'npc_sacerdote_rojo') {
    if (ctx.laNotaFound && !ctx.aqueductGateOpened) {
      return {
        title: 'Deuda de la Veta',
        lines: [
          'La fiebre se detuvo. Una estación.',
          'Ni una plegaria nuestra hizo eso. Ve al este antes de que vuelva.',
          '*(Aparta el cerrojo de hierro de las compuertas sin desviar la mirada.)*',
        ],
        options: [
          {
            id: 'opt_ahau_open_gate',
            label: 'Cruzar la deuda en silencio',
            tone: 'curious',
            act2Event: 'aqueductGateOpened',
            nextSubtitle: 'Compuertas del Acueducto Abiertas',
            nextLines: [
              'Que no se diga que la colmena no paga lo que debe. El paso hacia el muelle queda franco.',
            ],
          },
        ],
      };
    }
    if (ctx.aqueductGateOpened) {
      return {
        title: 'Deuda Saldada',
        lines: [
          'La fogata seguirá ardiendo aquí mientras dure la estación prestada.',
          'Las compuertas siguen abiertas para ti. No me pidas que rece a tu espejo.',
        ],
      };
    }
  }

  // Act 2 — Peregrino de Cobre: Beat 4 Tide Reader (marks tideReaderReady)
  if (npc.id === 'npc_peregrino_cobre') {
    const canReadTide = ctx.laNotaFound || ctx.fleaBossDefeated;
    if (canReadTide && !ctx.tideReaderReady) {
      return {
        title: 'Lector de Mareas',
        lines: [
          ...(alreadyTalked ? npc.repeatLines : npc.introLines),
          ctx.laNotaFound
            ? 'Siento esa vibración en tu capa… traes la mitad que faltaba de la nana. Con ella puedo leer cuándo cede la marea de sal.'
            : 'Traes el olor de la niebla verde de la pulga. Los viejos marinos decían que ese mismo compás anuncia la bajamar de sal.',
        ],
        options: [
          {
            id: 'opt_peregrino_tide',
            label: 'Pedir la carta de mareas del Mar de Sal',
            tone: 'curious',
            act2Event: 'tideReaderReady',
            nextSubtitle: 'Carta de Mareas Lista',
            nextLines: [
              'Dos estes hay, y no se parecen: el de la sal se navega; el de la danza solo se cuenta. No confundas los puertos.',
              'Aquí tienes: tres marcas de tiza para esquivar los bajos blancos. La Botera Zazil conoce cada bajo; cuando lo tengas todo, búscala en el canal.',
            ],
          },
        ],
      };
    }
  }

  // Act 2 — Botera Zazil: Beat 4 Salt Sea Crossing preparation (Act 2.5 handoff)
  if (npc.id === 'npc_ant_botera') {
    const toll = countSaltSeaToll(ctx);
    const ready = isSaltSeaCrossingReady(ctx);
    if (ready) {
      return {
        title: 'La Barca del Mar de Sal',
        lines: [
          'Tienes La Nota, la barca del Embarcadero Hundido, la carta de mareas y las compuertas de Ahau abiertas.',
          'Al otro lado te esperan las salinas. La marea baja al amanecer.',
        ],
        options: [
          {
            id: 'opt_zazil_ready',
            label: 'Preparar la barca',
            tone: 'curious',
            act2Event: 'saltSeaReady',
            nextSubtitle: 'Mar de Sal · Barca Lista',
            nextLines: [
              'Amarré el remo con brea fresca. Cuando quieras cruzar hacia el Mar de Sal, la barca estará lista en el canal.',
            ],
          },
        ],
      };
    }
    if (ctx.laNotaFound || ctx.boatRecovered || toll > 0) {
      return {
        title: 'Peaje del Mar de Sal',
        lines: [
          `Para zarpar al Mar de Sal hacen falta cuatro cosas, peregrino: la nota correcta, una barca, quien lea la marea y las compuertas abiertas. Hoy llevas ${toll} de tres.`,
          ctx.laNotaFound
            ? 'Y traes la Nota: los del este la querrán oír.'
            : 'Y no traes nada que los del este quieran oír. Algo habrá que cantarles.',
          'La última barca duerme en el muelle hundido: la puerta está aquí mismo, junto al canal. La marea la lee el Peregrino de Cobre. Las compuertas del acueducto las guarda el Custodio Ahau, y no las abre por fe.',
        ],
      };
    }
  }

  if (ctx.bossDefeated && npc.postBossLines && npc.postBossLines.length > 0 && !ctx.talkedNpcs.has(`postboss_${npc.id}`)) {
    ctx.talkedNpcs.add(`postboss_${npc.id}`);
    return {
      title: 'Agradecido por el descanso',
      lines: npc.postBossLines,
    };
  }

  // Act 2 — Maestro Kuwagata (Japanese stag beetle bathhouse owner in Termas de la Veta)
  if (npc.id === 'npc_encargada_termas') {
    const metMoon = ctx.talkedNpcs.has('moon_melchor_met');
    return {
      title: npc.title,
      lines: alreadyTalked ? npc.repeatLines : npc.introLines,
      options: [
        {
          id: 'opt_termas_origen',
          label: '¿De dónde vienes?',
          tone: 'curious',
          recordsFlags: ['termas_story_origin'],
          nextSubtitle: 'Un viajero de otro bosque',
          nextLines: [
            'Me mudé acá hace mucho tiempo, cuando mis astas apenas tenían el lustre de la madera joven.',
            'Crucé las salinas desde unos bosques lejanos de bambú buscando un rincón tranquilo. Las hormigas me dejaron labrar estos muros de piedra circular sobre su veta tibia.',
            'Por nostalgia sembré unos brotes de bambú en piedra de ceniza, aunque el hogar entero ya habla el idioma de esta ciudad.',
          ],
        },
        {
          id: 'opt_termas_negocio',
          label: '¿Y el negocio con la plaga?',
          tone: 'normal',
          recordsFlags: ['termas_story_business'],
          nextSubtitle: 'Vapor contra la niebla',
          nextLines: [
            'Afuera muchos cierran sus postigos por miedo, pero a pesar de la plaga, el negocio es próspero.',
            'Quien pasa un rato en la poza mineral siente ceder el temblor de los huesos, limpia el polvo de sus antenas y regresa al día siguiente con sus Naureis.',
            metMoon
              ? 'Hasta los curiosos de esa luna pálida del este bajan a remojarse antes de volver a sus balcones.'
              : 'Mientras la veta siga tibia bajo el suelo, aquí siempre habrá clientes y caldo en la lumbre.',
          ],
        },
        {
          id: 'opt_termas_poza',
          label: 'Sobre la poza termal',
          tone: 'normal',
          nextSubtitle: 'Regla de la casa',
          nextLines: [
            'El letrero junto al borde marca veinte Naureis por un baño completo: el agua agradece la compañía.',
            ctx.explorerRecruited
              ? 'Veo que ya caminas con un compañero de lámpara. Acercaos al letrero de la poza cuando queráis recuperar el vigor.'
              : 'Si más adelante viajas con alguien que guarde tu espalda, volved juntos y os preparo el baño enseguida.',
          ],
        },
      ],
    };
  }

  // Act 2 — Melchor, engineer of the newborn moon faith (custom 3-stance question, like Ixbal's quest)
  if (npc.id === 'npc_melchor') {
    const stances = ['moon_faith_joined', 'moon_faith_curious', 'moon_faith_doubted'] as const;
    const stance = stances.find((f) => ctx.talkedNpcs.has(f));
    if (ctx.talkedNpcs.has('moon_melchor_met') && stance) {
      const followUp: Record<(typeof stances)[number], string[]> = {
        moon_faith_joined: [
          'Los oyentes ya te cuentan entre los suyos. Siéntate en las gradas cuando la Luna salga.',
          'Y dile al Orador Rojo, si lo ves, que su fogata no me molesta: solo pido un lugar donde mirar.',
        ],
        moon_faith_curious: [
          '¿Volviste a mirar por el ocular? El disco menguó un sexto desde tu visita. La Luna no espera a nadie, pero siempre vuelve.',
          'Cuando quieras contradice mis números: la pizarra está arriba, en el balcón.',
        ],
        moon_faith_doubted: [
          'Sigo sin convencerte, y eso me gusta. Una fe que no admite una réplica es solo otra hoguera.',
          'Mide. Vuelve. La Luna seguirá ahí, sin pedirte nada.',
        ],
      };
      // Once per run: the cradle fragment. He offers it himself — he knows the player came up from the tower.
      if (!ctx.talkedNpcs.has('moon_melchor_star_told')) {
        return {
          title: 'Ingeniero de la Luna Naciente',
          lines: followUp[stance],
          options: [
            {
              id: 'opt_melchor_estrella',
              label: '¿Y la Estrella Lejana?',
              tone: 'curious',
              recordsFlags: ['moon_melchor_star_told'],
              nextSubtitle: 'Lo que los cuadernos dejaron a medias',
              nextLines: MELCHOR_STAR_LINES,
            },
          ],
        };
      }
      // Beat 3: unlocked after 2 echoes OR entering the Lunar East — connects Ciclo n.º 30 & points to Ocular Mayor
      const visitedEast =
        Boolean(ctx.visitedRooms?.has('barrio_cuerdas')) ||
        Boolean(ctx.visitedRooms?.has('escalera_vigilia')) ||
        Boolean(ctx.visitedRooms?.has('ocular_mayor'));
      if (isMelchorBeat3Ready(ctx, visitedEast) && !ctx.moonChoirDefeated && !ctx.talkedNpcs.has('act2_melchor_beat3')) {
        return {
          title: 'Ciclo n.º 30',
          lines: [
            'Volviste con los ecos… entonces ya oíste lo que yo no quise anotar en la pizarra.',
            'La noche en que encendí el proyector nació una larva en el barrio de las cuerdas. Duerme poco y oye mucho: tararea la mitad de la nana que nadie ha cantado.',
            'Una nana a medias es una promesa, peregrino. Una nana completa es una alarma: hay que romperla antes de que despierte lo que mece.',
            ctx.talkedNpcs.has(NINO_CLIMB_FLAG)
              ? 'Ya subió solo, dormido, por los veintisiete peldaños hasta el Ocular Mayor. Si el coro termina la canción antes de que llegues, despertará algo que lleva siglos meciéndose.'
              : 'Ve primero a oírlo: está abajo, entre las cuerdas. Luego sube los veintisiete peldaños hasta el Ocular Mayor.',
          ],
          options: [
            {
              id: 'opt_melchor_beat3',
              label: 'Subir al Ocular Mayor',
              tone: 'warning',
              act2Event: 'melchorBeat3',
              nextSubtitle: 'Rumbo al Ocular Mayor',
              nextLines: [
                'Jamás toques al niño: él solo duerme. Los aros de plata cargan el canto. Rompe los aros cuando brillen.',
                'Nos vemos en la cúpula.',
              ],
            },
          ],
        };
      }
      if (ctx.moonChoirDefeated) {
        return {
          title: 'El Espejo Roto',
          lines: [
            'La lente está partida… y no pienso repararla.',
            'La Luna sigue arriba; el espejo era solo para aprender a mirarla.',
            'La Nota que dejó el niño vale más que mi lente: llévala al canal. Los salineros del este solo escuchan a quien trae la mitad que les falta.',
          ],
        };
      }
      return { title: 'Ingeniero de la Luna Naciente', lines: followUp[stance] };
    }
    return {
      title: 'Ingeniero de la Luna Naciente',
      lines: [
        ...npc.introLines,
        'Sube a mi balcón si quieres leer mis números: la Luna crece y mengua cada veintisiete pasos de vigilia. Ni las estrellas cosidas son tan puntuales.',
      ],
      options: [
        {
          id: 'opt_moon_faith',
          label: 'Una luz verdadera',
          tone: 'curious',
          recordsFlags: ['moon_melchor_met', 'moon_faith_joined'],
          nextSubtitle: 'Oyente del Común Lunar',
          nextLines: [
            'Entonces ya eres de los nuestros. No hay juramento ni sello: solo mirar arriba y no tener miedo.',
            'Y dile a los de la veta que la Luna no les roba el calor; solo les devuelve la mirada.',
          ],
        },
        {
          id: 'opt_moon_see',
          label: 'Deja que mire por tu aparato',
          tone: 'normal',
          recordsFlags: ['moon_melchor_met', 'moon_faith_curious'],
          nextSubtitle: 'Vista por el ocular',
          nextLines: [
            'Acércate. No toques la lente: es cobre de las salinas y se raya con un aliento.',
            '¿La ves? Quieta. Fría. Irrepetible. Los que cosimos astros tardamos años en aceptar lo que no podemos fabricar.',
          ],
        },
        {
          id: 'opt_moon_doubt',
          label: 'Otro espejo engañoso',
          tone: 'warning',
          recordsFlags: ['moon_melchor_met', 'moon_faith_doubted'],
          nextSubtitle: 'Escepticismo honesto',
          nextLines: [
            'Bien. Dudar es la primera plegaria de la ciencia.',
            'Entonces no te pido que creas: te pido que midas. Sube a mi balcón, lee mi pizarra y contradice mis números.',
          ],
        },
      ],
    };
  }

  // Act 2 — the newborn moon faith ripples through the ant folk once the player has met Melchor
  if (
    ctx.talkedNpcs.has('moon_melchor_met') &&
    npc.moonLines &&
    npc.moonLines.length > 0 &&
    !ctx.talkedNpcs.has(`moon_${npc.id}`)
  ) {
    ctx.talkedNpcs.add(`moon_${npc.id}`);
    return {
      title: 'Bajo la Luna Naciente',
      lines: [...(alreadyTalked ? npc.repeatLines : npc.introLines), ...npc.moonLines],
    };
  }

  const baseLines = alreadyTalked ? npc.repeatLines : npc.introLines;
  const extraLines: string[] = [];
  if (ctx.room.id === 'aldea_ceniza' && ctx.domeWatcherKilled && !ctx.talkedNpcs.has(`darksky_${npc.id}`)) {
    ctx.talkedNpcs.add(`darksky_${npc.id}`);
    extraLines.push(
      'Además… ¿notaste el cielo sobre la aldea? Desde hace un rato las luces falsas dejaron de parpadear y parecen mirarnos en la oscuridad.'
    );
  }
  if (ctx.hasHarkenbell && townBellReaction && ctx.talkedNpcs.has(`bell_shown_${npc.id}`)) {
    extraLines.push(townBellReaction.reminder);
  }

  return {
    title: npc.title,
    lines: extraLines.length > 0 ? [...baseLines, ...extraLines] : baseLines,
  };
}

export function updatePickups(ctx: ControllerContext): void {
  const p = ctx.player;
  for (const item of ctx.room.pickups) {
    if (ctx.collectedPickups.has(item.id)) continue;
    if (item.id === 'shrine_double_jump' && ctx.room.id === 'camara_arana' && !ctx.bossDefeated) continue;
    if (item.id === 'pickup_nail_atalaya' && ctx.room.id === 'atalaya_trono' && !ctx.towerBossDefeated) continue;
    if (item.id === 'pickup_vessel_taller' && !ctx.talkedNpcs.has('taller_vitrine_open')) continue;
    if (item.id === 'pickup_relic_diapason' && !ctx.talkedNpcs.has('celda_bowl_revealed')) continue;
    if (item.kind === 'questCrystal' && !ctx.talkedNpcs.has('quest_mark_accepted')) continue;
    const box = { x: item.x - 24, y: item.y - 24, w: 48, h: 48 };
    if (rectsOverlap(p, box)) {
      if (item.kind === 'naurei') {
        collectNaurei(ctx, item);
      } else {
        collectItem(ctx, item);
      }
    }
  }
}

/** Naureis coins are picked up on touch: a chime and sparks, no discovery card */
function collectNaurei(ctx: ControllerContext, item: PickupItem): void {
  const amount = Math.max(1, Math.floor(item.amount ?? 1));
  ctx.collectedPickups.add(item.id);
  ctx.naureis = (ctx.naureis ?? 0) + amount;
  ctx.audio?.playCoin?.();
  ctx.burstParticles(item.x, item.y, 10 + Math.min(8, amount), '#f2c272', 150, 230, 'spark');
  ctx.persistSave();
  ctx.emitHud();
}

export function collectItem(ctx: ControllerContext, item: PickupItem): void {
  ctx.collectedPickups.add(item.id);
  ctx.audio.playDiscovery();
  ctx.burstParticles(item.x, item.y, 26, item.kind === 'questCrystal' ? '#ff7a84' : '#efe7d6', 220, -40, 'soul');

  if (item.kind === 'dashShrine') ctx.player.hasDash = true;
  else if (item.kind === 'doubleJumpShrine') ctx.player.hasDoubleJump = true;
  else if (item.kind === 'maskShard') {
    ctx.player.maxHp += 1;
    ctx.player.hp = ctx.player.maxHp;
  } else if (item.kind === 'vesselShard') {
    ctx.player.maxLucidez += 33;
    ctx.player.lucidez = ctx.player.maxLucidez;
  } else if (item.kind === 'nailSeal') {
    ctx.player.nailDamage += 6;
  } else if (item.kind === 'relic') {
    ctx.relicsFound += 1;
  } else if (item.kind === 'boatKey') {
    ctx.boatRecovered = true;
    ctx.audio.playLullabyMotif(2);
  } else if (item.kind === 'laNota') {
    ctx.laNotaFound = true;
  }

  // Taller de los Hilos: taking the Carrete unseals a maintenance loomAutomaton
  if (item.id === 'pickup_vessel_taller' && ctx.room.id === 'taller_hilos' && !ctx.talkedNpcs.has('taller_automaton_released')) {
    ctx.talkedNpcs.add('taller_automaton_released');
    const spawned = spawnEnemiesForRoom({
      ...ctx.room,
      enemies: [
        {
          id: 'e_taller_automaton',
          kind: 'loomAutomaton',
          x: 690,
          y: 726,
          patrolMinX: 520,
          patrolMaxX: 900,
        },
      ],
    });
    ctx.enemies.push(...spawned);
    ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.35);
    ctx.audio.playHammerClang(0.55);
    ctx.burstParticles(690, 726, 18, '#ffd98a', 210, -40, 'spark');
  }

  // Taller de los Hilos: taking the Carrete unseals a maintenance loomAutomaton
  if (item.id === 'pickup_vessel_taller' && ctx.room.id === 'taller_hilos' && !ctx.talkedNpcs.has('taller_automaton_released')) {
    ctx.talkedNpcs.add('taller_automaton_released');
    const spawned = spawnEnemiesForRoom({
      ...ctx.room,
      enemies: [
        {
          id: 'e_taller_automaton',
          kind: 'loomAutomaton',
          x: 690,
          y: 726,
          patrolMinX: 520,
          patrolMaxX: 900,
        },
      ],
    });
    ctx.enemies.push(...spawned);
    ctx.shakeTrauma = Math.max(ctx.shakeTrauma, 0.35);
    ctx.audio.playHammerClang(0.55);
    ctx.burstParticles(690, 726, 18, '#ffd98a', 210, -40, 'spark');
  }

  const qcFound =
    item.kind === 'questCrystal'
      ? ['pickup_qc_cuevas', 'pickup_qc_galerias', 'pickup_qc_cenote'].filter((id) =>
          ctx.collectedPickups.has(id)
        ).length
      : 0;

  ctx.activeDiscovery = {
    title: item.kind === 'questCrystal' ? `${item.name} (${qcFound}/3)` : item.name,
    subtitle:
      item.kind === 'dashShrine' || item.kind === 'doubleJumpShrine'
        ? 'Habilidad Despertada'
        : item.kind === 'relic'
          ? 'Reliquia del Desierto'
          : item.kind === 'questCrystal'
            ? 'Encargo de Marcador Ixbal'
            : item.kind === 'boatKey'
              ? 'Barca del Mar de Sal'
              : 'Bendición de Sal',
    description: item.description,
    kind: item.kind,
  };
  ctx.clearInputs();
  ctx.persistSave();
  ctx.emitHud();
}

export function updateInteractables(ctx: ControllerContext): void {
  const px = ctx.player.x + ctx.player.w / 2;
  const py = ctx.player.y + ctx.player.h / 2;
  let found: ControllerContext['nearbyInteractable'] = null;

  for (const tab of ctx.room.loreTablets) {
    if (Math.hypot(px - tab.x, py - (tab.y - 40)) < 76) {
      const label =
        tab.kind === 'reliquary'
          ? 'Examinar'
          : tab.kind === 'brassLog'
            ? 'Consultar'
            : tab.kind === 'starLoom'
              ? 'Escuchar'
              : tab.kind === 'bellAltar'
                ? 'Leer salterio'
                : tab.kind === 'mesoStele'
                  ? 'Descifrar estela'
                  : tab.kind === 'lunarLectern'
                    ? 'Leer partitura'
                    : tab.kind === 'bambooScroll'
                      ? 'Leer tablilla'
                      : 'Leer';
      found = {
        x: tab.x,
        y: tab.y,
        label,
        action: () => {
          ctx.readTablets.add(tab.id);
          if (tab.id === 'lore_cenote_agua' && !ctx.echoSilence) {
            ctx.triggerAct2Event('echoSilence');
          }
          ctx.activeLore = tab;
          ctx.clearInputs();
          ctx.audio.playTabletOpen();
          ctx.persistSave();
          ctx.emitHud();
        },
      };
      break;
    }
  }

  if (!found && ctx.room.npcs) {
    for (const npc of ctx.room.npcs) {
      if (npc.isRecruitableExplorer && ctx.explorerRecruited) continue;
      if (npc.requiresFlag && !ctx.talkedNpcs.has(npc.requiresFlag)) continue;
      if (npc.hidesWithFlag && ctx.talkedNpcs.has(npc.hidesWithFlag)) continue;
      if (npc.hideWhileBossFight && ctx.boss?.active && !ctx.boss.defeated) continue;
      if (npc.id === 'npc_kurokabu_guard' && ctx.boss?.kind === 'kabutoWarden' && ctx.boss.active && !ctx.boss.defeated) continue;
      const dist = Math.hypot(px - npc.x, py - (npc.y - 44));
      const isStarmaker = ctx.starmakerChoice === 'yes';

      // Trigger one-time surprised hop animation + tiny bug chirp when player first enters NPC's view
      const existingAnim = ctx.npcAnims[npc.id];
      if (!isStarmaker && !(npc.opensDomeScene && ctx.domeWatcherKilled) && dist < 145 && !existingAnim?.triggeredSurprise) {
        ctx.npcAnims[npc.id] = {
          kind: 'surprised',
          timer: 0.55,
          triggeredSurprise: true,
        };
        ctx.audio.playNpcVoice(npc.visual, 'surprised');
      }

      if (dist < 88) {
        const hasAskedAlready = ctx.starmakerChoice !== 'none';
        const promptLabel = npc.opensDomeScene
          ? ctx.domeWatcherKilled
            ? 'Contemplar restos'
            : ctx.domeNpcMet
              ? 'Acercarse al Vigía'
              : 'Escuchar al Vigía'
          : isStarmaker
            ? npc.hostilePrompt ?? 'Hablar'
            : npc.isRecruitableExplorer
              ? 'Reclutar / Hablar'
              : npc.isMerchant
                ? 'Comerciar'
                : 'Hablar';
        found = {
          x: npc.x,
          y: npc.y,
          label: promptLabel,
          action: () => {
            const alreadyTalked = ctx.talkedNpcs.has(npc.id);
            ctx.talkedNpcs.add(npc.id);
            ctx.clearInputs();
            ctx.player.facing = npc.x >= px ? 1 : -1;

            if (npc.opensDomeScene) {
              if (!ctx.domeNpcMet) {
                ctx.openDomeScene('dialogue');
              } else if (!ctx.domeWatcherKilled) {
                ctx.openDomeScene('execution');
              } else {
                ctx.audio.setDialogueDuck(true);
                ctx.activeDialogue = {
                  npcId: npc.id,
                  name: npc.name,
                  title: 'Silencio consumado',
                  visual: npc.visual,
                  lines: [
                    'Solo queda la túnica vacía, una campanilla caída y un silencio que aplasta los oídos.',
                    'Arriba, cada falsa estrella sigue clavada en ti sin parpadear.',
                  ],
                  lineIndex: 0,
                  isSilent: true,
                };
                ctx.emitHud();
              }
              return;
            }

            ctx.audio.setDialogueDuck(true);
            const payload = buildNpcDialoguePayload(ctx, npc, alreadyTalked);
            const animKind = payload.isSilent ? 'silent' : payload.isHostile ? 'hostile' : 'talking';
            ctx.npcAnims[npc.id] = {
              kind: animKind,
              timer: payload.isHostile ? 0.45 : 0,
              triggeredSurprise: true,
            };
            ctx.audio.playNpcVoice(npc.visual, payload.isSilent ? 'silent' : payload.isHostile ? 'hostile' : 'normal');
            ctx.activeDialogue = {
              npcId: npc.id,
              name: npc.name,
              title: payload.title,
              visual: npc.visual,
              lines: payload.lines,
              lineIndex: 0,
              options: payload.options,
              isHostile: payload.isHostile,
              isSilent: payload.isSilent,
            };

            ctx.persistSave();
            ctx.emitHud();
          },
        };
        break;
      }
    }
  }

  // Interactable building doorways (e.g. entering/leaving Termas de la Veta)
  if (!found) {
    for (const door of ctx.room.doors ?? []) {
      const cx = door.x + door.w * 0.5;
      const inX = px >= door.x - 28 && px <= door.x + door.w + 28;
      const inY = py >= door.y - 20 && py <= door.y + door.h + 24;
      if (inX && inY) {
        found = {
          x: cx,
          y: door.y + 42,
          label: door.label,
          action: () => {
            ctx.audio.playBrazier();
            ctx.transition = {
              active: true,
              stage: 'out',
              targetRoom: door.targetRoom,
              targetX: door.targetX,
              targetY: door.targetY,
            };
          },
        };
        break;
      }
    }
  }

  // Termas de la Veta: pay at the basin's edge (or inside the indoor pool) and soak with the Explorer
  if (!found) {
    for (const spring of ctx.room.hotSprings ?? []) {
      const springLeft = spring.x - spring.w * 0.5;
      const springRight = spring.x + spring.w * 0.5;
      const beside = px >= springLeft - 68 && px <= springRight + 68;
      const atRim = Math.abs(py - (spring.waterY + 10)) < 85;
      if (beside && atRim) {
        const promptX = spring.indoor ? Math.max(springLeft + 24, Math.min(springRight - 24, px)) : spring.x;
        found = {
          x: promptX,
          y: spring.waterY,
          label: ctx.explorerRecruited ? `Baño en parejas · ${spring.cost} N` : 'Leer letrero',
          action: () => startHotSpring(ctx, spring),
        };
        break;
      }
    }
  }

  if (!found) {
    for (const b of ctx.room.braziers) {
      if (Math.hypot(px - b.x, py - (b.y - 32)) < 82) {
        found = {
          x: b.x,
          y: b.y,
          label: 'Descansar',
          action: () => {
            ctx.litBraziers.add(b.id);
            ctx.player.hp = ctx.player.maxHp;
            ctx.player.lucidez = Math.max(ctx.player.lucidez, 66);
            ctx.player.checkpointRoom = ctx.room.id;
            ctx.player.checkpointX = b.x - 14;
            ctx.player.checkpointY = b.y - ctx.player.h - 2;
            restoreCompanion(ctx);
            ctx.audio.playBrazier();
            ctx.spawnParticle(b.x, b.y - 42, 0, 0, 56, 0.55, '#d89a56', 0, 'ring');
            ctx.burstParticles(b.x, b.y - 42, 16, '#efe7d6', 140, -60, 'soul');
            ctx.persistSave();
            ctx.emitHud();
          },
        };
        break;
      }
    }
  }

  if (!found && ctx.companion && ctx.companion.active) {
    const bossFighting = Boolean(
      ctx.boss && ctx.boss.active && !ctx.boss.defeated && ctx.boss.move !== 'ko'
    );
    const comp = ctx.companion;
    if (!bossFighting && Math.hypot(px - comp.x, py - (comp.y - 42)) < 94) {
      found = {
        x: comp.x,
        y: comp.y,
        label: ctx.bossDefeated && !ctx.talkedNpcs.has('companion_post_boss') ? 'Hablar' : 'Charlar',
        action: () => {
          ctx.clearInputs();
          ctx.player.facing = comp.x >= px ? 1 : -1;
          comp.facing = px >= comp.x ? 1 : -1;
          comp.action = 'talk';
          ctx.audio.setDialogueDuck(true);
          ctx.audio.playNpcVoice('firstPilgrim', 'normal');
          const { title, lines, options } = buildCompanionDialogue(ctx, comp);
          ctx.activeDialogue = {
            npcId: 'companion',
            name: 'El explorador',
            title,
            visual: 'firstPilgrim',
            lines,
            lineIndex: 0,
            options,
          };
          ctx.persistSave();
          ctx.emitHud();
        },
      };
    }
  }

  if (!found) {
    for (const g of ctx.room.gates) {
      if (g.variant === 'harmonicSeal') continue;
      if (!ctx.openedGates.has(g.id) && Math.hypot(px - g.leverX, py - (g.leverY - 20)) < 72) {
        const isSeedDoor = g.variant === 'seedDoor';
        found = {
          x: g.leverX,
          y: g.leverY,
          // La Atalaya's Great Seed Door is rung open with its campanilla, not levered
          label: isSeedDoor ? 'Tañer campanilla' : 'Abrir atajo',
          action: () => {
            ctx.openedGates.add(g.id);
            if (isSeedDoor) {
              ctx.audio.playSacredBell(0.85, 1.0);
              ctx.audio.playSacredBell(1.12, 0.7);
              ctx.audio.playBossSlam();
              ctx.burstParticles(g.x + g.w * 0.5, g.y + g.h * 0.5, 26, '#eef4ff', 220, 40, 'seed');
            } else {
              ctx.audio.playWallCrack(true);
            }
            ctx.shakeTrauma = 0.45;
            ctx.persistSave();
            ctx.emitHud();
          },
        };
        break;
      }
    }
  }

  // Interactive Lunar props: silenceBowl, draftingTable blueprint, locked vitrineCase hint
  if (!found) {
    for (const prop of ctx.room.props) {
      if (prop.kind === 'silenceBowl' && Math.hypot(px - prop.x, py - (prop.y - 30)) < 80) {
        found = {
          x: prop.x,
          y: prop.y,
          label: ctx.talkedNpcs.has('celda_bowl_revealed') ? 'Tañer cuenco' : 'Rozar cuenco',
          action: () => {
            if (!ctx.talkedNpcs.has('celda_bowl_revealed')) {
              ctx.talkedNpcs.add('celda_bowl_revealed');
              ctx.audio.playSacredBell(1.12, 0.9);
              ctx.audio.playLullabyMotif(2);
              ctx.spawnParticle(prop.x, prop.y - 24, 0, 0, 96, 0.78, '#a8e4ff', 0, 'ring');
              ctx.burstParticles(prop.x, prop.y - 24, 20, '#d6f2ff', 170, -60, 'spark');
              ctx.activeLore = {
                id: 'lore_celda_bowl_secret',
                x: prop.x,
                y: prop.y,
                title: 'Cuenco del Silencio',
                subtitle: 'Inscripción bajo la cal',
                kind: 'lunarLectern',
                lines: [
                  'El agua del cuenco traza dos ondas limpias y despierta la cal del muro.',
                  'Bajo la piedra resuena una vieja advertencia: «Quien lleve el diapasón al compás escuchará el hilo antes de que tense».',
                  'En lo alto del nicho brilla ahora el Diapasón de Plata.',
                ],
              };
              ctx.clearInputs();
              ctx.persistSave();
              ctx.emitHud();
            } else {
              ctx.audio.playSacredBell(1.24, 0.5);
              ctx.spawnParticle(prop.x, prop.y - 24, 0, 0, 68, 0.5, '#a8e4ff', 0, 'ring');
            }
          },
        };
        break;
      }
      if (prop.kind === 'draftingTable' && Math.hypot(px - prop.x, py - (prop.y - 36)) < 84) {
        found = {
          x: prop.x,
          y: prop.y,
          label: 'Ver plano',
          action: () => {
            ctx.activeLore = {
              id: 'lore_taller_blueprint',
              x: prop.x,
              y: prop.y,
              title: 'Plano del Proyector',
              subtitle: 'Lámina de cobre de Melchor',
              kind: 'lunarLectern',
              lines: [
                'Esquema del proyector lunar trazado con tiza blanca sobre lámina de cobre.',
                'Cinco aros numerados rodean un espejo partido: tres de plata corta, dos de acorde largo.',
                'Al pie del margen, Melchor anotó una llave: «Afinar los tres carretes del taller en orden ascendente: I → II → III».',
              ],
            };
            ctx.clearInputs();
            ctx.audio.playTabletOpen();
            ctx.emitHud();
          },
        };
        break;
      }
      if (
        prop.kind === 'vitrineCase' &&
        !ctx.talkedNpcs.has('taller_vitrine_open') &&
        Math.hypot(px - prop.x, py - (prop.y - 42)) < 82
      ) {
        found = {
          x: prop.x,
          y: prop.y,
          label: 'Vitrina sellada',
          action: () => {
            ctx.activeLore = {
              id: 'lore_taller_vitrine',
              x: prop.x,
              y: prop.y,
              title: 'Vitrina de Bronce',
              subtitle: 'Seguro de tres carretes',
              kind: 'lunarLectern',
              lines: [
                'El cristal frío vibra ligeramente pero el pestillo de bronce sigue echado.',
                'Tres cables de plata corren desde la cerradura hasta los carretes tensores marcados con números romanos.',
              ],
            };
            ctx.clearInputs();
            ctx.audio.playHammerClang(0.28);
            ctx.emitHud();
          },
        };
        break;
      }
    }
  }

  // Interactive Lunar props: silenceBowl, draftingTable blueprint, locked vitrineCase hint
  if (!found) {
    for (const prop of ctx.room.props) {
      if (prop.kind === 'silenceBowl' && Math.hypot(px - prop.x, py - (prop.y - 30)) < 80) {
        found = {
          x: prop.x,
          y: prop.y,
          label: ctx.talkedNpcs.has('celda_bowl_revealed') ? 'Tañer cuenco' : 'Rozar cuenco',
          action: () => {
            if (!ctx.talkedNpcs.has('celda_bowl_revealed')) {
              ctx.talkedNpcs.add('celda_bowl_revealed');
              ctx.audio.playSacredBell(1.12, 0.9);
              ctx.audio.playLullabyMotif(2);
              ctx.spawnParticle(prop.x, prop.y - 24, 0, 0, 96, 0.78, '#a8e4ff', 0, 'ring');
              ctx.burstParticles(prop.x, prop.y - 24, 20, '#d6f2ff', 170, -60, 'spark');
              ctx.activeLore = {
                id: 'lore_celda_bowl_secret',
                x: prop.x,
                y: prop.y,
                title: 'Cuenco del Silencio',
                subtitle: 'Inscripción bajo la cal',
                kind: 'lunarLectern',
                lines: [
                  'El agua del cuenco traza dos ondas limpias y despierta la cal del muro.',
                  'Bajo la piedra resuena una vieja advertencia: «Quien lleve el diapasón al compás escuchará el hilo antes de que tense».',
                  'En lo alto del nicho brilla ahora el Diapasón de Plata.',
                ],
              };
              ctx.clearInputs();
              ctx.persistSave();
              ctx.emitHud();
            } else {
              ctx.audio.playSacredBell(1.24, 0.5);
              ctx.spawnParticle(prop.x, prop.y - 24, 0, 0, 68, 0.5, '#a8e4ff', 0, 'ring');
            }
          },
        };
        break;
      }
      if (prop.kind === 'draftingTable' && Math.hypot(px - prop.x, py - (prop.y - 36)) < 84) {
        found = {
          x: prop.x,
          y: prop.y,
          label: 'Ver plano',
          action: () => {
            ctx.activeLore = {
              id: 'lore_taller_blueprint',
              x: prop.x,
              y: prop.y,
              title: 'Plano del Proyector',
              subtitle: 'Lámina de cobre de Melchor',
              kind: 'lunarLectern',
              lines: [
                'Esquema del proyector lunar trazado con tiza blanca sobre lámina de cobre.',
                'Cinco aros numerados rodean un espejo partido: tres de plata corta, dos de acorde largo.',
                'Al pie del margen, Melchor anotó una llave: «Afinar los tres carretes del taller en orden ascendente: I → II → III».',
              ],
            };
            ctx.clearInputs();
            ctx.audio.playTabletOpen();
            ctx.emitHud();
          },
        };
        break;
      }
      if (
        prop.kind === 'vitrineCase' &&
        !ctx.talkedNpcs.has('taller_vitrine_open') &&
        Math.hypot(px - prop.x, py - (prop.y - 42)) < 82
      ) {
        found = {
          x: prop.x,
          y: prop.y,
          label: 'Vitrina sellada',
          action: () => {
            ctx.activeLore = {
              id: 'lore_taller_vitrine',
              x: prop.x,
              y: prop.y,
              title: 'Vitrina de Bronce',
              subtitle: 'Seguro de tres carretes',
              kind: 'lunarLectern',
              lines: [
                'El cristal frío vibra ligeramente pero el pestillo de bronce sigue echado.',
                'Tres cables de plata corren desde la cerradura hasta los carretes tensores marcados con números romanos.',
              ],
            };
            ctx.clearInputs();
            ctx.audio.playHammerClang(0.28);
            ctx.emitHud();
          },
        };
        break;
      }
    }
  }

  ctx.nearbyInteractable = found;
}

export function checkExits(ctx: ControllerContext): void {
  const p = ctx.player;
  for (const exit of ctx.room.exits) {
    if (exit.requiresBossDefeated && !ctx.bossDefeated) continue;
    if (exit.requiresTowerBossDefeated && !ctx.towerBossDefeated) continue;
    if (exit.requiresCrimsonGateExploded && !ctx.crimsonGateExploded) continue;
    if (exit.requiresBambooBossDefeated && !ctx.bambooBossDefeated) continue;
    if (rectsOverlap(p, exit)) {
      ctx.transition = {
        active: true,
        stage: 'out',
        targetRoom: exit.targetRoom,
        targetX: exit.targetX,
        targetY: exit.targetY,
      };
      break;
    }
  }
}
