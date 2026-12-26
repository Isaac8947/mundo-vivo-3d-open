# Mundo, vida individual y fauna

Personas con historia, ríos y biomas, fauna y oficios pixel: el planeta vivo por dentro.

> Índice general: [`../README-arquitectura.md`](../README-arquitectura.md) · Un juego de **IML GAMES**.

## Vida individual: personas con historia (mv-14)

Cada habitante visible es un individuo, no un adorno caminando:

- **Identidad**: nombre y apellido familiar, sexo, edad y etapa de vida,
  nación, residencia, estado civil, hijos, salud, felicidad, riqueza,
  educación, reputación y profesión con habilidad y empleo.
- **Personalidad y apariencia heredables**: trabajador, sociable, tímido,
  ambicioso, agresivo, generoso, curioso y paciente; ojos, cabello, piel,
  rostro, estatura y complexión se heredan con variación. Dos agricultores
  no deciden igual.
- **Utility AI** (`lifeUtilityScores`/`lifeApplyDecision`): en cada decisión
  compiten hambre, sed, descanso, salud, seguridad, familia, amistad, amor,
  aprendizaje, diversión, migración y trabajo. El inspector muestra la
  acción elegida, su puntaje, el motivo y las alternativas.
- **Familias reales**: relaciones con afinidad/confianza/romance, cortejo,
  matrimonio, hijos con padres registrados, crianza, escuela, juego,
  viudez, herencia de riqueza/hogar/negocio y ancestros recordados.
  Los negocios familiares (`familyBusiness`) pasan de generación en
  generación y crecen con el trabajo de la casa.
- **Profesiones con producción**: agricultor, comerciante, constructor,
  minero, herrero, soldado/militar, médico, maestro y el resto producen
  comida, comercio, infraestructura, tecnología, salud, seguridad y
  educación reales en su ciudad (`lifeCivilizationEffects`).
- **La nación prospera desde su gente**: `lifeNationSummary` alimenta la
  prosperidad en `nationTick` (mv-05) y el panel de Naciones muestra
  familias, salud, felicidad, educación, empleo, riqueza, negocios y
  ancianos, con las casas de familia más notables.
- **Historia sin observar**: `lifeAdvanceBackground` (mv-10) envejece,
  casa, hace nacer, mata y convierte a los muertos en ancestros con
  descendientes que heredan apellido, hogar, negocio y memoria. Nada se
  resetea como personaje decorativo.
- **Rendimiento**: datos separados del modelo 3D; `lifeTick` actualiza por
  turnos (42 personas por tanda) y las relaciones cercanas se evalúan en
  esa tanda, no cada fotograma. Los enlaces guardan IDs, sin referencias
  circulares, para guardar/importar la partida tal cual.

## Ríos, biomas completos y fauna pixel (mv-22, 2026-12-20)

- **Agua dulce por cuencas**: priority-flood desde el océano rellena
  depresiones (lagos), cada celda drena a su vecina más baja del
  relieve rellenado y acumula la lluvia de su cuenca (humedad ×
  lluvias, menos en frío y en desierto caliente). Umbrales relativos
  al tamaño continental: arroyo, río y río grande; desembocadura =
  delta. Recálculo solo cuando cambia la firma muestreada del
  relieve/mar/lluvias, nunca por fotograma. La ribera sube humedad y
  fertilidad (máximos idempotentes) y verdea en textura y árboles;
  el cauce se pinta sobre el mapa político y con canal propio en la
  textura (mv-04) para no borrarse al zoom. Los ríos grandes reciben
  nombre determinista por semilla y el inspector lo muestra.
- **Biomas completos**: `biomeIdAt` es el único clasificador
  (temperatura, humedad, altura, costa, agua dulce, cultivo, lava):
  océano, someras, arrecife, mar helado, río, lago, delta, playa,
  manglar, pantano, selva, bosque de niebla, bosque, taiga, pradera,
  estepa, sabana, matorral, desierto, tundra, cordillera, cumbre,
  lava, cultivo y ribera. Lo usan textura, inspector, árboles,
  creación de fauna y el panel Evolución (porcentaje por bioma).
- **Fauna pixel**: 33 especies concretas sobre las familias de
  simulación (`herb/pred/bird/fish` intactas para evolución y
  guardados; la especie vive en `a.species` y viaja en el JSON).
  Cada una declara biomas, temperatura, tamaño, velocidad,
  domesticable y producto (huevos, leche, lana, transporte…).
  `spawnFaunaGroup` crea el grupo del bioma tocado; las crías
  heredan especie y la pareja se busca primero de la misma especie.
  Sprites pixel-art 28×20 dibujados por código, `NearestFilter`,
  una lámina instanciada por especie (mv-06/mv-08), tamaños reales
  junto a la ciudad: gallina diminuta, vaca grande, ballena gigante.
  Gallina y pingüino viven en el suelo; pato/ganso/cisne vuelven al
  agua dulce; beber prefiere río/lago sobre la costa; el depredador
  evita búfalos y prefiere conejos y gallinas; domesticar exige
  especie domesticable y anuncia su producto.
- **Tú creas ríos y lagos, tú eliges la especie** (2026-12-20):
  `Crear río`/`Crear lago`/`Secar cauce` (Terreno, mv-06; despiertan
  al moldear una vez, como Suavizar) pintan la capa `manualWater`
  (1=río, 2=lago) con pincel acotado (río 0,32×, lago 0,85× del
  pincel efectivo), cauce que se talla sin bajar del nivel del mar
  y ribera húmeda/fértil inmediata. `mergeManualWater` la fusiona
  en cada `computeRivers`: cauce visible, delta si toca costa,
  ribera y nombre propio por tramo continuo (Río/Lago …), así el
  inspector, el bioma, la textura y `nearFreshWater` la tratan como
  agua dulce de verdad. Secar solo quita tu agua; la natural vuelve
  si el relieve la manda. Se guarda escasa (`manualWaterSnapshot`,
  pares celda/valor) en `captureWorldState`/`restoreWorldState`
  (mv-10), se limpia en `generateWorld` (mv-04) y en
  `freshWorldArrays`. Los peces viven en río/lago: `isFreshWaterAt`
  (sin recálculo por llamada) entra en `habitatOk` y `moveAgent`
  (mv-05). Al `Crear animales`, el selector del dock
  (`#speciesPicker`, grupos Granja y corral/Aves/Salvajes/Agua con
  miniatura pixel) fija `chosenSpeciesId`: nace esa especie exacta
  (`spawnChosenSpecies`, tamaño corregido) o, en Automática, el
  grupo del bioma de siempre. Fuera de hábitat nace igual con aviso
  en el toast; pez en tierra seca o herbívoro/depredador en el mar
  se reembolsa con explicación.

## Personas y criaturas pixel por oficio (mv-23, 2026-12-20)

Pedido del dueño: los humanos y las criaturas también en estilo
pixel, como los animales, y cada profesión —ladrones, médicos,
bomberos, etc.— un poquito mejor y reconocible.

- **Tres capas pixel 20×30** por ser, instanciadas como la fauna
  (`NearestFilter`, mv-06 crea piezas/materiales, mv-08 coloca):
  rasgos de criatura teñidos con el acento del diseño (pelo,
  orejas, cresta, alas, cola, antenas, aletas, corona de cristal,
  antena robot), cuerpo de su forma teñido con su piel (humanoide,
  alienígena, reptiliano, aviar, insectoide, cristalino, acuático,
  robótico) y uniforme con herramienta de su oficio en color
  propio con un toque del color de su nación. Niños con ropa y
  mochila, ancianos con chal y bastón, El Primero con corona y
  capa sobre el oficio de su arquetipo. En LOD 2 caen los rasgos
  y quedan cuerpo y uniforme; la silueta antigua queda de respaldo
  si el módulo no carga.
- **Cada oficio se lee de una mirada**: médico de bata blanca con
  cruz roja y estetoscopio, bombero de casco rojo con franjas y
  hacha, policía azul con placa y porra, ladrón de capucha y
  antifaz con saco de botín, agricultor de paja con azada, minero
  con lámpara y pico, sabio de sombrero puntiagudo y barba, y así
  los 21 oficios más habitante e infante. Catálogo con conteo vivo
  en Evolución (`#personasPixel`): formas de criatura y oficios.
- **El ladrón es un oficio real** (mv-03/mv-05/mv-14): nace donde
  hay ciudad y riqueza que robar (la comisaría lo frena), prefiere
  la noche, acecha a comerciantes y ricos, roba riqueza y
  provisiones de verdad, se esconde de la policía y si lo atrapan
  paga multa al tesoro y pierde reputación. La policía lo persigue;
  una ciudad con más ladrones que policías pierde reservas,
  felicidad y estabilidad, y Nara lo cuenta en Seguridad (mv-02).
