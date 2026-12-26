# Espacio, invasiones y el Destructor

El Destructor y su colonia, la destrucción real, el portal y el universo privado conectable.

> Índice general: [`../README-arquitectura.md`](../README-arquitectura.md) · Un juego de **IML GAMES**.

## Invasiones alienígenas y el Destructor (mv-26, 2026-12-20)

Pedidos del dueño: invocar invasiones en Desastres solo en
Creativo; en Historia/Solitario al azar 30% con especies poco
desarrolladas y 45% con desarrolladas, con defensa según el
avance; y que pueda venir un Destructor de otro universo/galaxia.
Desenlace único vigente: con ciudades, batalla de 5 minutos y
aniquilación si la nodriza sobrevive; sin ciudades, colonización.

- **Calibración**: la probabilidad es por ventana de riesgo de
  ~4 minutos de juego, sin otra flota en camino. Los vecinos solo
  vienen con al menos una ciudad tuya que defender; el 3% del
  Destructor se tira también sin ciudades (y entonces coloniza). Base 30/45 según desarrollo del vecino que puede
  alcanzarte (desarrollado = fragatas/armas construidas,
  capacidad ≥24 o tecnología ≥9,5/10); tu defensa construida
  resta hasta 25 puntos (ciudades armadas/preparación/reservas
  18 + defensa orbital 7), guerra/odio/carácter belicoso suma y
  alianza resta 30. Típico: sin defensa, invasión cada ~9-13 min;
  bien defendido, cada ~20-50 min. El panel de Evolución muestra
  el % exacto con su desglose.
- **Canon**: sin naves interplanetarias construidas nadie puede
  alcanzarte (capacidad de flota ≥8 con naves): riesgo local 0
  y el panel nombra al vecino más avanzado. En Creativo el poder
  **Invocar invasión alienígena** (Desastres, 120 fe, gratis en
  la práctica por fe infinita) abre el **portal del Destructor**
  (mv-28): tocar el poder basta —sin segundo toque al planeta— y
  el portal se abre frente a la cámara sobre la ciudad mayor con
  la cinemática completa y cientos de naves guerreras, haya o no
  especie capaz en tu galaxia («se abre un portal y llega el
  destructor… pero aparecen»). Si ya había una flota, la nueva
  llamada la sustituye; si ya hay colonia, el portal trae
  refuerzos a su enclave. Tocar el planeta con el poder elegido
  elige dónde se abre el siguiente portal. En Historia/Solitario
  el 3% del Destructor se tira aunque no haya vecino capaz ni
  ciudades tuyas: viene de fuera, y sin ciudades coloniza. Fuera de
  Creativo el poder no se desbloquea
  (`POWER_UNLOCKS.invasion.test` siempre falso) y `invasionInvoke`
  es la segunda cerradura.
- **El Destructor**: 3% por ventana en Historia/Solitario,
  tengas o no ciudades. Con ciudades manda la batalla de
  5 minutos (mv-29): destruyes su flota o su rayo principal
  destruye tu civilización, te deja la fe en 0 y se va por el
  portal. Sin ciudades **coloniza** (mv-30): tributo, paz o
  guerra en espera por encuentro, sin atacar jamás su propia
  colonia. No hay esclavitud ni rebelión; un guardado antiguo
  con `invasions.enslaved` se migra a colonia-ocupación al
  cargar (`invasionMigrateLegacy`), sin perder la partida.
- El disparador aleatorio antiguo de `tickDivineProgram` (mv-10)
  se retiró: mv-26 es el único que lanza flotas, para que las
  probabilidades que ve el jugador sean las reales.

## Naves invasoras detalladas (mv-27, 2026-12-20)

Pedido del dueño: «las naves deben estar muy bien diseñadas con
máximos detalles y animaciones, como disparos rayos láser,
abducciones, encarcelamientos, etc».

- **Diseño procedural** con materiales compartidos: platillo de
  casco torneado (`LatheGeometry`), cúpula de cristal, anillo
  dorado/rojo giratorio, 12 luces de borde parpadeando en
  secuencia, núcleo inferior pulsante, aletas y antena con
  baliza; nodriza del Destructor con casco alargado, proa, torre
  de mando acristalada, anillo rotatorio, dos góndolas con
  motores incandescentes, 4 torretas con cañón y 22 ventanillas
  encendidas; cazas dardo con alas en flecha, cabina y luces de
  punta. Flota típica: nodriza (si Destructor) + 4-5 platillos +
  3 cazas; en gráficos bajos, 3 platillos + 1 caza.
- **Animación**: descenso desde órbita alta según la cuenta atrás
  de la alerta, órbita balanceante sobre las ciudades mayores,
  anillos girando, luces en secuencia, núcleos pulsantes.
  **Láseres** núcleo+halo aditivos con parpadeo e impactos
  (`burst`) al acercarse; **abducciones** con cono tractor cian
  y ciudadanos subiendo en espiral: cada abducción completa
  resta 5 de población a su ciudad y suma prisioneros
  (`guideState.invasions.prisoners`), que vuelven a casa si
  repeles la flota en la batalla de 5 minutos. Sin ciudades no
  hay batalla ni cúpulas: el Destructor coloniza (mv-30). Al
  terminar, la flota asciende y se pierde; todo se libera de
  memoria (`dispose`) al terminar el evento.

## Portal cinematográfico del Destructor (mv-28, 2026-12-20)

Pedido del dueño: «No aparece en creativo al invocarlo no
aparece, ¿sabes qué debería de pasar y sería genial? Una
animación de que se abre un portal y llega el destructor con
una animación cinematográfica increíble con sus cientos de
naves guerreras».

- **Causa del «no aparece»** (doble, encontrada probando en
  vivo): la raíz era que `SYS` nace perezoso —solo se genera
  al abrir el sistema solar (`ensureSystemForCurrentPlanet`,
  mv-10)— y sin abrirlo `ensureProgram()` devolvía `null`, así
  que `invasionLaunch` moría en silencio. Arreglo en mv-26:
  `invasionEnsureSystem()` genera el sistema con tu planeta
  reservado al invocar, al lanzar y al calcular el riesgo (solo
  con la partida empezada): tus vecinos existían antes de tu
  caída. Además la flota nacía en órbita alta (altitud ~0,55
  radios, `approach` ≈ 0) y tardaba más de un minuto en
  descender, lejos de la cámara; y había que tocar el planeta
  tras elegir el poder. Correcciones: tocar
  **Invocar invasión alienígena** en Creativo lo invoca al
  instante (envoltura de `selectTool`), el portal se abre
  frente a la cámara (`focusOn` + encuadre según orientación)
  y los platillos de mv-27 nacen ya descendiendo
  (`approach` mínimo 0,52 si `portal`/`invoked`). Invocar con
  otra flota activa la sustituye en Creativo; ningún fallo es
  silencioso (toast con la causa).
- **Cinemática (~9,6 s, saltable, acortada con movimiento
  reducido)**: letterbox y viñeta (CSS `.portal-cine`), rumor;
  el portal se abre (disco con shader de remolino violeta/cian/
  rojo, 4 anillos contrarrotantes aditivos, 520 partículas en
  espiral, rayos regenerados, 90 escombros instanciados, onda
  de choque, destello, temblor, boom); la insignia del
  Destructor (nodriza de mv-27 reforzada: quilla-cuchilla,
  espinas, cañones laterales, alas de guerra, hangar encendido,
  burbuja de escudo) atraviesa el disco de proa hacia la
  cámara, gira de costado sobre el planeta y aparece el rótulo
  **EL DESTRUCTOR**; cientos de cazas salen en 4 chorros,
  espiralan y forman 3 anillos de asedio; el portal colapsa
  con segunda onda y la flota se queda atacando (láseres y
  abducciones de mv-27) hasta resolverse el asedio (~85 s
  invocado). Subtítulos por fase y botón **Saltar**.
- **Enjambre**: 240/300/360/420 cazas según nivel gráfico,
  instanciados en 4 `InstancedMesh` (casco con color por
  instancia, ala roja, cabina, motor) compartiendo matrices;
  cada caza tiene chorro, retardo, anillo, órbita y picado
  propios. Persiste durante la alerta (patrulla);
  al repelerla el portal se reabre y la flota se retira por
  él antes de liberarse de memoria. Partida cargada con
  alerta del Destructor: la flota aparece ya en
  formación, sin repetir la cinemática.
- **Alcance**: solo la llegada del Destructor usa portal
  (invocado en Creativo siempre es él; el 3% raro de
  Historia/Solitario también, sin letterbox). Vecinos y la
  flota extragaláctica de mv-26/27 quedan como estaban para
  el azar, ya visibles al descender.

## Destrucción real de la invasión (mv-29, 2026-12-20)

Pedido del dueño: destrucción real con lapso de 5 minutos. La
invasión ya no se resuelve con una tirada al final
(`resolveDefenseAlert` queda como respaldo sin batalla): al
llegar la flota (mv-26 pone `t=warning=300` en toda alerta;
toda flota trae nodriza, mv-27) empieza una **batalla de 300 s
reales** —la pausa la congela, la velocidad de simulación no la
acorta— con HUD propio (`.battle-hud`). Secuencia de avisos a
pedido del dueño: **primero la animación de llegada limpia**
(portal/descenso sin el mensaje de los 5 minutos ni el aviso
del Destructor encima; `body.portal-cine-on` aparta toasts y
tarjeta de objetivo, y el aviso largo de mv-26 va entero a la
crónica, no a la pantalla) y **luego el resto en una píldora
pequeña** arriba en el centro (título, contador y barrita de
flota) que se abre unos segundos al empezar el lapso y en los
avisos de 60/30 s, se cierra sola y se abre/cierra al tocarla
(naves destruidas, ciudades en pie, ritmo estimado). Durante
la batalla la tarjeta de objetivo se aparta (`body.battle-on`):
la píldora ya dice lo importante sin atravesarse en la
pantalla ni impedir jugar.

- **La flota destruye de verdad**: impactos periódicos con rayo
  visible sobre ciudades ponderadas por población y vulnerabilidad;
  cada uno mata población y habitantes, baja infra/felicidad,
  rompe estructuras, degrada la defensa construida, prende
  incendios (`startFire`), quema el suelo (`scorch`) y levanta
  humo y fuego (sistema de puntos propio con shader, tamaño y
  alfa por partícula). Ciudad con pop <45 o infra ≤0,12 y
  pop <450 **cae**: sale de `cities`, deja **ruina humeante**
  persistente (disco de ceniza + escombros + torre partida;
  `guideState.invasions.ruins`, máx. 24) y su nombre en el registro.
- **Tus ciudades se defienden según su capacidad**: DPS =
  `defensePower()` × factor de defensa urbana × ciudades en pie;
  si `defensePower < power×0,30` apenas araña (×0,12) y el HUD
  lo avisa. Trazadoras y misiles (tech ≥66) suben desde las
  ciudades; las naves se derriban una a una (platillos/cazas de
  mv-27 caen ardiendo en espiral y se estrellan dejando cráter
  humeante; los cazas del enjambre mv-28 mueren por chorros,
  `ship.dead`; la nodriza/Destructor es el último 45 % de vida,
  humea y arde al dañarse). Escudo de fe, plataformas, personal
  de defensa e inversión durante la batalla cambian el DPS en
  vivo. Victoria: botín, prisioneros liberados (mv-27),
  `damageSpaceFleet` al vecino y retirada de la flota; la
  nodriza muerta no se retira (`_portal.flagshipDead`).
- **Si el lapso se agota con la nodriza viva**: carga 2,6 s y su
  **rayo principal** (núcleo blanco + halo rojo + resplandor)
  barre ciudad por ciudad destruyéndolas; fe, fondos y
  materiales se apagan con el barrido hasta **0** (en Creativo
  la fe sigue infinita por modo, la civilización queda en 0),
  integridad/escudo/plataformas/naves/personal a 0, humanos
  arrasados salvo El Primero, prisioneros perdidos. Después el
  **portal se abre y se van**: Destructor por la retirada de
  mv-28; nodrizas vecinas/extragalácticas por un portal propio
  (`buildPortalGroup` reutilizado, `_battleDeparting` cede las
  naves a mv-29). La antigua esclavitud ya no existe como
  desenlace: un guardado que la traiga se migra a
  colonia-ocupación (mv-26/mv-30).
- Calibración: vida de flota = `power×180`; Destructor
  `power=max(240, defensa×1,45)` para que una defensa capaz lo
  derribe dentro del lapso (~2,5-4,5 min) y una débil no.
  Verificado con simulación headless (vm + stubs): victoria con
  defensa capaz, aniquilación completa con defensa débil
  (ciudades 0, fe 0, solo El Primero, ruinas) y caída de
  ciudades por bombardeo antes del lapso.

## La patrulla aliada (mv-33, 2026-12-20)

Pedido del dueño: «Cuando se hacen las pases con los aliens, las
naves que quedan pueden patrullar todo el planeta incluso
escanearlo, y así detectar quién es hostil y si las ciudades se
les quieren unir o no eso es autónomo de ellos».

- **Autonomía total**: al hacer las paces con la colonia
  (mv-30), la guarnición deja de orbitar solo su enclave y
  patrulla el planeta entero sin que el jugador dé órdenes ni
  pulse nada. Platillos y cazas semi-realistas (mv-27, 7 naves;
  4 en gráficos bajos) recorren rutas propias: primero las
  ciudades sin escanear, luego las de voto caducado y, entre
  tanto, celdas de terreno sin barrer (6 franjas × 12
  longitudes = 72 celdas, cobertura % en Evolución; barrido
  completo anunciado y a empezar otro). Al llegar se detienen,
  bajan un cono de escaneo cian y un anillo se expande sobre el
  suelo; la nave guía lleva rótulo «PATRULLA ALIADA».
- **Detectan hostiles**: ciudad de nación en guerra o muy
  agresiva = hostil vigilada (marcada en el informe, nunca
  atacada por la patrulla: hay paz). Si viene una flota enemiga,
  la detectan, se concentran sobre tu ciudad mayor y suman
  hasta +12 % de fuego (cobertura + ciudades unidas) sobre el
  +25 % de la guarnición de mv-30.
- **Cada ciudad decide sola** al ser escaneada: felicidad,
  prosperidad, cultura (cooperación, comercio, curiosidad,
  agresión), guerra en curso, distancia a la colonia, defensa
  propia, estabilidad, tecnología y lealtad a El Primero pesan
  en un voto 0-100 con su razón contada en el informe.
  **Unida** (≥55): pacto político con protección, comercio
  (fondos/materiales), preparación y reservas defensivas,
  felicidad y difusión tecnológica hasta 55 —sin cambiar su fe,
  que sigue siendo tuya (la fe alienígena no reabre el Umbral)—.
  **Independiente**: se le respeta y la patrulla la reescanea a
  los ~3 min por si su mundo cambió. **Hostil** (voto bajo y
  agresiva o en guerra): vigilada y reescaneada a los ~4 min.
  Una unida puede retirarse si su voto se desploma. Avisos
  resumidos en un toast cada ~18 s, detalle en crónica y en el
  informe de Evolución (con botón para seguir a una patrulla,
  mirar, no mandar).
- **Si rompes la paz**, la patrulla global se retira a guardar
  el enclave (mv-30) y los pactos quedan suspendidos hasta que
  vuelva la paz. Estado serializable en
  `guideState.invasions.patrol` + `city.alienPatrol`; sin 3D la
  patrulla corre en lógica y las ciudades deciden igual.
  Verificado headless (vm + stubs): en 10 min escanea las
  ciudades de prueba (2 unidas, 1 independiente por lealtad a
  El Primero, 1 hostil en guerra), completa un barrido,
  detecta la flota enemiga, suma DPS y se retira al declarar
  la guerra.

## Universo privado conectable, tiempo configurable y sin ZIP (mv-31, 2026-12-20)

El dueño confirmó la arquitectura: **universos privados conectables**
(cada jugador el suyo; descubrir/visitar/comerciar/luchar con otros
cuando exista servidor con autoridad y worker de simulación por
lotes) y **tiempo acelerado configurable** (Recomendado: 1 minuto
real = 1 día simulado). En el cliente estático ya mandan la regla,
la preferencia de conexión y el ritmo, guardados en
`guideState.universe`; el avance se materializa al importar la
partida con informe de Nara. El servidor persistente es la
siguiente fase: no fingirlo ni simular jugadores.

En la misma entrega el dueño ordenó retirar la opción de descargar el
ZIP: nadie debe tener acceso al código fuente desde el juego. Se
eliminaron los botones (lobby y Opciones), `mv-13`, el ZIP de
respaldo y sus estilos, y este mapa salió de `assets/` a la raíz
(no servido). Nota honesta: un juego web siempre entrega su JS al
navegador para poder correr; la protección real de la lógica
llegará con el servidor como autoridad.

## Bases militares y arsenal en batalla (mv-34, 2026-12-20)

Pedido del dueño: «Las ciudades deben de tener bases militares
junto a aviones de guerra, lanza misil, incluso poderío nuclear
para poder darle algo de batalla».

- **Disuasión**: el arsenal (base 66, cazas 82, lanzamisiles 85,
  silo nuclear 88; detalle en
  [`05-civilizacion-y-economia.md`](05-civilizacion-y-economia.md))
  suma a `defensePower()` y resta hasta 10 puntos al riesgo de
  invasión vecina (`invasionRisk`): ojivas y cazas hacen
  pensárselo al vecino. El Destructor escala con tu defensa, así
  que contra él manda el fuego real, no el número.
- **Fuego real**: en la batalla de 5 minutos (mv-29) los cazas
  despegan de sus bases en 3D y hostigan a la flota, los
  lanzamisiles disparan salvas que consumen el almacén de
  misiles y el conjunto suma hasta +55 % de DPS según cazas y
  lanzadores listos y preparación (`battleComputeDps`, tras
  mv-30/mv-33). Atrición real: la flota derriba cazas y rompe
  lanzadores; reponerlos en paz cuesta industria y tesoro.
- **Nuclear, último recurso**: la ciudad con ojivas decide sola
  según la doctrina que marca el jugador en Evolución →
  Invasiones (`prog.nuclearDoctrine`: nunca / disuasión /
  temprana), su sabiduría (espera más) y su agresividad (se
  adelanta). La ojiva vuela en 3D, detona en el cielo sobre la
  flota (13 % del casco total, pulso electromagnético que aturde
  sus disparos unos segundos, máximo 2 por batalla) y cuesta
  felicidad, comida, infraestructura, preparación y reservas.
  **Contra la colonia jamás**: en la guerra del encuentro solo
  disparan cazas y misiles de las ciudades del radio; una ojiva
  arrasaría tus propias ciudades y su enclave, y ellos
  distinguen lo suyo de lo tuyo (mv-29/mv-30).
- Sin 3D el arsenal corre en lógica (salvas, atrición y ojiva
  igual). Verificado headless (vm + stubs): puertas por era,
  fabricación en paz, disuasión en riesgo, bonus de DPS,
  decisión nuclear por doctrina, prohibición en guerra contra
  la colonia y detonación con daño y aturdimiento.
