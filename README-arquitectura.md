# Mundo Vivo 3D — Documentación del proyecto

Un juego de **IML GAMES**. Este archivo es el **índice**: la
documentación vive organizada por dominio en [`docs/`](docs/),
para que el proyecto escale sin un documento monolito. Todo esto
está en la raíz del artefacto y **no se sirve** a los jugadores
(solo se sirven `index.html` y `assets/`); dentro del juego no
existe descarga del código fuente, por decisión del dueño.

## Índice por dominio

| Documento | Qué contiene |
|---|---|
| [`docs/01-canon-y-reglas.md`](docs/01-canon-y-reglas.md) | Canon vigente y reglas únicas (Destructor, semilla, El Primero, fe, cola orbital, escalera), tabla de los 33 módulos y civilizaciones previas. **Si algo contradice esto, manda esto.** |
| [`docs/02-arquitectura-y-escalabilidad.md`](docs/02-arquitectura-y-escalabilidad.md) | Estructura ramificada, orden de carga, reglas de oro del ámbito compartido, verificación y la receta para escalar: módulo nuevo, sistema nuevo, interfaz nueva, servidor en la beta. |
| [`docs/03-render-y-rendimiento.md`](docs/03-render-y-rendimiento.md) | Estilo caricaturesco propio, ciudades con identidad, LOD adaptativo, escala urbana (autos y seres 2D), instanciación, estaciones y naves mineras, benchmark. |
| [`docs/04-mundo-y-vida.md`](docs/04-mundo-y-vida.md) | Vida individual (identidad, Utility AI, familias), ríos y biomas, fauna pixel y personas por oficio. |
| [`docs/05-civilizacion-y-economia.md`](docs/05-civilizacion-y-economia.md) | Inteligencia y Sabiduría, Senda de la Vida, edades y modelos CC0, megaproyectos y defensa, oraciones, fe con esfuerzo, economía y Tienda del Umbral. |
| [`docs/06-espacio-e-invasiones.md`](docs/06-espacio-e-invasiones.md) | Invasiones y el Destructor, naves semi-realistas, portal cinematográfico, destrucción real y colonia, universo privado conectable y tiempo configurable. |
| [`docs/07-interfaz-y-ux.md`](docs/07-interfaz-y-ux.md) | UX/UI: un solo carril de mensajes e interfaz despejada y escalable (mv-32): lo principal visible, lo secundario plegado a un toque. |

## El proyecto en una mirada

```text
mundo-vivo-3d/
├── index.html                  estructura y orden de carga
├── README-arquitectura.md      este índice (raíz, no se sirve)
├── docs/                       documentación por dominio (raíz, no se sirve)
└── assets/
    ├── css/                    game.css (base) + game-ux.css (capa UX calma)
    ├── js/                     33 módulos clásicos por rama, orden numérico
    │   ├── arranque/  nucleo/  interfaz/  mundo/
    │   └── render/    civilizacion/  espacio/
    ├── img/                    logo IML GAMES y arte principal
    └── models/                 modelos GLB CC0 por edad + texturas
```

- **Canon en una frase**: exiliado Tipo IV anclado a un planeta
  desnudo de un universo ya habitado; crea su civilización,
  la defiende y la eleva al Tipo IV para reabrir el Umbral.
  El Primero es inmortal, venerado y coronado Rey eterno.
- **Regla de oro**: módulos clásicos con ámbito global, cargados
  en orden numérico; nada de `let`/`const` de nivel superior.
- **Interfaz**: pantalla despejada (mv-32). Lo secundario duerme
  plegado; un bloque nuevo se pliega con `data-fold="Título"`.
- **Servidor**: universos privados conectables y tiempo
  acelerado configurable, diferidos a la beta (mv-31).

## Verificación rápida

```bash
for f in $(find assets/js -name "mv-*.js" | sort); do node --check "$f"; done
grep -rn "data-download-code-zip" index.html assets/   # debe salir vacío
```

El juego completo se verifica con la auditoría de la plataforma
(capturas escritorio/móvil y errores de consola). Detalle en
[`docs/02-arquitectura-y-escalabilidad.md`](docs/02-arquitectura-y-escalabilidad.md).
