# Plan de Mejora y Rediseño: Zona Lunar Este y *El Coro de Plata*

Este documento recoge un plan estructurado para llevar la zona lunar oriental (*Barrio de las Cuerdas*, *Taller de los Hilos de Plata*, *Escalera de Vigilia*, *Celda de los Oyentes*, *El Ocular Mayor* y *Embarcadero Hundido*) al nivel de diseño, arte, combate y cohesión narrativa de las zonas principales del juego (*La Atalaya*, *Bosque/Ciudad del Bambú*, *Canales Altos* y *Ciudad de las Hormigas*).

---

## 1. Diagnóstico rápido de lo que falla hoy

| Pilar | Estado actual en Zona Lunar Este | Estándar de las zonas insignia |
| :--- | :--- | :--- |
| **Nivelación** | Salas rectangulares planas o con pocas repisas aisladas; cero atajos, muros rompibles, espinas ni plataformas *crumble*. | Verticalidad real, loops de retorno, secretos en altura, plataformas con mecánicas variadas y ritmo claro. |
| **Arte y Props** | Plataformas recicladas de *La Atalaya* (cadenas + Semilla de la Vida), estelas mesoamericanas, edificios sin terminar y props sin halo de luz integrado. | Arquitectura 2.5D propia, iluminación pictórica coherente con el bioma y cero choque iconográfico con facciones rivales. |
| **Enemigos** | Solo 5 enemigos en todo el distrito este (4 acólitos y 1 escarabajo reciclado); 3 salas completamente vacías. | Bestiario temático propio con combinación de amenazas terrestres, aéreas y de escudo. |
| **Jefe (*El Coro de Plata*)** | Entidad estática con ciclo fijo de 3 ataques, sin *parry*, cooperación pasiva de Melchor y exceso de carteles explicativos. | Presencia física y cinemática, ataques deflectables, lectura visual/sonora sin texto y agencia real del jugador. |
| **Cohesión de Mundo** | El Explorador no tiene ni una sola línea en toda la zona (cae en el texto genérico del Acto 1) y las calles carecen de vida ambiental. | Reacciones por sala del compañero, NPCs ambientales activos y progresión orgánica sin recados forzados. |

---

## 2. Rediseño de Niveles y Flujo Metroidvania

### A. Solución al bloqueo artificial y retorno (*Backtracking*)
* **Problema actual:** Si el jugador llega a *El Ocular Mayor* sin haber hablado con el niño en el barrio, Melchor lo obliga a bajar a pie por salas casi vacías.
* **Propuesta:**
  1. **Ascensor de poleas / Compuerta de atajo:** Añadir un elevador mecánico de contrapeso (o una compuerta desbloqueable desde arriba con palanca) que conecte la terraza superior de *Escalera de Vigilia* directamente con el extremo este de *Barrio de las Cuerdas* (o con *Común Lunar*), creando un loop metroidvania real tanto para bajar rápido como para reintentar o volver después del jefe.
  2. **Alternativa narrativa más fluida:** Si subiste sin activar la escena del niño, permitir que Melchor señale una mirilla acústica o te dé un impulso rápido de descenso por cable hacia el barrio, o mover el segundo encuentro del niño a la entrada baja de la *Escalera de Vigilia* para que forme parte natural de la ruta principal.

### B. Mejoras sala por sala

#### 1. *Barrio de las Cuerdas*
* **Romper el suelo plano:** Dividir el recorrido en **dos rutas claras** (calle inferior con zanjas de cableado/charcos de condensación fría y una ruta superior continua por tejados y pasarelas de alambre tenso).
* **Alambres resonantes jugables:** En lugar de dos trampolines aislados, hacer que ciertos tramos de cuerda tensa funcionen como **cables elásticos** que vibran y te impulsan al saltar sobre ellos al compás.
* **Secreto metroidvania:** Añadir un muro rompible en el extremo inferior o bajo la estructura circular con un pasadizo hacia una cámara de bobinas oculta (monedas/lore técnico de Melchor).
* **Vida ambiental:** Incluir 2–3 ciudadanos lunares de fondo (aprendices tensando alambres, alguien afinando un tubo, faroles que oscilan cuando pasa la brisa o suena la nana).

#### 2. *Taller de los Hilos de Plata*
* **Convertirlo en una sala con propósito jugable (no solo un cofre en una caja vacía):**
  * **Minipuzzle de afinación (3 carretes):** El `Carrete de Plata Muda` debería estar protegido dentro de una vitrina/bobina cerrada. Alrededor del taller hay 3 carretes tensores marcados con tiza; golpearlos en el orden ascendente del diagrama de Melchor (o mientras vibran) suelta el seguro.
  * **Alternativa de acción:** Al recoger el carrete, una compuerta lateral libera a un autómata de mantenimiento del taller (nuevo enemigo) para que entrar tenga un mínimo de tensión.
  * **Interacción viva:** Que el Tejedor Olin reaccione al estado del `Carrete` y muestre un plano interactivo del proyector sobre la mesa de dibujo.

#### 3. *Escalera de Vigilia* (Hacer honor a los *"27 peldaños"*)
* **Escalar la verticalidad y el ritmo:** Sustituir las 5 repisas flotantes genéricas por un ascenso escalonado en 3 tramos temáticos (Peldaños 1–9, 10–18, 19–27):
  * **Tramo 1 (Pulso):** Plataformas sólidas intercaladas con **peldaños frágiles (`crumble`)** que tiemblan y caen medio segundo después de pisarlos.
  * **Tramo 2 (Pogo y Campanas):** Un pozo vertical o cruce con **aisladores electrificados / púas de plata** pensados para hacer *pogo* con el arma, vigilado por enemigos voladores nuevos que se pueden derribar haciendo sonar las **campanas** colgantes.
  * **Tramo 3 (Desvío y Atajo):** Un **contrapeso móvil** que baja cuando lo golpeas o pisas, revelando el balcón lateral hacia la *Celda de los Oyentes* y un pequeño desvío opcional de habilidad con recompensa en altura antes del Peldaño 27.

#### 4. *Celda de los Oyentes*
* **Dar utilidad real a los elementos de la sala:**
  * **Cuencos de silencio interactivos:** Golpear suavemente los cuencos de agua (`silenceBowl`) debería generar una onda concéntrica calmada que revele inscripciones ocultas en la pared de fondo o desbloquee un nicho secreto con el objeto.
  * **Hacer útil el `Diapasón de Plata`:** Que no sea un ítem meramente pasivo de inventario. Ideas de uso concreto:
    * Durante el combate contra *El Coro de Plata*, llevar el *Diapasón de Plata* ilumina con un destello áureo sutil los aros en la ventana rítmica perfecta, o reduce a 1 golpe la ruptura de la *Berceuse*, o da un pequeño plus de Lucidez al golpear al compás.
    * Fuera del jefe, permite detectar paredes resonantes o escuchar ecos ocultos al interactuar con cuencos/estelas lunares.

#### 5. *Embarcadero Hundido*
* **Unificar identidad visual y conexión espacial:**
  * Añadir elementos del distrito lunar que expliquen la frontera con el cenote (cables de plata cortados cayendo al agua, un farol de tubo lunar iluminando la barca, marcas de tiza en el muelle).
  * Incluir una **compuerta o escotilla de drenaje** que, tras abrirse, conecte con el nivel inferior del *Barrio de las Cuerdas* / *Común Lunar*, evitando que se sienta como un anexo desconectado al que solo se entra por una puerta suelta en el *Barrio de los Canales*.

---

## 3. Dirección Artística, Arquitectura 2.5D y Acabados

### A. Eliminar el reciclaje que contradice el lore
1. **Reemplazar todas las plataformas de *La Atalaya*:**
   * Crear un tipo de plataforma propio del Común Lunar (por ejemplo, **pasarela de cobre y cerámica marfil** o **cuerda tensa con tensores laterales**).
   * Quitar de inmediato las cadenas neogóticas colgadas del techo y el grabado de la *Semilla de la Vida* del Hacedor de Estrellas: la Comuna Lunar de Melchor rechaza esa iconografía.
2. **Sustituir arquitectura y estelas de la Ciudad de las Hormigas:**
   * Cambiar la casa circular mesoamericana del *Barrio de las Cuerdas* por una **estación de bobinado / torre cilíndrica lunar** con cúpula de latón, tubos de vidrio y cables saliendo hacia los tejados.
   * Cambiar las estelas mesoamericanas de todas las salas lunares por un prop propio de lectura: **atril de pizarra y cobre** o **panel de partitura perforada** con una pequeña lámpara cian arriba.

### B. Completar el renderizado y la profundidad 2.5D
1. **Terminar el edificio residencial lunar:** Pasar de una caja plana sin techo a una fachada 2.5D completa con zócalo de piedra lunar, techo inclinado de planchas de cobre, ventanas con luz cálida filtrada, chimenea o respiradero de vapor frío y cables de servicio en el alero.
2. **Integrar iluminación pictórica en los props:** Pasar el sistema de halos suaves de luz al renderizador de props lunares (`condenserColumn`, `tubeLamp`, `controlConsole`, `brokenMoonProjector`, `brassAstrolabe`) para que proyecten resplandores cálidos y cian sobre el entorno en vez de lucir como trazos vectoriales sólidos.
3. **Corregir el parallax del fondo en *Barrio de las Cuerdas*:** Anclar los cables elevados y siluetas de antenas al plano del mundo relativo a la cámara (suelo/techo del nivel), evitando que floten pegados a una coordenada vertical fija de la pantalla.
4. **Sprite completo de Melchor en *El Ocular Mayor*:** Reemplazar la silueta geométrica simplificada que aparece en el combate contra el jefe por su modelo articulado completo (armadura marfil, hombreras de latón, visor óptico y sus dos viales de fluido carmesí/plata visibles), animado al escalar y cortar con el arco de plasma.

---

## 4. Nuevo Bestiario para el Distrito Lunar

Para que cruzar el distrito no se sienta vacío ni repetitivo, hacen falta al menos **3 enemigos propios** (además de mantener al *Acólito Lunar* como enemigo base y retirar al escarabajo de cristal de las cuevas):

1. **Autómata Tejedor (Terrestre / Trepador de taller y calles)**
   * **Aspecto:** Araña mecánica pequeña de latón, cerámica marfil y un carrete giratorio en el lomo.
   * **Comportamiento:** Al verte, clava un extremo de hilo plateado en el suelo y retrocede tensando una cuerda brillante; tras un breve destello de aviso, la suelta generando un latigazo corto hacia delante o dejando una trampa que ralentiza medio segundo si la pisas.
   * **Lectura de combate:** Vulnerable justo después de recoger su hilo; perfecto para proteger la sala del taller y la calle baja del barrio.

2. **Polilla Diapasón (Volador — clave para *Escalera de Vigilia*)**
   * **Aspecto:** Insecto alado pálido con alas divididas en dos láminas metálicas vibrantes que dibujan estelas finas al volar.
   * **Comportamiento:** Mantiene distancia media sobre los huecos entre plataformas y, tras hacer sonar un zumbido agudo (con anillo visual de carga), dispara una onda corta o carga en diagonal.
   * **Sinergia ambiental:** Si haces sonar cualquiera de las **campanas** de *Escalera de Vigilia*, la vibración las desorienta y caen aturdidas a la plataforma inferior. También permiten encadenar *pogo* aéreo en el ascenso.

3. **Centinela Prismático (Defensivo — sustituye al escarabajo reciclado)**
   * **Aspecto:** Constructo escarabajo con una placa espejo cóncava frontal en forma de media luna.
   * **Comportamiento:** Su escudo frontal de vidrio lunar desvía cortes horizontales de frente con un chispazo metálico; telegrafía un breve barrido luminoso corto antes de avanzar.
   * **Cómo vencerlo:** Invita a usar mecánicas del jugador: saltar por encima para hacer *pogo* sobre su espalda, hacer *dash* a través para golpearlo por detrás o castigar la abertura tras su embestida.

---

## 5. Rework del Jefe: *El Coro de Plata*

El mayor acierto actual del jefe es su concepto: **el niño no es el enemigo; la nana y los cinco aros amplificados por el espejo lo son**, y el combate está sincronizado con los compases de `CHOIR_LULLABY`. El objetivo del rework es conservar intacta esa identidad musical y convertir la pelea en un duelo dinámico, expresivo y memorable.

### A. Presencia física, fases visuales y escenografía viva
* **Cinemática de entrada (3–4 segundos):** Al cruzar hacia la cuna, la música baja a un susurro; los cinco aros descienden desde la cúpula encendiéndose uno a uno al compás de la nana mientras el proyector proyecta el haz de plata y Melchor corre a apostarse junto al andamio.
* **Desgaste progresivo de la cuna:** Cada **25% de vida** del jefe, uno de los cables maestros que sujetan el proyector se rompe con chispas doradas, la cuna se inclina unos grados y la mezcla musical añade tensión (cuerdas más agudas o pulsos metálicos), dando sensación real de estar desmantelando el aparato.
* **Aros con rol propio (no todos idénticos en la misma elipse):**
  * **Aros de Plata (3):** Mantienen la órbita protectora, pero descienden en arco por momentos cerca del suelo o de las repisas laterales para ofrecer ventanas constantes de ataque sin obligar al jugador a campear en las dos mismas plataformas.
  * **Aros de Acorde (2):** Orbitan más abierto y cambian de altura según la estrofa (formación vertical a los lados, o línea baja sobre el centro que permite encadenar *pogo* aéreo de aro en aro).

### B. Nuevos ataques y mecánicas interactivas (qué añadir)
1. **Notas Doradas Deflectables (*Parry* / Contracanto):**
   * En ciertas estrofas, uno de los aros brilla en oro cálido y lanza una esfera armónica lenta hacia el jugador al ritmo del pulso.
   * Si haces *parry* o la golpeas en el tiempo correcto, rebota directa contra ese aro con un acorde resonante, inflige daño elevado y lo deja **aturdido/expuesto** durante medio compás. Esto integra el combate de precisión de *Kurokabu* y *Espíritu de la Pulga* adaptado a un jefe musical.
2. **Barrido de Pentagrama (Fase 2 — Coda):**
   * Cinco líneas paralelas de hilo plateado se proyectan brevemente de lado a lado de la arena (como un pentagrama iluminado con 2 huecos claros).
   * En el golpe fuerte del compás, las cuerdas vibran con daño activo durante un instante: obliga a posicionarse entre las líneas seguras o atravesarlas con *dash*, añadiendo variedad horizontal frente a los pilares verticales.
3. **Haz de Lente Móvil (Opcional en Fase 2):**
   * El proyector roto emite un cono estrecho de luz lunar fría que barre lentamente de un lado a otro del suelo, obligando a saltar sobre él o usar los andamios/repisas laterales (mucho más dinámico que un charco estático alternando izquierda y derecha).
4. **Melchor como aliado activo (y no un temporizador pasivo):**
   * En Fase 2, cuando Melchor sube al andamio para cortar un cable maestro, aparece un **anclaje de tensión iluminado** o un aro intenta interrumpirlo fijando un rayo sobre su andamio.
   * Si el jugador golpea el tensor del andamio o destruye/desvía la amenaza hacia Melchor, el corte se completa al instante y deja **todos los aros vulnerables y lentos**. El jugador participa activamente en la jugada de Melchor en lugar de solo esperar a que termine una cuenta atrás.
5. **Ruptura táctica de la *Berceuse*:**
   * En lugar de romper el arrullo dando 2 golpes genéricos al aire en cualquier dirección, dibujar un **hilo plateado tenso** desde uno de los aros hasta el jugador con un nudo brillante a mitad de camino; un tajo dirigido hacia ese hilo (o un *dash* atravesando el nudo) lo parte de golpe y rebota la tensión hacia el aro origen.
6. **Sinergia real con el *Diapasón de Plata*:**
   * Si el jugador exploró *Celda de los Oyentes* y lleva el diapasón, golpear en el pulso exacto de la nana activa un eco armónico pequeño (o un aura visual que marca el compás con total nitidez), premiando la exploración previa sin hacerlo obligatorio.

### C. Comunicación diegética (Adiós al muro de texto)
* **Eliminar casi todos los letreros flotantes encima de la cuna** (`"Golpea los aros..."`, `"Refúgiate en la luz ámbar"`, `"Corta el hilo"`, `"Cable cortado"`, etc.):
  * **Ritmo de golpeo:** Un aro que entra en su ventana óptima emite un **destello anular dorado** breve sincronizado con el bombo/pulso de la canción.
  * **Pilares y refugios:** La propia columna de luz ámbar en el suelo y el haz estrechándose desde arriba ya comunican dónde refugiarse si se añade un zumbido creciente de 1 segundo antes del impacto.
  * **Regla del niño:** Si golpeas al niño dormido, basta un escudo cristalino claro que devuelva el golpe con un sonido de cristal hueco (*clink*) y un único mensaje breve la primera vez; el resto se entiende solo por contraste entre el escudo frío del niño y los chispazos de daño en los aros.

### D. Secuencia de cierre
* Al romper el quinto aro, eliminar el HUD por 2–3 segundos: los cables del techo se sueltan y caen en cámara lenta como filamentos apagados, la cuna desciende suavemente hasta el suelo, el niño parpadea al despertar y **La Nota** queda flotando en el centro esperando a ser recogida con su propio acorde solitario.

---

## 6. Cohesión Narrativa, Compañero y Ecos

### A. Diálogos completos de *El Explorador*
Añadir líneas personalizadas del compañero para las **7 salas** del tramo (incluyendo variantes antes y después de romper el coro):
* *Común Lunar:* Comentando el choque entre los telescopios disidentes de Melchor y el miedo al cielo estrellado.
* *Barrio de las Cuerdas:* Reaccionando al zumbido continuo de los alambres sobre los tejados y al niño escuchando las cuerdas.
* *Taller de los Hilos:* Admirando los planos de bronce, los cinco aros en *la menor* y la obsesión de Melchor por no dejar que la canción termine.
* *Escalera de Vigilia:* Comentando el vértigo de los veintisiete peldaños y aconsejando usar las campanas contra las amenazas voladoras.
* *Celda de los Oyentes:* Bajando la voz por el silencio del cuenco de agua y reflexionando sobre por qué nadie quiere despertar al niño de golpe.
* *Ocular Mayor:*
  * **Antes de vencer:** Tensionado por el giro de los cinco aros y recordándote que el niño es inocente (*"Rompe el metal, hermano, no al pequeño"*).
  * **Después de vencer:** Aliviado por el silencio de la cúpula y señalando la nueva ruta hacia la costa de sal.
* *Embarcadero Hundido:* Comentando el olor a brea, el agua quieta del cenote oriental y la última barca esperando salida.

### B. Peso tangible de los 3 Ecos (*La Voz*, *El Paso*, *El Silencio*)
* Que reunir los 3 Ecos antes de enfrentar al jefe no sea solo un contador de acceso, sino que tenga **reflejo perceptible en el Ocular**:
  * Al empezar la pelea, cada Eco que ya hayas encontrado puede manifestarse brevemente (un destello carmesí, jade o plata) debilitando desde el segundo cero la armonía inicial de uno de los aros o desbloqueando un comentario único de Tlaloc y Olin cuando regreses a hablar con ellos.

---

## 7. Hoja de Ruta Recomendada (Por Prioridad)

### Fase P0 — Alto impacto y bajo coste (quita la sensación inmediata de "rushed")
1. Añadir todas las líneas de *El Explorador* en las 7 salas lunares.
2. Sustituir `silverledge` por un diseño de plataforma propio del Común Lunar (sin cadenas ni Semilla de la Vida de *La Atalaya*) y cambiar las `mesoStele` por atriles de cobre/pizarra.
3. Terminar la variante visual `moonCell` con techo, ventanas y volumen 2.5D, y pasar la iluminación de halos (`drawGlow`) a los props lunares.
4. Usar el modelo detallado completo de Melchor durante el combate del jefe.
5. Corregir el anclaje vertical del parallax de cables en *Barrio de las Cuerdas*.
6. Limpiar los letreros tutoriales redundantes del jefe sustituyéndolos por telegraphs visuales claros y añadir un atajo/elevador de regreso desde la *Escalera de Vigilia*.

### Fase P1 — Profundidad de diseño y combate (eleva la zona al nivel de *Bambú* / *Atalaya*)
1. Rediseñar *Escalera de Vigilia* con 3 tramos reales (*crumble*, pogo con aisladores/púas, contrapeso móvil) y añadir ruta alta/cables elásticos en *Barrio de las Cuerdas*.
2. Dar contenido jugable a *Taller de los Hilos* (puzzle de 3 carretes o emboscada de taller) y a *Celda de los Oyentes* (uso activo de cuencos y utilidad real para el *Diapasón de Plata*).
3. Implementar los **3 enemigos nuevos** (*Autómata Tejedor*, *Polilla Diapasón* y *Centinela Prismático*) y poblar con NPCs ambientales.

### Fase P2 — Pulido maestro del jefe *El Coro de Plata*
1. Añadir proyectiles deflectables con *parry* ("Contracanto") y el ataque de *Pentagrama* / *Haz móvil* en Fase 2.
2. Convertir la asistencia de Melchor en una interacción activa donde el jugador proteja o dispare el tensor de su andamio.
3. Añadir la cinemática breve de entrada, el deterioro visual progresivo de la cuna cada 25% de vida y la secuencia limpia de despertar al vencer.
