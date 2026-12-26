# Arquitectura y escalabilidad

Cómo está ramificado el código, cómo se carga y cómo añadir módulos, sistemas e interfaz sin romper lo que ya funciona.

> Índice general: [`../README-arquitectura.md`](../README-arquitectura.md) · Un juego de **IML GAMES**.

## Estructura

`index.html` solo lleva la estructura (HTML). La apariencia vive en
`assets/css/` y la lógica en scripts clásicos ramificados por sistema
en `assets/js/<rama>/mv-*.js`, cargados **en orden numérico** al final
del `<body>` (salvo `mv-00`, que va justo tras la pantalla de carga).
La carpeta no cambia el orden: manda el número del módulo.

```text
mundo-vivo-3d/
├── index.html                  estructura y orden de carga
├── README-arquitectura.md      índice de la documentación (raíz, no se sirve)
├── docs/                       documentación por dominio (raíz, no se sirve)
└── assets/
    ├── css/
    │   ├── game.css            estilos base
    │   └── game-ux.css         capa UX calma (carga tras game.css)
    ├── js/
    │   ├── arranque/           mv-00 carga · mv-11 inicio · mv-12 microinteracciones
    │   ├── nucleo/             mv-01 estado, opciones, calidad, economía base
    │   ├── interfaz/           mv-02 guía/Nara · mv-03 modos/lore · mv-09 entrada/UI
    │   │                       mv-15 benchmark · mv-18 UX/economía/tienda
    │   ├── mundo/              mv-04 audio/planeta · mv-05 simulación · mv-14 vida individual
    │   │                       mv-22 ríos/biomas/fauna · mv-23 personas pixel
    │   ├── render/             mv-06 poderes/escena · mv-07 ciudades/LOD · mv-08 transporte
    │   │                       mv-16 estaciones/mineras · mv-20 edades/modelos CC0
    │   ├── civilizacion/       mv-17 sabiduría · mv-19 Senda de la Vida · mv-21 megaproyectos
    │   │                       mv-24 oraciones · mv-25 fe con esfuerzo · mv-34 bases/arsenal
    │   └── espacio/            mv-10 sistema solar · mv-26 invasiones · mv-27 naves
    │                           mv-28 portal · mv-29 destrucción · mv-30 colonia · mv-31 universo
    │                           mv-33 patrulla aliada
    └── models/
        ├── README-modelos-cc0.md   créditos y licencia de los modelos
        ├── piedra/  bronce/  medieval/  industrial/
        ├── moderna/ digital/ espacial/     modelos .glb por edad
        └── texturas/                       colormaps .png de los kits
```

Entrega del fuente (2026-12-20): a petición expresa del dueño se le
entrega el paquete completo **en privado, fuera del juego**. Dentro
del juego sigue sin existir botón ni generador de descarga del código
(ver mv-13 retirado): ningún jugador puede bajar el fuente.

## Reglas de oro (ámbito compartido)

Los módulos son scripts clásicos que **comparten el ámbito global**
(antes todo vivía en un solo IIFE de ~25.000 líneas; la división es
mecánica y verificada: la suma de módulos es el código original).

1. **Orden de carga = orden numérico.** No reordenar las etiquetas
   `<script>` de `index.html`.
2. **Nada de `let`/`const` de nivel superior** ni módulos ES: el código
   usa `var` y declaraciones `function`, que se comparten entre archivos.
3. **No renombrar un global sin buscar sus usos** en todos los `mv-*.js`
   (`grep -rn "nombre" assets/js/`).
4. Las funciones pueden llamarse entre archivos sin importar el orden
   (se resuelven al ejecutarse), pero el **código que corre al cargar**
   (inicializaciones sueltas) solo puede usar lo definido en archivos
   anteriores. Casi todo el arranque vive en `mv-11-inicio.js`.
5. Nombre duplicado = la última declaración pisa a las demás. Pasó con
   `routePoint` (carreteras vs. espacio) y rompía las rutas entre
   ciudades; la del espacio ahora es `spaceRoutePoint` en mv-10.

## Verificación

- Sintaxis de cada módulo: `for f in $(find assets/js -name "mv-*.js" | sort); do node --check "$f"; done`.
- Sin descarga de código (decisión del dueño, 2026-12-20): no debe
  existir botón, generador ni ZIP de respaldo del fuente en lo
  servido. Verificar con grep que no vuelve `data-download-code-zip`.
- La lógica de ciudades (identidades, lotes, edificios por era,
  calles, presupuesto LOD) se probó en Node con dobles de prueba
  antes de entregar; el juego completo se verifica con la auditoría
  de la plataforma (capturas escritorio/móvil y errores de consola).

## Cómo escalar el proyecto (2026-12-20)

El proyecto crece por **módulos numerados ramificados por sistema**,
no engordando archivos existentes. Receta para cada tipo de cambio:

### Un módulo nuevo

1. Número siguiente libre (`mv-33`, `mv-34`…) y rama según su
   dominio: `arranque/`, `nucleo/`, `interfaz/`, `mundo/`,
   `render/`, `civilizacion/` o `espacio/`. Si nace un dominio
   nuevo, se crea su carpeta y se anota en el árbol de arriba.
2. Cabecera del archivo: qué hace, de qué depende, dónde se
   engancha y qué documento lo describe. Sin `let`/`const` de
   nivel superior ni módulos ES (reglas de oro).
3. Etiqueta `<script>` en `index.html` **en orden numérico** y
   línea en el comentario-mapa del final del archivo.
4. Fila en la tabla de módulos de
   [`01-canon-y-reglas.md`](01-canon-y-reglas.md) y sección en el
   documento de su dominio. Un módulo sin documentar no se entrega.
5. Verificación de abajo antes de entregar.

### Un sistema de simulación nuevo

- Su estado vive en `guideState` (o en la entidad que le toque),
  serializable tal cual: nada de referencias circulares ni
  funciones en el guardado.
- Si el guardado cambia de forma, el módulo migra los guardados
  antiguos al cargar (como mv-26/mv-30 con la esclavitud retirada):
  nunca se rompe una partida del jugador.
- Trabajo repartido por turnos o con firma/caché (como
  `lifeTick` o los paneles con `_sig`): ningún sistema nuevo
  recorre todo el mundo en cada fotograma.
- Presupuesto visible: si dibuja, instanciado y con LOD por
  calidad; si calcula, con cadencia. El benchmark (mv-15) manda.

### Interfaz nueva

- Lo principal visible; lo secundario plegado con `data-fold`
  (mv-32, ver [`07-interfaz-y-ux.md`](07-interfaz-y-ux.md)).
- Mensajes por el carril único (`toast`/`advisorSay`/`sysBanner`),
  nunca un aviso nuevo por libre.
- Estilos en `game-ux.css` como sección numerada nueva al final,
  no repartidos por `game.css`.

### Servidor (beta, diferido)

Universos privados conectables y tiempo acelerado configurable
ya están decididos (mv-31 y
[`06-espacio-e-invasiones.md`](06-espacio-e-invasiones.md)). Hasta
la beta no se crea cuenta ni se paga nada: el cliente sigue
siendo este `index.html` y el avance se aplica al importar.
