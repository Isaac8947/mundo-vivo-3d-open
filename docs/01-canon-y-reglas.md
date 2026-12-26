# Canon y reglas únicas

La historia y las reglas que ningún sistema puede contradecir. Si un cambio choca con esto, manda esto y se corrige el cambio.

> Índice general: [`../README-arquitectura.md`](../README-arquitectura.md) · Un juego de **IML GAMES**.

## Reglas únicas (canon vigente, pasada de consistencia 2026-12-20)

- **Destructor**: una sola regla. Con ciudades, batalla real de
  5 minutos; si la nodriza sobrevive, rayo principal, civilización
  destruida, fe en 0, portal y se va (queda El Primero). Sin
  ciudades, coloniza —también al azar en Historia/Solitario con el
  3 % por ventana— y después tributo, paz o guerra en espera por
  encuentro. No hay esclavitud ni rebelión; un guardado antiguo con
  `invasions.enslaved` se migra a colonia-ocupación (mv-26/mv-30).
- **Paz con los aliens**: hechas las paces con la colonia, las
  naves que quedan patrullan y escanean **todo el planeta** de
  forma autónoma (mv-33), sin órdenes del jugador: detectan
  quién es hostil y cada ciudad decide sola si se les une al
  pacto o queda independiente. Unirse es político, no un cambio
  de fe: la fe de tus ciudades sigue siendo tuya.
- **Semilla**: fija dentro de cada universo. En Historia no se elige
  ni se busca; abandonar el exilio solo da una nueva caída al azar.
  En Solitario/Creativo, cambiarla cierra el universo actual y crea
  otro, nunca muta el actual.
- **El Primero**: viva imagen y ancla, inmortal; nunca una
  reencarnación. Venerado y coronado Rey eterno por su pueblo.
- **Fe sin pueblo**: sin población ni ciudades no hay fe pasiva de
  creyentes; solo resonancia del ancla, que rinde mientras moldeas
  tu hogar (+0,45/s bajo 30, +0,32/s hasta 60, +0,22/s hasta 90).
- **Monetización de fe justa** (corrección del dueño, 2026-12-20):
  primero se juega un rato, se progresa y nace la tentación de
  comprar para ir más rápido; ganar fe nunca es injusto y **los
  precios no se tocan** (herramientas ~50-60 % más caras que el
  diseño original). Ingreso base ×0,75 y hasta ×1,20 con
  compromiso bueno o malo; los actos devuelven 22-26 %, pintar
  15 % y las oraciones 45 %. La Tienda vende paquetes de fe como
  acelerador —con su equivalencia en minutos de tu ritmo actual—
  y **fe guardada** que rellena la reserva al gastar (en
  Creativo ∞ no se vende). Comprar nunca es obligatorio.
- **Cola orbital**: máximo 3 obras encargadas en total
  (1 en marcha + 2 esperando), en código, panel, ayuda y este mapa.
- **Escalera**: 23 habilidades; ingeniería interplanetaria 94 y
  armas orbitales pesadas 96 existen en `WISDOM_ABILITIES`,
  `INVENTIONS` y `SPACE_STAGES` (9,4/9,6).
- **Créditos y modelos**: firma **IML GAMES**. Sí hay modelos GLB
  CC0 de Kenney por edad en `assets/models/` (mv-20); el resto del
  arte (planeta, flota, estaciones) es procedural.

| Archivo | Contenido |
|---|---|
| `game.css` | Estilos base: lobby, dock de poderes, panel, diálogos, sistema solar, cinemáticas, carga, responsive. |
| `game-ux.css` | **Capa UX calma** (tras game.css): paleta aurora, móvil vertical real sin giro forzado, dock del pulgar y estilos de tienda/pase/encargos. |
| `mv-18-ux-economia.js` | **UX calma, economía y tienda con ventajas reales**: **paquetes de fe con fe guardada** (monetización de fe), Esencia ◆, reliquias permanentes por niveles, skins únicas de especie con bonificación, poderes instantáneos, artefactos, cofres, Pase, encargos y vertical real. |
| `mv-19-senda-vida.js` | **Senda de la Vida**: sistema propio de evolución y civilización (referencia de género, sin copiar): equilibrio del ecosistema que acelera la evolución, Memoria genética y ramas Cuerpo/Mente/Comunidad, doctrina de civilización y siguiente salto visible. |
| `mv-20-edades.js` | **Edades de la civilización y modelos CC0**: ocho edades con requisitos reales (Piedra → Futurista Tipo III–IV), inteligencia vs sabiduría, puerta que impide saltar edades, retrocesos por colapso, edades alienígenas y piezas CC0 de Kenney instanciadas por edad (`assets/models/`). |
| `mv-21-megaproyectos-defensa.js` | **Megaproyectos orbitales y ciudades armadas**: conocer no es tener construido. Estaciones, naves, fragatas, escudos y armas se fabrican por fases con industria y recursos (una obra orbital principal por civilización; tu cola: máximo 3 obras en total, 1 en marcha + 2 esperando). Cada ciudad mantiene defensa, preparación y reservas según su era, en paz, porque la llegada de una invasión solo se estima por margen. |
| `mv-22-rios-biomas-fauna.js` | **Ríos, biomas completos y fauna pixel**: acumulación de flujo por cuencas (priority-flood) con arroyos, ríos con nombre, lagos, deltas y riberas fértiles; clasificador único de biomas; catálogo de 33 especies (gallinas, patos, vacas, ovejas…) con sprites pixel-art, hábitat por bioma y domesticación con producto. El jugador también crea su agua: **Crear río**, **Crear lago** y **Secar cauce** (Terreno, despiertan al moldear una vez) dibujan agua dulce en `manualWater`, que se fusiona con la natural (ribera, delta, nombre propio por tramo) y se guarda en la partida como lista escasa. Y al **Crear animales** elige la especie exacta en el selector del dock (`chosenSpeciesId`, grupos Granja/Aves/Salvajes/Agua con miniatura pixel) o deja Automática según el bioma; fuera de hábitat nace igual con aviso, y los peces viven en ríos/lagos (`isFreshWaterAt` en `habitatOk`/`moveAgent`, mv-05). |
| `mv-23-personas-pixel.js` | **Personas y criaturas pixel por oficio**: capas instanciadas de rasgos (alas, cresta, cola, antenas), cuerpo por forma de especie y uniforme con herramienta por oficio —ladrones, médicos, bomberos y el resto— en el mismo estilo pixel que la fauna; catálogo con conteo vivo en Evolución. El ladrón es oficio real de la simulación (acecha, roba, huye de la policía). |
| `mv-24-oraciones.js` | **Oraciones de tus ciudadanos**: de vez en cuando (cada ~2-3 min, una sola en pantalla) un ciudadano bueno —generoso, paciente, poco agresivo, nunca un ladrón ni El Primero— reza y pide algo exacto salido de su estado real o un antojo aleatorio (comida en la escasez, curar, lluvia, animales para el corral, riqueza, paz…). La tarjeta dice qué pasará si ayudas y cuánto cuesta en fe; tú decides Ayudar/Ahora no, puedes verle o apartarla. Ayudar cumple lo prometido en la simulación y su gratitud devuelve parte de la fe. Estado e historial en `guideState.prayers`, visibles en Reportes. |
| `mv-25-fe-esfuerzo.js` | **La fe se gana jugando, de forma justa**: ingreso base ×0,75 y hasta ×1,20 si te comprometes a ser bueno (bendecir, sembrar, paz, escuchar oraciones) o malo (plagas, meteoritos, guerra, miedo); precios intactos. Balanza moral −100…+100 en `guideState.moral` que recuerda tu estilo (~28 min). Los actos devuelven fe al momento si hay pueblo: gratitud 22 % (bondad), tributo 26 % (miedo, paga un poco más hoy pero entristece ciudades), pintar 15 %, oraciones 45 %. Panel de balanza con tu ritmo en fe/min en Evolución. |
| `mv-26-invasiones.js` | **Invasiones alienígenas y el Destructor**: en Desastres, **Invocar invasión alienígena** solo en Creativo ∞. En Historia/Solitario, ventana de riesgo de ~4 min: vecinos **30%** poco desarrollados / **45%** desarrollados (solo con ciudades tuyas y naves capaces de llegar), hasta −25 por tu defensa; y **3%** de Destructor por ventana tengas o no ciudades. Una sola regla: con ciudades, batalla de 5 minutos y aniquilación si la nodriza sobrevive; sin ciudades, el Destructor **coloniza** (mv-30). Sin esclavitud ni rebelión; guardados antiguos se migran a colonia-ocupación. Estado en `guideState.invasions`; panel de riesgo en Evolución. |
| `mv-27-naves-invasion.js` | **Naves invasoras detalladas y animadas**: platillos metálicos con casco torneado, cúpula de cristal, anillo de luces en secuencia y núcleo con resplandor; nave nodriza / Destructor **semi-realista** (pedido 2026-12-20): materiales físicos metal/aspereza con mapa de entorno procedural (sol + resplandor del planeta + nebulosa, solo para la flota), textura de paneles blindados generada por código (placas, juntas, remaches, rejillas, franjas de peligro, desgaste; color+relieve+aspereza+ventanillas emisivas), casco-daga extruido en tres terrazas, trincheras laterales con hangares encendidos y el nombre «EL DESTRUCTOR» pintado, baterías de torretas dobles que barren en guiñada, anillo de atraque segmentado con luces perseguidoras, bloque de 5 motores con campanas incandescentes y resplandor, torre de mando con banda de ventanillas y radar giratorio, radiadores al rojo, estrobos dobles de navegación, maquinaria instanciada sobre cubiertas y luz roja del núcleo derramándose sobre el planeta; y las **naves acompañantes también semi-realistas**: platillos con blindaje segmentado instanciado, torretas ventrales, campanas de motor, radiadores y mástil sensor; cazas con fuselaje torneado con paneles, cabina con marco, tomas de aire, alas en flecha con misiles, doble deriva y doble motor. La flota desciende, rodea tus ciudades, dispara **rayos láser** con impactos, **abduce ciudadanos** con conos tractores (prisioneros reales que salen de la población y vuelven si repeles la flota). Solo existe durante la invasión; se reduce en gráficos bajos. Envuelve `renderThree` (mv-09). |
| `mv-28-portal-destructor.js` | **Portal cinematográfico del Destructor**: al invocar en Creativo (tocar el poder basta, sin segundo toque) se abre un portal frente a la cámara sobre la ciudad mayor —disco-remolino con shader, anillos contrarrotantes, partículas en espiral, rayos, escombros y ondas de choque— y llega el Destructor: su insignia semi-realista (quilla-cuchilla con filo encendido, espolón de proa, aletas sensoriales dorsales, alas de guerra barridas con radiadores, pods de misiles y cañones pesados, raíles de lanzamiento con luces guía y burbuja de escudo fresnel con barrido; enjambre de cazas metálicos con el mismo entorno, y luz violeta del portal bañando el casco al emerger) atraviesa el portal de proa, gira de costado y cientos de naves guerreras (240-420 según calidad, instanciadas en 9 draw calls, semi-realistas como el resto de la flota: fuselaje torneado con textura de blindaje, alas en flecha, doble deriva, cabina de cristal, doble motor y luces de punta de ala) salen en chorros, espiralan y forman anillos de asedio que orbitan y hacen picados mientras dure la alerta. Letterbox, rótulo, subtítulos, sonido y botón Saltar; se acorta con movimiento reducido. El Destructor raro de Historia/Solitario entra por el mismo portal. Envuelve `renderThree` y `selectTool`. |
| `mv-29-destruccion-invasion.js` | **Destrucción real de la invasión**: batalla de **5 minutos** con cuenta atrás en píldora pequeña (primero la animación de llegada limpia, luego el contador). Las naves destruyen ciudades de verdad (población, estructuras, incendios, humo, ruinas que viajan en el guardado) y tus ciudades se defienden según su capacidad construida (trazadoras, misiles, naves que humean, caen y se estrellan). Si la nodriza sobrevive al lapso, su **rayo principal** destruye absolutamente todo, deja la fe en 0 y se va por el portal. **Destrucción real en el terreno**: cada impacto excava un cráter en la malla de alturas (hondonada con borde, tierra quemada, vegetación arrasada; si cae bajo el nivel del mar se inunda y nace una bahía), la ciudad caída deja su cráter, el rayo principal vitrifica una trinchera ciudad a ciudad y sin ciudades la flota bombardea el terreno y la vida. Envuelve `renderThree` y `resolveDefenseAlert`: la batalla es dueña del resultado. |
| `mv-30-colonia-destructor.js` | **La colonia del Destructor**: si aún no hay civilización y llamas al Destructor, no batalla: **coloniza tu planeta**. Empieza destruyendo enseguida —bombardea y arrasa el terreno de su zona de aterrizaje (cráteres reales; si no hay tierra, levanta una isla)—, aterriza con platillos y levanta su colonia semi-realista (aguja de mando, cúpula hábitat, módulos, hangar, torretas, escudo fresnel y patrullas) con guarnición; la insignia se retira por el portal. La colonia crece y se repara; al fundar tu primera ciudad exige **tributo** (fondos y fe). Después mandas tú: **hacer las paces** (gratis si tu defensa impone respeto; si no, regalo de fondos/materiales/fe; en paz hay comercio, peregrinos que dejan fe, guarnición aliada +25 % de fuego y −12 % de riesgo vecino) o **luchar contra ellos**: declarar la guerra la deja **en espera** (`relation:"guerra"`) —la guarnición guarda su enclave, sin tributo ni bombardeos, con patrullas más anchas y rápidas y aviso si una ciudad se acerca— y la batalla de 5 min solo ocurre por **encuentro**, cuando una ciudad tuya entra en su radio de 0,42 rad ≈ 24° (`COLONY_WAR_RANGE`, `colonyLaunchEncounter`); ganar arrasa la colonia, perder arrasa solo las ciudades del radio, expande la colonia e impone de nuevo la ocupación. La alerta lleva `colonyLat/Lon/warRange/encounterCity` y mv-27/mv-29 limitan órbitas, láseres, impactos, AA y rayo principal a las ciudades del radio. **Facciones** (pedido 2026-12-20: «ellos no distinguen si es ciudad de ellos si es las que yo creé»): la colonia lleva rótulo flotante rojo «del Destructor · no es tuya» y toda flota distingue lo suyo de lo tuyo en cualquier batalla con la colonia presente —el portal del encuentro se abre sobre tu ciudad, el fuego es de precisión sobre ella, cada cráter se recorta antes de su escudo (`COLONY_SHIELD_RADIUS` 0,065, guardia central en `battleCrater`), una ciudad tuya dentro de ese escudo no es blanco válido (aguantan el fuego y lo avisan; sí puede defenderse) y ya no se puede fundar sobre su suelo (`colonyBlocksFounding`, mv-05/06/10)—, jamás se bombardean a sí mismos ni persiguen ciudades lejanas. Tus desastres también dañan su integridad real; arrasarla con poderes trae la guerra de respuesta solo si hay una ciudad en el radio, y si no, recoloniza el sitio reforzada y en guerra a los 180 s de reloj (`invasions.colonyReturn`). Tarjeta de diplomacia y panel en Evolución; estado en `guideState.invasions.colony`. |
| `mv-31-universo.js` | **Universo privado conectable y tiempo acelerado configurable** (confirmado 2026-12-20): cada jugador tendrá su universo y podrá descubrir/visitar/comerciar/luchar con otros cuando exista el servidor (autoridad + worker de simulación); Creativo sellado siempre. Estado en `guideState.universe` (conexiones sí/no + ritmo). Ritmos: Sin avance / Tranquilo (1 min real = 6 h sim) / Recomendado (1 min = 1 día; 1 día ≈ 3,9 años, 15 días ≈ 59) / Acelerado (1 min = 7 días), tope 120 años por regreso. En esta versión estática el avance se aplica al importar la partida (`savedAt` → años simulados → `materializeBackground` mv-10 + ficha de los demás mundos), con Informe del universo en Reportes y Crónica; envuelve `loadSaveText`. Sin servidor todavía y sin jugadores falsos. UI en Opciones → Tu universo. |
| `mv-32-interfaz-escalable.js` | **Interfaz escalable y despejada**: divulgación progresiva con un solo componente de pliegue (`<details class="mv-fold">`). Opciones, Ayuda, Mundo, Naciones y Evolución quedan como acordeones serenos (solo lo principal nace abierto); arriba solo fe y Esencia, con hora/población/ciudades tras el botón **Estado**; insignias tras **Vista** y minimapa tras **Mapa**; textos largos a dos líneas con «Ver más». Escalar sin tocarlo: marca un bloque con `data-fold="Título"` en el HTML o usa `MVFold.wrap/reveal` desde otro módulo. Estilos en la sección 11 de `game-ux.css`. |
| `mv-33-patrulla-aliada.js` | **La patrulla aliada** (pedido 2026-12-20: «cuando se hacen las pases con los aliens, las naves que quedan pueden patrullar todo el planeta incluso escanearlo, y así detectar quién es hostil y si las ciudades se les quieren unir o no eso es autónomo de ellos»): en paz con la colonia, la guarnición deja de guardar solo su enclave y patrulla el planeta entero sin órdenes —platillos y cazas semi-realistas (mv-27) por rutas propias, cono de escaneo cian y anillo expansivo al llegar, barrido por 72 celdas con cobertura %—. Detecta hostiles (nación en guerra o muy agresiva: marcada vigilada) y flotas enemigas (se concentra sobre tu ciudad mayor y suma hasta +12 % de fuego sobre el +25 % de mv-30). Cada ciudad escaneada **decide sola** si se une al pacto (felicidad, prosperidad, cultura, guerras, distancia, defensa, tecnología, lealtad a El Primero): unida gana protección, comercio, preparación defensiva y difusión tecnológica sin cambiar su fe; independiente se le respeta y se reescanea con el tiempo; hostil queda vigilada, nunca atacada por la patrulla. Informe con voto y razón por ciudad en Evolución; estado en `guideState.invasions.patrol` y `city.alienPatrol`. Si rompes la paz, la patrulla se retira al enclave y los pactos se suspenden. |
| `mv-00-boot.js` | Pantalla de carga (`window.MVBoot`): progreso, consejos, retirada segura. |
| `mv-01-nucleo.js` | Utilidades, DOM, estado global, opciones, **calidad adaptativa** (niveles + gobernador de FPS), genética/especies, economía fe/fondos/materiales. |
| `mv-02-guia.js` | Guía viva, consejera Nara, El Primero, capítulos con objetivos, árbol de tecnología, habilidades y desbloqueos, encargos y dilemas. |
| `mv-03-modos-lore.js` | Modos Historia/Solitario/Creativo, semilla de universo, lore Tipo IV, cinemática de inicio, creación del personaje y caída como haz de luz. |
| `mv-04-audio-planeta.js` | Sonido y música calmada procedural, avisos/crónica, generación del planeta, textura mundial 1K–4K, estadísticas y eras. |
| `mv-05-simulacion.js` | Simulación: partículas, tribus/naciones, ciudades (datos), ecología, criaturas, habitantes con oficio y rutinas, evolución, clima y desastres. |
| `mv-06-poderes-render.js` | Poderes divinos y escena Three.js: marco local sobre la esfera, piezas instanciadas, **fachadas procedurales**, material del terreno, `initThree()`, bosques por bioma. |
| `mv-07-ciudades-lod.js` | **Fases 1, 2 y 4**: arquitectura procedural, ciudades con barrios e identidad, LOD adaptativo por sectores. Transporte no: eso es mv-08. |
| `mv-08-transporte-vida3d.js` | Vehículos proporcionados a sus carreteras, **seres 2D pequeños** con LOD por distancia, minimapa, inspector, `updateLOD()` de vista. |
| `mv-09-entrada-ui.js` | Zoom, entrada táctil/ratón/teclado, controles, bucle principal `frame()`, paneles y diálogos. |
| `mv-10-sistema-solar.js` | Sistema solar de semilla única, red interplanetaria, viajes/modo observador, mundos persistentes y guardado. |
| `mv-11-inicio.js` | Arranque: mundo provisional, poderes/guía, render 3D, retirada de la carga. |
| `mv-12-microinteracciones.js` | Onda al tocar botones y deslizadores rellenos. No toca la lógica. |
| ~~mv-13~~ | **Retirado (2026-12-20, decisión del dueño)**: la descarga del código ZIP se eliminó del lobby y de Opciones, junto con el generador y el ZIP de respaldo. Nadie debe tener acceso al código fuente desde el juego; no reintroducir ninguna puerta de descarga del fuente. Este mapa vive en la raíz del artefacto, fuera de `assets/`, para no servirse. |
| `mv-14-vida-individual.js` | **Life Engine**: identidad, personalidad, apariencia heredable, necesidades, **Utility AI**, relaciones, cortejo/matrimonio, genealogía, profesiones y negocios familiares, envejecimiento, muerte, herencia, archivo histórico y efecto de los individuos sobre ciudad y nación. Se engancha a mv-05 (decisión/nacimiento/muerte), mv-04 (naciones), mv-08 (inspector), mv-09 (tick escalonado) y mv-10 (guardado y segundo plano). |
| `mv-15-benchmark.js` | **Benchmark** de 10 s en partida real: FPS, fotograma p95/1% bajo, draw calls, triángulos, instancias, personajes activos por LOD, sectores y memoria GPU/JS, con informe copiable. |
| `mv-17-sabiduria.js` | **Inteligencia y Sabiduría**: 23 habilidades puerta a puerta (fuego → propulsión interestelar) con requisitos de nación (población, ciudades, obras, sabiduría y dinero total producido `t.incomeTotal`), curva de dificultad por era y modo, y reconocimiento de El Primero (hambre/sed: ofrendas si lo identifican, autosuficiencia si no). Se engancha a mv-05 (tick de ciudad/nación y decisión de El Primero), mv-04 (árbol, ficha y naciones), mv-02 (Guía y Nara), mv-07/mv-08 (aspecto urbano y vehículos tras su habilidad) y mv-10/mv-16 (programa y estaciones tras cohetería/satélites/estaciones). |
| `mv-16-estaciones-mineras.js` | **Diseños aprobados** (hojas 2026-12-20): 3 estaciones (Anillo Inicial, Astillero Industrial, Capital Tipo III) y 3 naves mineras (Ligera, Carguero Industrial, Nodriza) procedurales con LOD por calidad/distancia. Registro orbital de tu planeta: visibles al alejar el zoom, tocables con Explorar, cámara de seguimiento y ficha con compañía/nacionalidad. Se engancha a mv-08 (sincronía orbital), mv-09 (toque/zoom/cámara) y mv-10 (sistema, programa y rendimiento por diseño). |

## Cambio de canon 2026-12-20: civilizaciones previas

El dueño cambió el canon: **ya hay civilizaciones alienígenas antes de que
llegue**. Resolución sin contradicción: el universo es viejo y está
habitado; el ancla del Umbral solo puede fijarse en un planeta sin
civilización ni fe ajena que la rechace, por eso su planeta nace desnudo
y debe crear su propia civilización (la fe alienígena no es suya y no
reabre el Umbral). El Primero es el primero de su planeta, no del
universo.

- `buildSystemCandidate` (mv-10) siembra al nacer el sistema: 2–3
  civilizaciones previas (`lifeSource:"preexistente"`, `preExisting`,
  `civAgeYears`) en peldaños distintos (Historia hasta ~9,3 rara vez;
  Solitario suave; Creativo alto), más vida primitiva previa frecuente
  con `emergeAt`. El resto sigue desnudo para la chispa.
- `validateSystemRules` acepta el origen preexistente; la ficha del
  planeta y la crónica del sistema cuentan la antigüedad previa.
- Amenaza: sin propulsión interplanetaria (9,4) nadie te alcanza, por
  belicoso que sea (`threatInfo`); el inicio sigue fácil.
- `SYS_TECH` realineado con la escalera de sabiduría /10.
- Lore actualizado en mv-02 (LORE_CANON + Códice), mv-03 (cinemática),
  mv-04, mv-00 e index.html: fuera «universo joven/estéril» y «antes que
  cualquier otro ser».
