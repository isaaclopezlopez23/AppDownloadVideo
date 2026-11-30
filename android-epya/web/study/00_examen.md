<!-- d: exam -->
# El examen EPYA_2026

## Datos del examen

| Dato | Valor |
|---|---|
| Código | EPYA_2026 (ArcGIS API for Python Associate 2026) |
| Preguntas | 75, de opción múltiple |
| Tiempo | 90 minutos (unos 72 segundos por pregunta) |
| Idioma | Inglés |
| Nivel | Associate: unos 2–4 años de experiencia programando |
| Publicación | 25 de junio de 2026 |

**Versiones en las que se basa el examen.** Las preguntas siguen el comportamiento de estas versiones, no el de la última:

- ArcGIS API for Python **2.4.2** (13 de octubre de 2025)
- ArcGIS Online **Q3 2025**
- ArcGIS Enterprise **11.5** (mayo de 2025)

La 2.4 trae cambios importantes respecto a la 2.1–2.3: el nuevo módulo `arcgis.map`, `Folder.add()` e `item.sharing`. Tienes el resumen en el tema **Cambios de la 2.4**.

## Peso de cada dominio

| Dominio | Peso | Preguntas aprox. |
|---|---|---|
| 1. Administration | 31 % | ~23 |
| 2. Content Management | 32 % | ~24 |
| 3. Visualization | 20 % | ~15 |
| 4. Analyze | 17 % | ~13 |

Los simulacros de la app reparten las preguntas con estos mismos porcentajes.

### Qué mide cada dominio

**Administration**

- Identificar la configuración del portal y de la organización.
- Identificar técnicas para gestionar elementos, grupos y usuarios.
- Usar el módulo GIS para gestionar elementos, grupos y usuarios en un escenario dado.

**Content Management**

- Identificar herramientas para gestionar contenido.
- Describir el proceso de gestión de contenido.
- Usar los módulos map y features para crear y gestionar capas de web maps.
- Usar el módulo GIS para publicar y actualizar elementos según unos requisitos.

**Visualization**

- Identificar herramientas para crear y editar capas de web maps y web scenes.
- Identificar estrategias para visualizar datos no espaciales.
- Usar los módulos map y features para visualizar contenido de un mapa.

**Analyze**

- Identificar el tipo de análisis adecuado para un escenario.
- Usar los módulos geocode, geometry, features y raster para analizar datos.
- Preparar datos para el análisis con Spatially Enabled DataFrames (GeoAccessor, GeoSeriesAccessor y pandas DataFrame).

## Fuera del temario

Esri excluye expresamente estos temas, así que no pierdas tiempo con ellos:

- Configurar la colaboración distribuida.
- Módulos avanzados: `arcgis.learn`, `arcgis.network`, `arcgis.geoenrichment`, `arcgis.realtime`, `arcgis.graph`, `arcgis.schematics`, `arcgis.ai` y `arcgis.apps`.
- Programar tareas de notebooks.
- Funciones avanzadas de geometría y filtrado.
- Configurar JupyterLab, o crear entornos Conda o de notebooks.
- Clonar usuarios y grupos (clonar **elementos** con `clone_items` sí entra).
- Árboles de sintaxis abstracta.
- Bibliotecas de terceros distintas de pandas.
- Análisis ráster intermedio o avanzado (ortomapeo, segmentación...).
- ArcGIS Pro y ArcPy.
- Tareas que requieren licencia adicional: análisis de red, geoenriquecimiento y tiempo real.
- Renderizado personalizado avanzado (autocasting).

## Estrategia para el día del examen

- **Ritmo:** con 75 preguntas en 90 minutos, si una pregunta te lleva más de 2 minutos, márcala y sigue adelante.
- **Lee la última frase primero:** suele decir qué piden exactamente ("Which method...", "What is the MOST efficient...").
- **Busca palabras clave:** *most efficient*, *without downloading*, *recommended*, *deprecated*, *in 2.4.x*. Cambian la respuesta correcta.
- **Descarta lo que no existe:** muchas opciones incorrectas usan métodos inventados (`gis.content.upload()`, `m.add_widget()`...). Conocer los nombres reales es la mitad del examen.
- **Online frente a Enterprise:** `credits` solo existe en Online; `servers` y `logs` solo en Enterprise.
- **Ojo al orden de coordenadas:** en geometrías Esri x es la longitud e y la latitud.
- **Valores por defecto típicos:** `search()` devuelve 10 elementos (`max_items=10`), `users.search()` devuelve 100 (`max_users=100`) y `query()` trae todo con `return_all_records=True`.
- Antes de entregar, repasa las preguntas que marcaste.

## Cómo usar esta app

1. Lee el **Temario** de cada dominio. Cada tema tiene un botón para practicar justo después.
2. Usa **Practicar** por dominio: ves la explicación al momento y fijas conceptos.
3. Repasa tus **Fallos** hasta vaciar la lista: una pregunta sale de ahí cuando la aciertas.
4. Haz **Simulacros** completos (75 preguntas, 90 minutos) para entrenar el ritmo.
5. Las **Tarjetas** sirven para repasos rápidos de nombres de métodos y parámetros.

Esri no publica una nota de corte fija para este examen. Como referencia orientativa, intenta superar el **75–80 %** de forma constante en los simulacros antes de presentarte.

Recursos oficiales: la página del examen en Esri Academy (con su plan de aprendizaje), la documentación en developers.arcgis.com/python y el libro de Esri Press *Esri Advanced Guide to Python in ArcGIS*.
