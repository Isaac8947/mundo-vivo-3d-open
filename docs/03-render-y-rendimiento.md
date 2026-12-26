# Render, ciudades y rendimiento

El lenguaje visual caricaturesco, el LOD adaptativo, la escala urbana y dónde se ajusta cada presupuesto.

> Índice general: [`../README-arquitectura.md`](../README-arquitectura.md) · Un juego de **IML GAMES**.

## Sistema visual: caricaturesco propio (diorama low-poly) con LOD adaptativo

Pedido del dueño (2026-12-20): aplicar a las casas por edades un
estilo caricaturesco tipo diorama low-poly —formas simples,
colores saturados y tejados marcados que se leen desde lejos—,
recreado como lenguaje visual propio, sin copiar el modelo de
referencia de Sketchfab (sin licencia CC visible, no descargable
y demasiado pesado para celular) ni ningún otro. Todo procedural,
determinista por semilla e instanciado (`THREE.InstancedMesh`: una
llamada de dibujo por tipo de pieza); el estilo no añade llamadas
de dibujo, solo reparte instancias (capacidades de `roofSlab`,
`roofPrism`, `windowGlow`, `balcony`, `column`, `chimney` y
`awning` ampliadas en mv-06).

### Fase 1 · Arquitectura procedural (`mv-07`, fachadas en `mv-06`)

- Plantillas base en `ARCH_TEMPLATES` por edad (bronce, medieval,
  industrial, moderno, digital, espacial, futurista) y zona
  (residencial/comercial/industrial/admin); Piedra vive en
  `emitCampLot` (tienda y choza de cono).
- **Estilo caricaturesco por edad** (`CARTOON_HOUSE`, mv-07): cada
  edad tiene paleta propia de paredes pastel saturadas, tejados de
  color marcado y remates —paja/terracota en Piedra, terracota y
  turquesa en Bronce, tejado empinado de cuento en Medieval,
  ladrillo y pizarra en Industrial, casitas de colores con tejado
  en Moderna, gorras/cúpulas cian-violeta-menta en Digital,
  Espacial y Futurista—. La casa baja es rechoncha (más ancha,
  planta más baja, huella máx. 62% de la manzana: caricaturesco
  sin apiñar) y el tejado manda: alero que sobresale con franja de
  remate, cumbrera marcada mirando la falda a la calle, buhardilla
  (detalle ≥3), chimenea rechoncha con sombrero, cúpula/aguja
  grandes y gorra gruesa con pretil en azoteas. De cerca: puerta
  grande con marco y tejadito, ventanas grandes con marco y
  jardinera de flores, seto y árbol de jardín de diorama. De lejos
  (detalle 1) quedan volumen pastel + tejado de color: la silueta
  se lee desde el cielo. La identidad de la ciudad matiza (desierto
  cálido, costa blanca, frío/montaña con tejado empinado de color).
- Cada edificio deriva sus parámetros por hash (semilla de ciudad +
  lote): pisos, ancho, techo (prisma/plano/terraza/cúpula/aguja/cono),
  material, balcón, terraza con pérgola, chimenea, anexo con su
  tejadito, toldo, vejez suave y daño (guerra, infelicidad, tierra
  quemada).
- Fachadas en canvas (`facadeTexture`, mv-06): madera, adobe,
  entramado, piedra, ladrillo, moderno, cristal, datos y futurista,
  colores planos saturados, puerta y ventanas grandes con marco
  grueso y muy poca vejez. El tinte por instancia pone el pastel de
  la edad sin apagar la textura. Su tamaño sigue al nivel gráfico
  (128 Ahorro/Baja · 256 Media · 512 Alta), con mipmaps y
  anisotropía 2/4/8/8; al cambiar se regeneran y la vieja se libera.
- Para añadir un estilo: una plantilla nueva en `ARCH_TEMPLATES` y,
  si hace falta, una fachada nueva en `facadeTexture` + su pieza en
  `cityParts` (mv-06).

### Fase 2 · Ciudades con lógica e identidad (`mv-07`)

- `cityIdentity(c)`: la geografía, el clima, los recursos y la cultura
  fijan identidad (costera, de montaña, desértica, fría, selvática,
  agrícola, minera, artesana), paleta, techos, trazado y densidad.
  Una costera se abre en abanico hacia el puerto; una de montaña sube
  en terrazas; una desértica se cierra en retícula de adobe.
- `urbanLots(...)`: manzanas estables en retícula local; la zona sale
  de `cityZoneAt(...)` (centro cívico, comercio junto a las avenidas,
  industria en un sector de las afueras, parques, vivienda). Al crecer
  la población se construye del centro hacia fuera.
- **Huella sin solapes** (`allocateAllFootprints`, mv-07): ninguna
  casa se monta sobre otra. Antes de dibujar, cada construcción
  reserva su caja real orientada —cuerpo, alero, anexo, toldo, seto,
  árbol de jardín y pieza CC0 (tope 1,32× en mv-20)—: primero los
  núcleos de todas las ciudades (hito, cúpula de capital, puerto),
  después cuartel/especialización/obras/aeropuerto/plataforma
  buscando hueco libre (sitio guardado en la ciudad) y por último
  los lotes del centro hacia fuera, encogiendo cada casa lo justo
  con una calleja de aire o dejando el lote como patio. Incluye
  campamentos nómadas, muralla/escudo que se abren ante una casa y
  torres fronterizas. La asignación no depende de la cámara ni del
  LOD: la misma ciudad reserva siempre las mismas huellas.
- **Territorio urbano expansible** (`mv-05` + `mv-07`): cada ciudad
  tiene `territoryRadius` propio, distinto del territorio nacional, y
  **se expande sobre el terreno** (pedido del dueño, 2026-12-20). Su
  objetivo sale de población, tecnología, comida, felicidad,
  infraestructura, prosperidad y política, con mínimo por encima del
  casco inicial para que hasta la recién fundada reclame suelo; el
  radio real avanza a ritmo visible por 6 niveles (casco inicial →
  región urbana), frenado por guerra, pandemia y clima extremo, y
  solo retrocede en crisis. Da capacidad de población, reclama suelo,
  guía los cultivos y también avanza en segundo plano
  (`materializeBackground`, mv-10). Se dibuja con
  `emitCityTerritory(...)`: mosaico instanciado `zonePatch` por
  colores de zona (violeta cívica, celeste comercio, amarillo
  vivienda, naranja industria, verde parques), recortado por costa y
  ciudad más cercana, borde `zoneBorder` del color nacional y franja
  exterior pálida/punteada mientras se expande. El radio construido
  (`cityRadius`) ocupa el 88 % del territorio (tope 0,104) y los lotes
  deseados crecen con el nivel y con el radio reclamado, así que cada
  anillo nuevo se llena de barrios y avenidas sobre el suelo ganado.
  Leyenda en Naciones, nivel/zona en el inspector, halo en el minimapa
  e interruptor en Mundo → Mapa político y zonas urbanas.
- **Índice costero** (`coastProfileAt`, mv-05): muestreo determinista
  en 32 rumbos × 6 anillos; `I = 0,40·aguaCerca + 0,26·aguaMedia +
  0,34·exp(-distOrilla/0,045)`, costera si `I≥0,34` y orilla a
  ≤0,085 rad. El vector ponderado hacia el agua da el rumbo de la
  costa y su concentración clasifica bahía / península / isla /
  costa abierta. El trazado se orienta al mar una sola vez
  (`ensureCityCoast`): la ciudad se estira a lo largo de la orilla
  (lotes ×1,42 en el eje costero, centro tierra adentro, manzanas
  más separadas, ningún lote en el agua ni comprimido al centro),
  con malecón que sigue la orilla real, paseo y comercio frente al
  mar, industria junto al puerto, primera línea baja con toldos y
  puerto en el rumbo del índice.
- **Mapa político y banderas** (mv-04/05/07): cada nación tiene color
  distintivo (el menos usado de 16) y bandera propia por semilla
  (patrón + 3 colores: `nationFlag`/`nationFlagSvg`), visible en
  Naciones, etiquetas de ciudad, banderas 3D en cada ciudad y
  torres fronterizas. El rótulo de ciudad (mv-07, 2026-12-20)
  lleva la bandera ondeando en su mástil encima del nombre,
  clara y visible, y debajo en letra sutil el nivel de
  civilización (edad, nivel n/8 con puntos) y la población;
  mv-08 lo mantiene legible de regional a continental y solo
  lo retira entre las calles. Todo el territorio se pinta del color del
  país en la textura (`computeCellColors`), dividido por el tono
  propio de cada ciudad (`cityShadeColor`, Voronoi por ciudad más
  cercana), con límite terrestre oscurecido, costa reforzada y
  líneas 3D también por la costa. Interruptor en Mundo → Mapa
  político y zonas urbanas (repinta la textura).
- **Ficha del territorio** (`territoryDossierHTML` mv-04 +
  `openTerritoryCard` mv-08): tocar un territorio o una ciudad (o
  «Ficha» en Naciones) abre toda su información: bandera, presidente
  o Rey eterno, ciudadanos, ciudades, nivel tecnológico, poderío
  militar, tesoro, prosperidad, estabilidad, cultura, territorio,
  relaciones, guerras, veneración y vida individual.
- **El Primero inmortal y venerado** (mv-02/05/10/14): no envejece
  más allá de su plenitud ni muere por hambre, guerra, desastre o
  segundo plano (`sustainFirst`); nadie lo ataca. La veneración de
  cada nación (`updateFirstVeneration`) levanta altares en sus
  ciudades y su pueblo lo corona **Rey eterno** (sin sucesión ni
  golpes); altares y veneración alimentan la fe (mv-01).
- `addCityStreets(...)`: avenidas según el trazado hasta la franja de
  expansión, anillos (incluido el exterior del territorio), calles
  secundarias entre manzanas y farolas. Carreteras de conexión entre
  ciudades con puentes (`addRouteRoad`).
- La cultura tiñe la ciudad: comerciantes = más comercio y toldos;
  cooperativos = más parques; sabios = cúpulas; agresivos = torres.

### Fase 4 · Zoom inteligente / LOD por sectores (`mv-07` + `mv-08`)

Detalle por **distancia real de la cámara a cada ciudad**, con
presupuesto de lotes según el nivel de calidad adaptativo (mv-01):

| Detalle | Cuándo | Qué se dibuja |
|---|---|---|
| -1 | Tras el planeta | Sector descargado: ni una instancia. |
| 0 | Espacio, hemisferio visible | Mancha urbana + silueta del skyline. |
| 1 | Continental | Edificios simplificados (volumen + techo), avenidas y anillo. |
| 2 | Regional | Fachadas con ventanas y techos, calles secundarias, sombras. |
| 3 | Local | Balcones, terrazas, toldos, letreros, farolas, daño visible. |
| 4 | Entre las calles | Geometría fina: más ventanas, plantas, farol de puerta, autos en su carril y seres 2D. |

- `planCityLOD()` reparte el presupuesto (`LOD_TIER_PARAMS`:
  Ahorro 650 / Baja 1300 / Media 2400 / Alta 3800 lotes) sirviendo
  primero a las ciudades cercanas; las lejanas bajan de nivel antes
  que trabar el planeta. El alcance de detalle también crece con la
  calidad (`reach`).
- `maybeRebuildSettlementsForLOD()` (llamado desde `updateLOD` en
  mv-08) recarga sectores al cambiar de banda de zoom o de zona del
  planeta, con freno de ~1,1 s para no reconstruir en cada fotograma.
- El gobernador de FPS (mv-01) actúa en dos tiempos: primero
  **resolución dinámica** (escala interna 72–100%, sin reconstruir
  nada) y solo si no basta cambia el nivel gráfico completo, que
  re-presupuesta ciudades, personajes, geometría, texturas y buffers.
  Objetivo: 60 FPS (30 en Ahorro). El pixel ratio siempre tiene techo
  por nivel (0,85 / 1,15 / 1,50 / 1,75), nunca el DPR completo.
- Las sombras en tiempo real solo se encienden de cerca
  (`updateLOD`, mv-08), solo en Media/Alta, con emisores selectivos
  y su cámara ceñida a la altitud.
- Reconstrucciones caras con cadencia: bosques y ciudades se
  reescriben cada 6–16 s / 4–12 s según distancia y calidad (antes
  3,4 s / 4 s siempre); un cambio real entra al momento.

### Escala urbana: autos en su carril y seres 2D pulguita (`mv-06` + `mv-08`)

Pedido del dueño (2026-12-20): *«los autos deben ser proporcionales a
las carreteras, y los seres hazlos en 2D y más pequeños, que sean
proporcional a la ciudad, no importa si se ven como pulguitas»*.
Hay **una sola escala** y todo deriva de ella (constantes en mv-06,
junto a `three`):

- **Vías** (`ROAD_W`, dibujadas por mv-07): avenida 0,0050, anillo
  0,0046, calle secundaria 0,0030, carretera entre ciudades 0,0048.
- **Autos**: ancho = 38% de la avenida (0,0019), largo = 2,45 anchos
  (0,0047); camión 43% y más largo; tanque y auto volador con las
  mismas medidas. El centro de cada carril está a `LANE_OFFSET`
  (un cuarto de la carretera) del eje, así dos autos se cruzan
  dentro de la calzada. El tráfico urbano circula sobre el anillo
  que dibuja mv-07 (radio 0,72·R ± carril), no fuera de él. Ruedas,
  faros, conos, distancia de seguridad y riesgo por cercanía cuelgan
  de `CAR_W`/`CAR_L`/`TRUCK_W`/`TRUCK_L`. Antes el auto medía
  0,0040 × 0,0090: casi toda la avenida y tan largo como una casa.
- **Seres 2D**: láminas planas instanciadas orientadas a la cámara
  (`beingTexture` en mv-06, `addBeing2D` en mv-08), ancladas al suelo
  con sombra de contacto. Un adulto mide `BEING_H` = 0,0021 (antes
  ~0,0075 en 3D): menos que un piso de edificio (0,0029) y menos de
  la mitad del largo de un auto. La cabeza va en su lámina con el
  tono de piel; el cuerpo lleva el color de tribu u oficio; alas,
  cresta, cola u orejas del diseño de especie cambian la silueta;
  El Primero lleva su aura y es apenas mayor. Animales igual:
  herbívoro/depredador/ave/pez en silueta 2D a la misma escala.
  Símbolos de estado, anillo de seguimiento e impostores lejanos se
  redujeron a esa escala; la barca de quien navega también.

LOD de seres por distancia real a la cámara y presupuesto según
calidad (`CHARACTER_LOD_PARAMS`); como cada ser cuesta una lámina
(antes ~15 piezas 3D), el presupuesto subió:

| LOD | Qué se dibuja | Animación |
|---|---|---|
| 0/1 cerca/media | Lámina completa con cabeza y sombra de contacto | Balanceo y rebote al caminar; fase cuantizada a media distancia |
| 2 lejos | Lámina sin sombra | Casi estática |
| 3 fuera | Sin lámina: impostor si está en el hemisferio visible | Simulación por eventos/Utility AI escalonada |

Presupuestos de seres visibles (cerca/media/lejos):
Ahorro 20/60/140 · Baja 36/100/220 · Media 64/160/340 ·
Alta 96/220/460. El Primero siempre tiene prioridad. No se usa un
`THREE.LOD` por individuo: `planCharacterLOD()` reparte por
distancia manteniendo una llamada de dibujo por silueta. La
simulación (mv-05/mv-14) es independiente del render: quien no
tiene lámina sigue trabajando, formando familia y envejeciendo.

### Instanciación, memoria y geometría (`mv-06`)

- Todo lo repetido es `THREE.InstancedMesh` agrupado por geometría y
  material: edificios, techos, balcones, ventanas, farolas, árboles,
  rocas, personajes lejanos, vehículos y efectos.
- **Subida parcial a GPU** (`finishPart`): solo se reenvían las
  instancias vivas (`updateRange`), no la capacidad completa.
- **Capacidades por nivel**: las declaradas son el techo de Alta;
  en niveles menores se reserva una fracción y al cambiar de nivel
  los buffers se recrean y los viejos se liberan con `dispose()`.
- **LOD de geometría** (`GEOMETRY_LOD`): terreno/océano/nubes bajan
  de segmentos en Ahorro/Baja y suben en Alta; la geometría vieja se
  libera. Densidad vegetal determinista por nivel (`treeDensity`).
- Contexto WebGL pensado para celular: sin MSAA en táctil/modestos,
  sin `preserveDrawingBuffer` (la foto se captura en el mismo gesto),
  sin stencil.

### Activos externos: presupuesto obligatorio si algún día entran

Hoy sí hay GLB: las piezas CC0 de Kenney por edad en
`assets/models/` (mv-20), con sus texturas colormap por kit. El
resto —planeta, ciudades procedurales, flota, estaciones— es
procedural. Si se incorporan modelos nuevos en el futuro, entran
solo con este presupuesto:
GLB con 3 LOD por personaje/edificio importante, geometría
Draco o Meshopt, texturas KTX2/Basis (personaje cercano ≤1024,
lejano ≤256, edificio importante ≤1024, común ≤512, detalle
128–256), rig y animaciones compartidas, e instanciación para lo
repetido. Nada de PNG enormes ni modelos sin LOD.

### Benchmark (`mv-15`)

En Opciones → Gráficos: **Medir 10 s** cierra el panel y mide la
partida real mientras te mueves (FPS medio/p95/1% bajo, draw calls,
triángulos, instancias vivas/capacidad, personajes por LOD,
sectores, memoria GPU y JS si el navegador la expone), con informe
copiable. Objetivos de desarrollo: 30 FPS estables en celulares
modestos y 60 en potentes; el benchmark dice si se cumplen en el
dispositivo concreto, no en teoría.

### Dónde ajustar el rendimiento visual

- Presupuesto/alcance LOD urbano: `LOD_TIER_PARAMS` en mv-07.
- Umbrales de distancia por detalle: `planCityLOD()` en mv-07.
- Presupuesto/alcance LOD de seres 2D: `CHARACTER_LOD_PARAMS` en mv-08.
- Escala de vías/autos/seres: `ROAD_W`, `CAR_*`, `TRUCK_*`, `BEING_*` en mv-06 (mv-07 y mv-08 derivan de ahí; no reintroducir medidas sueltas).
- Perfiles gráficos completos: `TIER_PARAMS` en mv-01 (DPR, texturas,
  fachadas, anisotropía, sombras, densidad vegetal).
- Capacidades de instancias: `cityParts`/`treeParts`/`creatureParts`
  en mv-06 (son el techo de Alta; si una pieza se queda corta,
  `addPart` la descarta en silencio: subir su capacidad base).
- Geometría del planeta por nivel: `GEOMETRY_LOD` en mv-06.

## Estaciones y naves mineras: diseños aprobados (mv-16)

Modelos procedurales estilizados semirrealistas según las hojas
aprobadas por el dueño, sin imágenes pegadas y sin GLB en esta
flota (los GLB CC0 del juego son los edificios por edad, mv-20).
Paleta: casco blanco/gris, estructura oscura, naranja de
seguridad, amarillo industrial, teal, paneles solares azul
marino con rejilla, jardines verdes; el color de cada especie
tiñe franjas y luces.

- **Estaciones por nivel**: T1 Anillo Inicial (obra larga con
  tecnología 93, 6 satélites, 3 ciudades y 18.000 habitantes en tu
  mundo), T2 Astillero Industrial (ampliación con tecnología 95,
  bahía abierta con grúas y nave en construcción), T3 Capital
  Tipo III (megaobra con tecnología 97, doble anillo ciudad con
  jardines y 4 alas solares). La estación conjunta aliada es T2,
  o T3 si ya hay puerto galáctico construido. Ningún nivel aparece
  solo por cruzar la tecnología: mv-21 exige terminar la obra.
- **Flota minera por diseño**: tu flota crece 1-2 Minera Ligera,
  3-4 Carguero Industrial, 5 Nodriza (refinería + drones); las
  sondas son Ligeras sin tripulación. Rendimiento por viaje
  ×1 / ×1,85 / ×3,2 y viaje más largo en los cascos grandes.
  Las especies con naves interplanetarias minan el cinturón con
  el diseño de su tecnología.
- **Vista del planeta**: estación y flota orbitan tu mundo con
  etiqueta (nombre + compañía) al alejar el zoom; se retiran de
  cerca de la superficie salvo la seleccionada. Tocar una con
  Explorar la selecciona (anillo dorado), acerca la cámara y la
  sigue; arrastrar orbita a su alrededor, rueda/pellizco acerca
  y alejar del todo vuelve al planeta. La ficha (misma tarjeta
  que el territorio) muestra compañía, nacionalidad con bandera,
  capital sede, diseño, estado en vivo, tripulación y capacidad.
  La propiedad se reparte entre tus naciones con ciudades: la
  estación es del consorcio de la nación líder y cada minera de
  la compañía de una nación, en rotación.
- **Vista del sistema**: estaciones orbitando cada especie
  avanzada y mineras en ruta planeta↔cinturón, con presupuestos
  visibles por calidad (estaciones 4/7, mineras 5/9 en
  Ahorro-Baja/Media-Alta) y prioridad para tu flota.
- **LOD**: detalle de construcción por calidad (Ahorro silueta,
  Baja/Media intermedio, Alta completo: drones, greebles,
  ventanas) y grupo de detalle fino que se apaga de lejos según
  la distancia de cámara en ambas vistas. Animación: anillos,
  grúas, brazos con garra, taladro láser, drones y refinerías;
  respeta «reducir movimiento».
