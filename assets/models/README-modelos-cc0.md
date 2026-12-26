# Modelos open source por edad — créditos y licencia

Las edificaciones de cada edad combinan la arquitectura procedural propia
de Mundo Vivo 3D con **piezas seleccionadas de modelos open source CC0 de
Kenney** (https://kenney.nl/assets), optimizadas e instanciadas para el
celular: no cada edificio es un modelo independiente de alto coste.

**Licencia: CC0 1.0 Universal (dominio público).** Uso libre, también
comercial, sin atribución obligatoria. Aun así, aquí quedan los créditos:
gracias, Kenney.

## Piezas incluidas

| Edad | Archivo en el juego | Modelo original | Kit Kenney |
|---|---|---|---|
| Piedra | piedra-tienda.glb | tent_detailedOpen | Nature Kit |
| Piedra | piedra-tienda-pequena.glb | tent_smallOpen | Nature Kit |
| Piedra | piedra-fogata.glb | campfire_stones | Nature Kit |
| Piedra | piedra-refugio.glb | structure-canvas | Survival Kit |
| Bronce | bronce-casa.glb | building-sample-house-a | Modular Buildings |
| Bronce | bronce-mercado.glb | stall | Fantasy Town Kit |
| Bronce | bronce-molino-agua.glb | watermill | Fantasy Town Kit |
| Bronce | bronce-obelisco.glb | statue_obelisk | Nature Kit |
| Bronce | bronce-fragua.glb | workbench-anvil | Survival Kit |
| Medieval | medieval-torre.glb | tower-square | Castle Kit |
| Medieval | medieval-muralla.glb | wall | Castle Kit |
| Medieval | medieval-molino.glb | windmill | Fantasy Town Kit |
| Medieval | medieval-mercado.glb | stall-red | Fantasy Town Kit |
| Medieval | medieval-fuente.glb | fountain-square | Fantasy Town Kit |
| Industrial | industrial-fabrica-a.glb | building-h | City Kit (Industrial) |
| Industrial | industrial-fabrica-b.glb | building-i | City Kit (Industrial) |
| Industrial | industrial-chimenea.glb | chimney-large | City Kit (Industrial) |
| Industrial | industrial-deposito.glb | water-tower | City Kit (Industrial) |
| Industrial | industrial-locomotora.glb | train-locomotive-a | Train Kit |
| Moderna | moderna-casa.glb | building-type-h | City Kit (Suburban) |
| Moderna | moderna-oficinas-a.glb | low-detail-building-a | City Kit (Commercial) |
| Moderna | moderna-oficinas-b.glb | low-detail-building-j | City Kit (Commercial) |
| Moderna | moderna-torre.glb | building-sample-tower-a | Modular Buildings |
| Digital | digital-rascacielos.glb | building-skyscraper-e | City Kit (Commercial) |
| Digital | digital-antena.glb | satelliteDish_detailed | Space Kit |
| Digital | digital-generador.glb | machine_generator | Space Kit |
| Espacial | espacial-hangar.glb | hangar_roundGlass | Space Kit |
| Espacial | espacial-habitat.glb | structure_detailed | Space Kit |

Los `colormap-*.png` son el mapa de color compartido de cada kit,
extraído una sola vez en vez de repetido dentro de cada GLB.

## Optimización aplicada

- Textura compartida por kit (fuera de cada GLB): menos peso y memoria.
- Geometría normalizada (base en el suelo, centrada) y dibujada con
  `InstancedMesh`: una llamada de dibujo por pieza, con el LOD
  procedural mandando de lejos.
- Si un modelo no carga (sin red), el edificio procedural de su edad
  ocupa su sitio: el juego nunca se rompe por un modelo.
