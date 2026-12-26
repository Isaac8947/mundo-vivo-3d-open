<div align="center">

<img src="https://mundo-vivo-3d.vercel.app/assets/img/iml-games-logo.webp" alt="IML GAMES" width="180">

# Mundo Vivo 3D

### God simulator Tipo IV de **IML GAMES**

*Eres un ser Tipo IV exiliado. Caes en un universo ajeno, sobre un planeta estéril, y debes crear tu propia civilización hasta reabrir el Umbral.*

<img src="https://mundo-vivo-3d.vercel.app/assets/img/mundo-vivo-keyart-horizontal.webp" alt="Mundo Vivo 3D — key art" width="100%">

**[▶ Jugar ahora](https://mundo-vivo-3d.vercel.app)** ·
**[🎮 Jugar en patch.gg](https://patch.gg/games/imlgames/mundo-vivo-3d-open)** ·
**[📖 Licencia](#licencia)** ·
**[🙏 Créditos](CREDITOS.md)**

![Licencia](https://img.shields.io/badge/licencia-CC%20BY--NC--SA%204.0-blue)
![Plataforma](https://img.shields.io/badge/plataforma-navegador%20%2F%20m%C3%B3vil-green)
![Motor](https://img.shields.io/badge/3D-Three.js%20WebGL-orange)
![Remix](https://img.shields.io/badge/remix-bienvenido-purple)

</div>

---

## ¿Qué es Mundo Vivo 3D?

Un **god simulator** en 3D para navegador y móvil. No gobiernas un imperio ya hecho: empiezas con un planeta sin vida y lo llevas, era por era, hasta una civilización capaz de alcanzar el **Tipo IV** y reabrir el Umbral para volver a casa… o quedarte como su guardián.

El universo ya está habitado. Hay civilizaciones vecinas en distintas etapas, pero su fe no es la tuya: solo tu civilización, nacida de tu resonancia, puede abrir el camino de vuelta. **El Primero**, tu ancla viviente e inmortal, camina entre tu gente y es venerado como Rey eterno.

## ✨ Lo que puedes hacer

- 🌍 **Crear un mundo**: eleva tierra, hunde mares, abre ríos y lagos, siembra vida y elige las especies que poblarán tu planeta.
- 🏙️ **Fundar y ver crecer ciudades**: de campamento a capital planetaria, con distritos, avenidas, tráfico, puertos, aeropuertos y expansión visible del territorio.
- 👥 **Una civilización viva**: ciudadanos con familia, profesión, necesidades y memoria; naciones con líderes, banderas, elecciones, guerras y alianzas.
- 📜 **Avanzar por las eras**: Piedra → Bronce → Medieval → Industrial → Moderna → Digital → Espacial → Futurista Tipo III–IV. Cada era se construye de verdad: sin infraestructura, no hay salto tecnológico.
- 🙏 **Fe y oraciones**: tu gente te pide ayuda; cómo respondas —con cuidado o con castigo— moldea su veneración y tu poder.
- 🛡️ **Defender tu planeta**: bases militares, cazas, lanzamisiles y disuasión nuclear frente a invasiones… incluido **El Destructor**, que llega por un portal con su flota.
- 🪐 **Explorar el sistema solar**: planetas vecinos que evolucionan por su cuenta, estaciones, minería espacial y colonización cuando tu tecnología lo permita.
- 🎲 **Tres modos aislados**: **Historia** (caída al azar, exigente), **Solitario** (a tu ritmo) y **Creativo ∞** (todo desbloqueado, sin afectar a los demás modos).
- 🌐 **Multilingüe**: español, inglés, portugués y ruso.

<div align="center">
<img src="https://mundo-vivo-3d.vercel.app/assets/img/mundo-vivo-keyart-vertical.webp" alt="Mundo Vivo 3D — El Primero y el Umbral" width="320">
<img src="https://mundo-vivo-3d.vercel.app/assets/img/mundo-vivo-emblema.webp" alt="Emblema de Mundo Vivo 3D" width="320">
</div>

## ▶ Cómo jugar

1. Entra a **[mundo-vivo-3d.vercel.app](https://mundo-vivo-3d.vercel.app)** o a la versión en **[patch.gg](https://patch.gg/games/imlgames/mundo-vivo-3d-open)**. No necesitas instalar nada; funciona en el navegador del móvil o del computador.
2. Elige modo: **Historia**, **Solitario** o **Creativo ∞**.
3. Sigue el objetivo en pantalla: crea vida → funda tu primera ciudad → haz crecer tu civilización era por era.
4. Usa la barra inferior (**Explorar, Terreno, Vida, Clima, Desastres, Ciudades**) para moldear el mundo. Pellizca para acercar: de la órbita a ver a tus ciudadanos de cerca.
5. Desbloquea habilidades en **Evolución**, atiende los reportes de **Nara** y defiende tu planeta cuando lleguen visitas no deseadas.

> Consejo: la fe se gana con esfuerzo y compromiso, no solo esperando. Cuida a tu gente… o haz que te teman. Ambas rutas funcionan, con consecuencias distintas.

## 🛠️ Ejecutarlo localmente

Es un juego web estático (HTML/CSS/JavaScript + Three.js). Los modelos e imágenes viajan como archivos `.b64` para poder subirlos por la API de GitHub; restaúralos antes de servirlo:

```bash
node scripts/decode-binaries.mjs
# luego sirve la carpeta con cualquier servidor estático, por ejemplo:
npx serve .
```

Estructura principal:

| Carpeta | Contenido |
|---|---|
| `index.html` | Entrada del juego |
| `assets/js/` | Módulos por dominio: núcleo, mundo, render, civilización, espacio, interfaz |
| `assets/css/` | Estilos y UX móvil |
| `assets/img/` | Logo, emblema y key art |
| `assets/models/` | Modelos CC0 por era |
| `docs/` | Canon, arquitectura, render, mundo, civilización, espacio e interfaz |

## 🤝 Contribuir y hacer remix

¡Las mejoras de la comunidad son bienvenidas! Este repositorio existe para que el juego crezca con ayuda de todos.

- 🐛 **Reporta errores** o propón ideas abriendo un *issue* con capturas y pasos para reproducirlo.
- 🔀 **Envía pull requests** con mejoras de rendimiento, UX móvil, balance, traducción, arte o sistemas nuevos. En el mismo pull request, agrega tu crédito individual en [`CREDITOS.md`](CREDITOS.md): quién eres, qué hiciste y la fecha.
- 🎨 **Haz tu remix**: crea tu propia versión a partir de esta base, respetando la licencia de abajo.
- 📚 Antes de proponer cambios grandes, revisa `docs/` para no romper el canon del juego (un solo planeta hogar, El Primero inmortal, eras sin saltos, modos aislados).

## 🙏 Créditos y colaboradores

**Mundo Vivo 3D** es una creación original de **IML GAMES**. Cada persona que ayuda a mejorar el juego tiene su crédito individual por lo que hizo.

### Creador original

| Nombre / usuario | Qué hizo | Fecha |
|---|---|---|
| **IML GAMES** | Creador original de Mundo Vivo 3D: idea, diseño, canon, dirección y desarrollo del juego | 2026 |

### Colaboradores

| Nombre / usuario | Qué hizo | Fecha |
|---|---|---|
| _Tu nombre o usuario aquí_ | _Describe tu aporte en una línea: qué cambiaste o agregaste_ | _AAAA-MM-DD_ |

**¿Colaboraste?** Agrega tu fila en la tabla de colaboradores de [`CREDITOS.md`](CREDITOS.md) en el mismo pull request de tu mejora: tu nombre o usuario, qué hiciste y la fecha. Así tu crédito queda registrado de forma individual.

> 🏷️ Colaborar o hacer un remix no convierte a nadie en creador original del juego: **IML GAMES es el creador original** y nadie puede atribuirse su creación. No borres ni modifiques los créditos de otras personas.

## Licencia

**Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International (CC BY-NC-SA 4.0)** — ver [`LICENSE.md`](LICENSE.md).

- ✅ Puedes compartir, adaptar y mejorar el juego, incluso con remix.
- 🏷️ **Crédito obligatorio a IML GAMES como creador original.** No puedes atribuirte la creación del juego.
- 🚫 **Sin uso comercial sin autorización expresa de IML GAMES.**
- 🔁 Las obras derivadas deben compartirse bajo la **misma licencia**.
- ™️ El nombre y la marca **IML GAMES / Mundo Vivo 3D** no se transfieren con esta licencia.

---

<div align="center">

<img src="https://mundo-vivo-3d.vercel.app/assets/img/iml-games-logo.webp" alt="IML GAMES" width="120">

**Un juego de IML GAMES**

[▶ Jugar](https://mundo-vivo-3d.vercel.app) · [patch.gg](https://patch.gg/games/imlgames/mundo-vivo-3d-open)

</div>
