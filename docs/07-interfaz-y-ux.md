# Interfaz y experiencia (UX/UI)

Pantalla despejada: un solo carril de mensajes y divulgación progresiva. Lo principal visible; lo secundario, plegado a un toque.

> Índice general: [`../README-arquitectura.md`](../README-arquitectura.md) · Un juego de **IML GAMES**.

## Mensajes en pantalla: un solo carril

La pantalla no se llena de avisos: todo mensaje sobre el planeta pasa
por un árbitro y se ve **uno a la vez**, sin repetidos.

- `toast(msg, opts)` en `mv-04` clasifica cada aviso: **ambiente**
  (clima menor, accidentes, inventos, evolución), **importante**
  (desbloqueos, capítulos, ciudades, guerras), **respuesta** (lo que
  pasa por un toque: bloqueado, sin fe) y **alerta** (peligro real).
  En Opciones → Avisos: «Solo importantes» (defecto) manda lo
  ambiente a la Crónica/Reportes sin interrumpir; «Todos» lo muestra
  con freno; «Casi ninguno» deja solo alertas y respuestas. Lo
  importante espera en cola corta si hay otro aviso, estás pintando
  o tienes un panel abierto; respuesta y alerta pasan delante.
- Nara (`advisorSay` en `mv-02`) no interrumpe por rutina: deja el
  mensaje en Reportes y avisa con la insignia. Solo alerta/dilema
  sale en pantalla, por un canal (banner en el sistema o aviso en el
  planeta), nunca los dos. Igual `programAnnounce` en `mv-10`.
- `sysBanner(html, prioridad)` en `mv-10` es el mismo carril en la
  vista del sistema: breve, sin repetidos, lo menor queda en la
  crónica galáctica.
- La tarjeta de objetivo (`updateHint` en `mv-09`) se presenta
  entera al cambiar y se encoge a una píldora a los ~6 s (tocarla la
  reabre; la alerta de defensa no se encoge). Mientras dura un
  aviso, objetivo e inspector se apartan (`body.toast-on`).
- El inspector (`setInspector`/`hideInspector` en `mv-01`) se retira
  solo a los ~4,6 s. Llegar a un planeta da un solo mensaje breve,
  no inspector + aviso diciendo lo mismo.

## Interfaz despejada y escalable (mv-32, 2026-12-20)

Pedido del dueño: corregir la distribución, que no se vea cargada
y ocultar la mayoría en elementos que se pliegan. La regla de
diseño que queda fijada:

- **Visible sin tocar nada**: el planeta, la fe, la Esencia, el
  objetivo, los poderes y sus categorías, y el contenido
  principal de cada pestaña (controles del planeta, naciones,
  capítulos, crónica).
- **Plegado a un toque** (`<details class="mv-fold">`, un solo
  componente para todo): las secciones de Opciones, los
  capítulos de Ayuda, clima y ríos en Mundo, la leyenda de
  zonas en Naciones y casi toda la pestaña Evolución (edades,
  Senda, balanza, invasiones, economía de fe, programa, biomas,
  personas, especies y destacado). Solo lo primero de cada
  grupo nace abierto y abrir uno cierra el anterior (acordeón),
  así la pantalla nunca se llena de bloques abiertos.
- **Barra superior serena**: arriba solo fe y Esencia; hora,
  población, ciudades, animales y tierra viven tras el botón
  **Estado**. En vertical ese botón ni aparece: el estado ya
  vive en el panel.
- **Esquinas del planeta libres**: escala/LOD/FPS se pliegan en
  la píldora **Vista** y el minimapa en **Mapa**. Los FPS que el
  jugador encendió en Opciones siguen visibles aunque Vista
  esté plegada.
- **Textos largos a dos líneas**: las introducciones de pestaña
  y diálogo y la descripción del poder se leen enteras solo con
  «Ver más» o tocándolas; ya no empujan el contenido útil.

### Escalar sin tocar mv-32

- En el HTML: `data-fold="Título"` en cualquier bloque (con
  `data-fold-open`, `data-fold-hint="…"` y
  `data-fold-group="nombre"` opcionales). Funciona también en
  bloques creados después (MutationObserver). Ejemplo vivo:
  «Tu historia» en la pantalla de inicio.
- Desde otro módulo: `MVFold.wrap(el, "Título", {open, hint,
  group})` y `MVFold.reveal(el)` para abrir los pliegues que
  esconden un elemento y llevar la vista hasta él.
- Los bloques que ya existían se pliegan desde el registro
  `FOLD_REGISTRY` de mv-32: una línea por bloque. Envolver
  mueve el nodo, no lo recrea: ids, listeners y renderizados
  por `innerHTML` del contenedor siguen intactos.
- Estilos: sección 11 de `assets/css/game-ux.css`. El título del
  resumen sustituye al `h3` del bloque (no se duplica) y el
  marco del pliegue sustituye a la caja del bloque.

## Multi-idioma (mv-35)

Español (fuente), inglés, portugués y ruso. Se elige en
**Opciones → Idioma** (primera sección) y también con el atajo
de la pantalla de inicio; al abrir se detecta el idioma del
navegador y la elección viaja en el archivo de partida.

- `assets/js/interfaz/mv-35-idiomas.js` se carga **antes** que
  mv-01 y traduce el DOM al vuelo: diccionario de frases
  completas (`D`, clave española → `[en, pt, ru]`), patrones
  para textos con nombres/cifras (nivel máximo de evolución,
  rótulo de ciudad, pincel…) y sustitución de frases conocidas
  dentro de textos dinámicos largos (paneles, crónica, avisos).
  Un `MutationObserver` traduce lo que los demás módulos
  pintan después; el original español de cada nodo se guarda
  para poder volver a español sin recargar.
- Los nombres propios (ciudades, naciones, personas, semilla)
  nunca se traducen. La marca IML GAMES y el arte del logo
  quedan como están.
- API para otros módulos: `window.MVLang.t(texto)`,
  `MVLang.set(codigo)`, `window.MV_LANG` y el evento
  `mv-lang`. El rótulo de ciudad (mv-07) lo usa y su clave de
  caché incluye el idioma; el guardado (mv-10) guarda y
  restaura `lang`.
- Para añadir un idioma: sumar el código a `LANGS`/`IDX`/
  `LANG_NAMES`/`TITLES` y una columna más a cada entrada de
  `D` y a los patrones. Para traducir un texto nuevo: una
  línea en `D` con la frase española exacta.
- Alcance honesto: interfaz, inicio, opciones, poderes,
  edades, biomas, fauna y avisos frecuentes están completos;
  la prosa larga de Ayuda, lore, guía y crónica se traduce
  por frases conocidas, así que puede quedar mixta hasta que
  se añadan esas frases al diccionario.

## Cinemática de origen: solo la primera vez (mv-03, 2026-12-20)

Regla del dueño: la animación del principio que cuenta la
historia (15 s, seis planos) **solo sale sola una vez**, la
primera vez que se abre el juego en ese dispositivo. Del resto
no sale más por su cuenta: ni al recargar, ni al volver otro
día, ni al cambiar de modo o crear otro universo.

- Al presentarse —sola la primera vez o a mano— queda marcada
  como vista (`mundo-vivo:lore-intro-vista:v1` en el
  dispositivo), aunque se salte o se cierre la pestaña a mitad.
  El arranque (`autoPlayLore`) consulta la marca antes de
  reproducirla y, si ya se vio, va directo al inicio.
- Reverla sigue siendo posible solo a mano: **▶ Origen · 15 s**
  en el inicio, «Ver tu origen» en la Guía y «Cinemática · 15 s»
  en Ayuda. Ningún otro camino la abre.
- La marca también viaja en el archivo de partida
  (`loreIntroSeen`, mv-10): importar una partida que ya la vio,
  o cualquier universo ya empezado, la deja como vista en ese
  dispositivo. Sin almacenamiento disponible (modo privado)
  manda la marca de sesión.
- Cuando exista cuenta con servidor, la marca vivirá en la
  cuenta y seguirá al jugador entre dispositivos. Subir la
  versión de la clave (`:v2`) presentaría una cinemática de
  origen rehecha una única vez.
