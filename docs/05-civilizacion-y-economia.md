# Civilización, fe y economía

Inteligencia y Sabiduría, edades, Senda de la Vida, oraciones, fe con esfuerzo, megaproyectos y la economía/tienda.

> Índice general: [`../README-arquitectura.md`](../README-arquitectura.md) · Un juego de **IML GAMES**.

## Inteligencia y Sabiduría, dificultad y reconocimiento (mv-17, 2026-12-20)

Pedido del dueño: niveles tecnológicos que no se aprenden fácil, una rama
de inteligencia y sabiduría según el dinero que produzcan las naciones,
dificultad fácil al principio y creciente después sin aburrir, nadie al
espacio sin desbloquear la habilidad, ciudades sin apiñar y El Primero
con hambre/sed que se suple si no lo identifican.

- **23 habilidades** (`WISDOM_ABILITIES`): fuego 6, herramientas 12,
  agricultura 18, agua 24, rueda 30, escritura 36, vela 42, metalurgia 48,
  medicina 54, imprenta 60, vapor 66, electricidad 72, automóvil 76,
  aviación 82, redes 85, cohetería 88, satélites 91, estaciones/minería
  espacial 93, ingeniería interplanetaria 94, levitación/autos
  voladores 95, armas orbitales pesadas 96, fusión 97, interestelar 99.
  `INVENTIONS` (mv-05) lleva los mismos nombres/umbrales.
- **Puerta por nación**: población, ciudades, obra (`structureAny`),
  sabiduría cultural y `t.incomeTotal` (dinero total producido, acumulado
  en `nationTick`). `wisdomGateCity` corre cada tick: si la puerta está
  cerrada la tecnología se frena en umbral−0,05 (ningún atajo salta:
  Inspiración +1,2, edad dorada +1, avance científico +2,5, copiar
  tecnología también se frena) y `c.wisdomBlocked.missing` dice qué falta
  en árbol (mv-04), ficha del territorio, Naciones y informe de Nara.
- **Curva**: `wisdomRateMult` 1,18 → 0,11 por era, × dinero (tesoro en
  rojo 0,42; producido hasta 1,28). Historia reto, Solitario ×1,45 y
  puertas al 62 %, Creativo ∞ sin puertas.
- **Todo tras su habilidad**: autos 76, aviones/aeropuerto 82, cohete 88,
  satélites/sondas 88–91, plataformas 91, naves mineras/estaciones 93,
  naves interplanetarias 94, autos voladores 95 (`hover` en mv-08),
  armas orbitales pesadas 96, escudo 72, laboratorios 36,
  materiales de tierra tras metalurgia 48 (mv-10). Especies ajenas usan
  la misma escalera /10 en `SPACE_STAGES` y mv-16. Megaproyectos Tipo
  I/II/III en 85/95/99.
- **Ciudades sin apiñar** (mv-07): manzana 0,0152–0,0164, huella ≤60 %
  del lote, anexo dentro del lote, 10–24 % de lotes vacíos, más parques,
  plaza mayor, menos lotes (máx. 148) y crecimiento hacia fuera por
  territorio. Aspecto por tecnología real (`archStylesForStage` con
  `tech`): cristal tras 72, futurismo tras 93, paneles 72, antena de red
  85, plataforma de levitación 95.
- **El Primero**: hambre/sed reales (tope 96, energía mínima 30, velocidad
  ×0,80 si >80; inmortal siempre). Solo en el mundo estéril el ancla lo
  sostiene. `recognitionLevel` por veneración/altar/corona;
  `nearestRecognizingCity` (≤0,55 rad): con reconocimiento, ofrendas
  (`eatCity`/`drink` en esa ciudad); sin él, recolecta/come/busca agua
  él mismo. Guía muestra barras, quién lo reconoce y acciones manuales
  (`firstSupplyAction`). Fuera la ofrenda automática invisible de mv-02.

## Senda de la Vida (mv-19, 2026-12-20)

El dueño pidió usar la creación de civilización y evolución de los
simuladores de dios (referencia: The Universim) como ejemplo, sin copiar,
para crear el sistema de evolución a nuestro modo. La **Senda de la Vida**
vive arriba de la pestaña Evolución (`#sendaVida`) y ordena lo que ya
existía (adaptaciones por presión en mv-05, eras en mv-04, sabiduría en
mv-17) en un bucle propio:

- **Equilibrio del ecosistema** (0-100): verde, océano vivo, diversidad,
  cadena alimentaria y clima. Multiplica la evolución ×0,85-×1,25
  envolviendo `evoBlessingMult`, con consejo concreto de qué falta.
- **Memoria genética**: se gana con adaptaciones, eras y saltos de
  civilización (calculada desde contadores existentes, sin estado nuevo
  que pueda desincronizarse) y se gasta en tres ramas de tres niveles
  (Cuerpo, Mente, Comunidad) con efectos reales sobre comida, evolución,
  investigación, fe, fondos y defensa.
- **Doctrina de civilización**: con la primera ciudad eliges el rumbo
  que inspiras (Guardianes, Sabios, Mercaderes, Defensores, Sembradores
  de Estrellas con tecnología 55); cambiarla cuesta 40 de fe.
- **Etapas y siguiente salto**: de planeta desnudo a era espacial, con la
  próxima puerta de sabiduría y sus requisitos visibles.

Estado en `guideState.senda` (cada modo, su Senda; viaja en el guardado).
En planetas ajenos la Senda no interfiere: solo observas. Sus
multiplicadores se suman a los de la tienda (mv-18) envolviendo las
mismas funciones sin pisarlos.

## Edades de la civilización y modelos CC0 (mv-20, 2026-12-20)

Regla central del dueño: **cada civilización debe construir físicamente el
mundo que su conocimiento, su inteligencia, su sabiduría y su
infraestructura le permiten construir.** Ocho edades con requisitos reales,
conectadas con mv-17 (habilidades puerta) y mv-10 (alienígenas previas):

| Edad | Tec. | Construye | Alcance |
|---|---|---|---|
| Piedra | 0 | Tiendas, chozas, fogatas, dólmenes | Sin comunicación exterior |
| Bronce y agricultura | 12 | Casas, graneros, mercados, molinos de agua, obeliscos | Comercio local |
| Medieval | 36 | Torres, murallas, templos, molinos de viento | Gobiernos y ejércitos; sin espacio |
| Industrial | 66 | Fábricas de ladrillo, chimeneas, depósitos, locomotoras, vías | Producción masiva |
| Moderna | 76 | Bloques, oficinas, aeropuertos, tráfico | Primer contacto posible |
| Digital | 85 | Torres de cristal, centros de datos, antenas | Diplomacia entre mundos |
| Espacial | 93 | Hangares, hábitats, estaciones, flotas mineras | Colonización |
| Futurista Tipo III–IV | 97 | Megatorres, anillos de levitación, autos voladores | Colonias galácticas |

- **Inteligencia** (comprender/inventar) y **Sabiduría** (organizar y
  sostener instituciones) se calculan por nación y por planeta ajeno; la
  puerta de edad pide población, ciudades, dinero producido, sabiduría
  cultural, obras, infraestructura y estabilidad (escala por modo).
- **Nadie se salta una edad**: `ageGateCity` envuelve `wisdomGateCity` y
  frena la tecnología en el umbral si falta lo construido, aunque copie
  tecnología o la tienda acelere. **Retrocesos**: guerra + ánimo roto +
  infraestructura caída (o colapso institucional) erosionan la tecnología
  práctica y la arquitectura vuelve a la edad anterior, con aviso.
- **Alienígenas**: nacen en edades distintas según el modo y su puerta de
  edad corre en segundo plano (`tickSystemAges` envuelve
  `tickSystemBackground`); el shock de guerra/catástrofe puede hacerlas
  retroceder. Su ficha muestra edad, inteligencia, sabiduría y alcance.
- **Nivel máximo de evolución** (pedido del dueño, 2026-12-20): la última
  edad (Futurista Tipo III–IV, nivel 8/8, `isMaxEvolution` en mv-20) se
  anuncia al llegar con toast «★ {ciudad} está al nivel máximo de
  evolución», entrada en la Crónica y destello dorado —también en
  Creativo, donde no hay puertas pero sí anuncio—; el rótulo sobre la
  ciudad, su ficha, la lista de ciudades de la nación, el panel de
  edades y la ficha alienígena lo dicen de forma permanente mientras se
  mantenga. Si colapsa y retrocede, el aviso desaparece con la edad.
- **Expansión en el terreno**: ver «Territorio urbano expansible» en
  `03-render-y-rendimiento.md` (mv-05 objetivo/radio, mv-07 barrios).
- **Arquitectura por edad** (mv-07): plantillas `piedra/bronce/medieval/
  industrial/moderno/digital/espacial/futurista`, fachadas nuevas de
  ladrillo y cristal de datos (mv-06), casco viejo de la edad anterior en
  las afueras, vías de tren industriales, muralla solo hasta la Moderna y
  anillo de escudo espacial/futurista.
- **Modelos open source CC0**: piezas seleccionadas de Kenney en
  `assets/models/` (créditos y licencia en `README-modelos-cc0.md`),
  textura compartida por kit, geometría normalizada e `InstancedMesh`
  por pieza; de lejos manda el LOD procedural y si un modelo no carga el
  edificio procedural ocupa su sitio. Cargador GLTF r128 por CDN en
  `index.html`.

## Megaproyectos orbitales y ciudades armadas (mv-21, 2026-12-20)

Pedido del dueño: las estaciones y naves se construían demasiado fácil;
debe ser difícil. Además, las ciudades deben armarse según su
tecnología porque nadie sabe cuándo puede haber una invasión.

- **Conocer ≠ tener construido.** `SPACE_STAGES` (mv-10) solo marca el
  conocimiento. `spaceProgram(p)` lee activos terminados: en especies
  ajenas, `p.spaceBuild.built`; en tu mundo, la estación terminada y los
  contadores que solo suben al completar una obra. Ninguna fórmula crea
  estaciones o flotas al cruzar 9,3/9,4/9,5.
- **Alienígenas**: una obra orbital principal a la vez (satélites por
  lotes, estación, naves, fragatas, escudo, armas pesadas, naves
  galácticas), con fases de diseño/cadena de suministro, fabricación,
  lanzamiento por piezas, ensamblaje y pruebas. La capacidad sale de
  población, ciudades, industria, felicidad, rasgos y recursos; sin
  recursos la obra se frena y la ficha muestra el cuello de botella.
  Sin estación terminada no hay naves interplanetarias; comercio,
  enclaves, colonización, bloqueo e invasión exigen cascos construidos.
  Las civilizaciones previas pueden sembrar parte de su infraestructura
  por su historia anterior, nunca la antigua flota instantánea.
- **Tu programa**: máximo 3 obras encargadas en total (1 en marcha + 2 esperando) para
  estación/ampliaciones, sonda minera, nave minera, escudo planetario y
  plataforma. Se paga al ordenar y el activo existe solo al terminar.
  La velocidad depende de expertos, laboratorios, infraestructura,
  estación previa, fondos, fe y Forja Orbital (×1,35); la tienda no
  regala escudos ni plataformas terminados. Estado guardable en
  `prog.construction` (`stationTierBuilt`, `current`, `queue`,
  `completed`).
- **Ciudades armadas**: cada ciudad guarda `c.defense`
  (`built`, `readiness`, `stockpile`, `damage`). El objetivo crece por
  era —vigilancia/milicia, empalizada, murallas/cuarteles, fortificación
  industrial, refugios/defensa aérea, red conectada, escudo urbano,
  escudo de fusión— y lo construido avanza poco a poco según población,
  infraestructura, prosperidad, política, tesoro, comida y amenaza.
  Las ciudades priorizan obras defensivas en paz si van atrasadas
  (`muralla`, `cuartel`, `zonaMilitar`, `redDefensa`, `escudoCiudad`);
  al restaurar un guardado, el proyecto se repara por ID porque las
  funciones no viajan en JSON. Murallas y anillo de escudo visuales
  (mv-07) dependen de lo construido, no solo de la tecnología.
- **Bases militares y arsenal (mv-34, 2026-12-20)**: pedido del
  dueño («las ciudades deben de tener bases militares junto a
  aviones de guerra, lanza misil, incluso poderío nuclear para
  poder darle algo de batalla»). Cada ciudad construye sola, por
  era y sin saltarse la escalera de sabiduría: `baseMilitar`
  (tecnología 66, pista/hangares/torre junto a la ciudad, mv-07),
  aviones de guerra con aviación (82), `bateriaMisiles`
  lanzamisiles antiaéreos con radar (85) y `siloNuclear` con
  cohetería (88). El arsenal vive en `c.defense.arsenal`
  (cazas, lanzadores, misiles en almacén, ojivas y progreso de
  fabricación; viaja en el guardado), se fabrica según industria,
  población, tesoro, política y amenaza, paga mantenimiento en
  `nationTick` y suma a `defensePower()` y al poderío militar de
  la nación («potencia nuclear» si hay ojivas). Detalle por ciudad
  en su ficha (mv-04), resumen en la tarjeta de defensa (mv-21) y
  panel completo con doctrina nuclear en Evolución → Invasiones.
- **Rótulos de ciudad (mv-07/mv-08, 2026-12-20)**: encima del
  nombre, clara y visible, la bandera de su nación ondeando en su
  mástil (patrón y colores de `nationFlag`); debajo, sutil, el
  nivel de civilización (edad, nivel n/8 y puntos de nivel) y la
  población. Visibles de regional a continental, crecen un poco
  con la distancia y solo se retiran entre las calles.
- **Invasión incierta**: la amenaza sale de fragatas/armas/naves
  construidas e intención, no del conocimiento. El aviso real depende
  de satélites, telescopio, plataformas, estación, sensores urbanos,
  sigilo/tecnología atacante, distancia y azar; la interfaz muestra un
  margen («entre X y Y s» o «contacto inminente»), nunca la cuenta
  exacta. El daño se reparte por población y vulnerabilidad: las
  ciudades con defensa, preparación y reservas resisten mejor y el
  atacante puede perder cascos construidos.

## Oraciones de tus ciudadanos (mv-24, 2026-12-20)

Pedido del dueño: «cuando hagan oraciones, que no será tan seguido,
nos dirán que necesitan exactamente y nosotros decidimos si
ayudamos, ya sea escasez, riqueza, curar, traer comida, animales,
lluvias, cualquier cosa aleatoria que nos pidan».

- **No reza cualquiera ni a cada rato**: solo ciudadanos buenos
  (generosidad, paciencia, poca agresividad y reputación; nunca
  ladrones ni El Primero), una sola oración en pantalla, la
  siguiente a los ~2-3 minutos reales y el mismo ciudadano no
  repite en 15 minutos. Con panel, diálogo, dilema, selector de
  especies, cinemática o vista del sistema abiertos, la oración
  espera (un solo carril de mensajes); en planetas ajenos no hay
  oraciones: su fe no es tuya.
- **Piden algo exacto y verdadero**: la necesidad sale de su
  estado real —hambre y granero vacío, salud, sed, sequía,
  cosecha, pobreza, un ladrón rondando, depredadores junto al
  corral, guerra, desempleo, techo, educación, compañía, un hijo,
  frío/calor, incendio— y a veces es un antojo aleatorio
  (riqueza, animales para el corral con especie y número exactos
  según el bioma, fiesta, herramientas, un manantial donde no hay
  agua dulce). La tarjeta (`#prayerCard`) cita sus palabras, dice
  «Si ayudas: …» con números y el coste en fe; botones Ayudar,
  Ver (vuela hasta quien reza, señalado con pin dorado) y Ahora
  no, con apartar a píldora y 4 minutos para decidir sin prisa.
- **Ayudar cumple lo prometido** en la simulación: reservas y
  comida de ciudad, curación de la familia, frente de lluvia real
  (`spawnWeatherSystem`), animales domesticados junto a su casa
  (`ownerTribe`/`followId`), monedas, policía que atrapa al
  ladrón con multa, paz con `makePeace`, empleo, infraestructura,
  educación, pareja afín, lago permanente con `paintManualWater`.
  Ayudar cuesta lo que cuesta (los precios no se tocan) y su gratitud devuelve el 45 % de la fe, sube la veneración y queda
  en su memoria (`lifeRemember`), la Crónica y el historial de
  Reportes → Oraciones de tu pueblo. Negarte o dejarla pasar
  enfría un poco su fe, sin castigo duro.
- Estado en `guideState.prayers` (viaja en el guardado, un
  historial por modo); se engancha envolviendo `tickGuide`
  (mv-02) y `updateFirstMarker` (mv-08, pin de quien reza).

## La fe se gana jugando, de forma justa (mv-25, 2026-12-20)

Pedido del dueño, corregido por él mismo el mismo día: «se supone
que hay que jugar un poco para que se sienta atraído a comprar y
así poder monetizar, pero tampoco siendo injusto con el jugador,
no en los precios sino en la forma en que se ganen la fe». Es
decir: primero se juega, se progresa y se siente el poder;
comprar es el acelerador tentador para crear a lo grande ya,
nunca el rescate de un muro injusto. **Los precios no se tocan**;
se corrige cómo se gana la fe. (La primera versión —ingreso a un
tercio, ancla lenta hasta 60, balanza que se enfriaba en minutos—
quedó derogada por injusta.)

- **Jugar rinde siempre**: `faithIncomePerSecond` (mv-01, ya
  envuelto por tienda mv-18 y Senda mv-19) se multiplica por
  `moralFaithMult()` = 0,75 × (1 + 0,60·|balanza|/100). En
  equilibrio rinde ×0,75 del ingreso antiguo; totalmente
  comprometido con el bien o con el miedo, ×1,20. Como las
  herramientas cuestan ~50-60 % más que el diseño original, la fe
  sigue siendo valiosa y los paquetes siguen tentando, pero con
  pueblo cada minuto de juego se nota. Suelo justo con pueblo
  (mv-01): si la reserva está baja (<20), el ingreso no baja de
  0,16/s antes de multiplicadores, y la chispa inicial sin
  ciudades parte de 0,34/s y decae al crecer el pueblo.
- **Precios intactos** (mv-06): Elevar/Sembrar 8 fe/s, animales
  22, tribu 55, ciudad 75, bendición 25 fe/s, meteorito 88, era
  de hielo 135…; inversiones (impulso 65, ciencia 80, santuario
  130), megaproyectos (1.300/4.800/18.000), doctrina 40, sectores,
  oraciones, programa espacial y escudos de fe, todo igual.
- **Sin pueblo no hay fe pasiva, pero el ancla rinde**: sin
  población ni ciudades solo queda la resonancia del ancla de El
  Primero, ahora justa (+0,45/s bajo 30, +0,32/s hasta 60,
  +0,22/s hasta el tope de 90; `anchorResonanceRate()` en mv-01,
  aplicada como última palabra en mv-25 y con tope también en el
  avance en segundo plano de mv-10). De 0 a la primera tribu (55)
  son unos dos minutos y medio moldeando tu hogar, no diez
  mirando; el tope 90 cubre tribu + animales. Por encima de 90,
  sin creyentes la fe no sube sola: toca crear tu pueblo.
- **Balanza moral** −100…+100 (`guideState.moral`, viaja en el
  guardado, una por modo): los poderes buenos (sembrar, bosque,
  pradera, río, lago, lluvia, bendición, animales, tribu, ciudad,
  inspiración, paz, prosperidad) y ayudar en una oración (+12)
  inclinan al bien; los de miedo (plaga, meteorito, volcán,
  terremoto, tsunami, incendio, guerra, sequía, congelar, era de
  hielo, huracán, tormenta, eclipse, lluvia de meteoros, desierto,
  secar cauce) y negarte a una oración (−5) inclinan al miedo.
  Esculpir terreno es neutro. Los actos instantáneos mueven
  `coste/5` (4–22 puntos, solo si no hubo reembolso); pintar
  continuo mueve ±1,6/s, simétrico. La balanza se enfría despacio
  (0,06 puntos/s, ~28 min de memoria): tu estilo se recuerda sin
  obligarte a repetir actos caros. Negarte a una oración solo
  enfría −3: decir «ahora no» no es un castigo.
- **Actuar se recompensa al momento**: si hay pueblo, un acto
  grande devuelve fe —gratitud 22 % del coste si es bueno, tributo
  26 % si es de miedo, escalado por población (suelo 0,55)— y
  pintar poderes continuos devuelve el 15 % de su coste mientras
  pintas. Ayudar en una oración devuelve el 45 % (mv-24). El miedo
  paga un poco más hoy pero entristece a la ciudad cercana
  (−felicidad, +obediencia) y a la larga su culto rinde menos; la
  bondad alegra y construye un pueblo feliz que reza más. Sin
  pueblo no hay quien rece ni tema.
- **A la vista**: panel «Tu balanza: la fe se gana jugando» en
  Evolución (`#moralPanel`) con etiqueta (Dios bondadoso…Tirano
  temido), marcador, **tu ritmo real en fe por minuto** y conteo
  de actos/gratitud/tributo. En Creativo ∞ la fe sigue infinita;
  en planetas ajenos la balanza no se mueve.

## UX calma, economía y monetización (mv-18 + game-ux.css, 2026-12-20)

El dueño cedió el control de la experiencia: UX/UI móvil nueva, paleta suave
que inspire calma, pantalla despejada y sistema de monetización/economía.
Decisiones tomadas como líder de diseño:

- **Paleta «aurora calma»**: noche de mar profundo, menta (acción y
  selección), arena (fe y objetivo), cielo (información) y lavanda
  (Esencia). Sin neón: el planeta es el color. Temas cosméticos
  Océano hondo y Amanecer vía `html[data-mv-theme]`.
- **Vertical real**: se retira el giro forzado a horizontal
  (`forcedLandscapeQuery` neutralizado en mv-18; la carcasa ya no rota
  en game-ux.css). En vertical: una fila arriba (marca · fe · esencia ·
  sistema · opciones · nuevo), planeta en el centro, dock del pulgar
  (descripción + velocidad + pincel, poderes en rejilla 5×2, categorías
  como barra inferior). Guía/Reportes viven en el panel; Nara avisa con
  un punto en el botón del panel. Pantalla completa ya no bloquea la
  rotación. En horizontal se conserva el riel de categorías.
- **Economía de cuatro monedas**: Fe (blanda divina), Fondos (moneda de
  la civilización), Materiales (minería) y **Esencia ◆** (premium).
  Cada una con su fuente y su gasto; ninguna sustituye a otra.
- **Monetización de fe justa** (pedido del dueño, 2026-12-20,
  corregido por él el mismo día): se juega un rato, se progresa y
  nace la tentación de comprar para ir más rápido; ganar fe no es
  injusto y los precios no se tocaron. **Paquetes de fe** al abrir
  la Tienda como acelerador —
  Ofrenda menor +120 fe (35 ◆ · diseño $4.900 COP), Ofrenda mayor
  +350 (90 ◆ · $11.900), Cofre de fe +900 (210 ◆ · $24.900) y
  Tesoro del Umbral +2.400 (480 ◆ · $49.900)—, pagados aquí con
  Esencia ganada jugando y, al publicar, con dinero real. La fe que
  no cabe en la reserva queda como **fe guardada** (`faithBank` en
  `guideState.uxEconomy`, se fusiona sin retroceder) y rellena la
  reserva sola al gastar (`fillFaithBank` en el tick de tienda):
  nunca se paga por fe evaporada. La cabecera de la sección dice
  tu ritmo actual (+N fe/min jugando) y cada paquete su
  equivalencia en minutos de ese ritmo (`faithPacePerMinute`):
  transparencia para comparar comprar con jugar, sin presión.
  **Impulso sereno** ×1,5/15 min (25 ◆) y Triple Aurora ×3/20 min
  completan la vía. En Creativo ∞ no se vende fe y en planetas
  ajenos tampoco: acelerador tentador, nunca obligatorio —
  pueblo, balanza, oraciones, capítulos y encargos dan la fe
  jugando de forma justa.
- **Monetización con ventajas reales** (pedido del dueño, 2026-12-20):
  sin anuncios forzados ni cajas sorpresa, pero la Esencia compra cosas
  que se notan: **reliquias permanentes por niveles** (fe, coste de
  poderes vía `powerFaithCost` en mv-06/mv-09, investigación, evolución,
  fondos, comida, defensa, Corona del Rey Eterno), **skins únicas de
  especie** con bonificación propia (se visten sobre `guideState.custom`
  y se pueden quitar recuperando tu diseño), **poderes instantáneos**,
  **artefactos únicos**, **cofres** con descuento, auras y temas.
  Las puertas de sabiduría siguen mandando: la tienda ayuda a cumplirlas,
  no compra el espacio de golpe. **Pase del Umbral**: 8 hitos, vía gratis
  generosa y premium con skins y reliquias (290 ◆). **Encargos** y
  capítulos pagan Esencia: todo se consigue jugando. Bono único de tienda
  renovada (+60 ◆). Paquetes con precio en COP como diseño de lanzamiento;
  en esta versión estática no hay pagos reales y el botón lo dice.
- Estado en `guideState.uxEconomy` (viaja en el guardado descargable);
  al cambiar de modo o importar se fusiona sin retroceder. Enganches:
  `maxFaith`/`faithIncomePerSecond` envueltos, aura en
  `guideState.firstDesign.aura`, saldos de fondos/materiales desde
  `ensureProgram()`. Tecla T abre la tienda.
