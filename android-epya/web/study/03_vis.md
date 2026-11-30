<!-- d: vis -->
# 3 · Visualization (20 %)

## Herramientas para crear web maps y web scenes

| Herramienta | Uso |
|---|---|
| **Map Viewer** | Crear y editar web maps (2D) en el navegador |
| **Scene Viewer** | Crear y editar web scenes (3D) en el navegador |
| **ArcGIS Pro** | Compartir mapas y escenas como web maps, web scenes y capas web |
| **ArcGIS API for Python** | `arcgis.map.Map` / `Scene`: crear, modificar y guardar web maps y web scenes por código |

En la **2.4** cambió el módulo de mapas:

- `arcgis.widgets.MapView` → **obsoleto**, sustituido por `Map` y `Scene`.
- `arcgis.mapping.WebMap` / `WebScene` → **obsoletos**, sustituidos por `arcgis.map.Map` / `Scene`.
- Clases de capas (`MapImageLayer`, `VectorTileLayer`, OGC...) → `arcgis.layers`.

`gis.map()` devuelve un `Map` en modo `"2D"` (por defecto) o un `Scene` con `mode="3D"`.

## El widget de mapa (Map)

```python
m = gis.map("Lugo, Spain")       # la ubicación se geocodifica
m.content.add(fl_item)            # añadir capas (Item, FeatureLayer...)
m.basemap.basemap = "dark-gray-vector"
m.basemap.basemaps                # mapas base estándar disponibles
m.basemap.basemap_gallery         # galería de mapas base de la organización
m.center = [43.01, -7.56]         # ¡[latitud, longitud]!
m.zoom = 12
m.extent                          # extensión actual
m.zoom_to_layer(fl_item)
m.legend.enabled = True           # leyenda
m.layer_list.enabled = True       # lista de capas
m.time_slider.enabled = True      # control temporal (capas con información temporal)
m.sync_navigation(m2)             # navegar dos mapas a la vez (unsync_navigation para desvincular)
m.export_to_html("C:/out/mapa.html")       # HTML independiente
url = m.print(file_format="PDF", extent=m.extent)   # servicio de impresión → URL del fichero
m.save({"title": ..., "snippet": ..., "tags": ...}) # nuevo Web Map (title, snippet y tags obligatorios)
```

**Fuera de Jupyter** (un script o una tarea programada) el widget no se dibuja. En ese caso guarda un web map (`save`), exporta a HTML (`export_to_html`) o imprime (`print`).

**Escenas:** `scene = gis.map(mode="3D")`. La cámara se controla con `scene.tilt` (inclinación) y `scene.heading` (rumbo).

## Renderers y smart mapping

```python
rm = m.content.renderer(0)                 # RendererManager de la capa 0
rm.renderer                                # renderer actual
sm = rm.smart_mapping()                    # SmartMappingManager
sm.class_breaks_renderer(break_type="color", field="DENSIDAD")   # coropletas
sm.class_breaks_renderer(break_type="size", field="POBLACION")   # símbolos graduados
m.content.popup(0)                         # PopupManager (configurar el pop-up)
```

Para tener control total, los renderers se construyen como clases de datos de `arcgis.map.renderers` (`ClassBreaksRenderer`, `UniqueValueRenderer`...). El *autocasting* avanzado queda fuera del examen.

### Qué estilo elegir

| Datos | Estilo recomendado |
|---|---|
| Una sola ubicación o tipo, sin atributo | **Simple** (un símbolo) |
| Categorías (uso del suelo, tipo de incidencia) | **Valores únicos** |
| Tasas, porcentajes, densidades | **Rupturas de clase por color** (coropletas) |
| Recuentos o cantidades absolutas | **Símbolos graduados/proporcionales** (tamaño), o normalizar antes de usar color |
| Muchos puntos superpuestos | **Mapa de calor** (o clústeres / agregación) |
| Dos atributos a la vez | Estilo base + **variables visuales** (tamaño, color, opacidad, rotación) |
| Datos temporales | **Control temporal** (time slider) |

**Métodos de clasificación:**

- **Cortes naturales (Jenks):** agrupa valores parecidos; es el habitual por defecto.
- **Cuantiles:** el mismo número de entidades en cada clase.
- **Intervalo igual:** rangos del mismo tamaño.
- **Desviación estándar:** clases según la distancia a la media.
- **Manual:** cortes a elección del usuario.

**Mapa base:** los neutros (gris claro u oscuro) realzan los datos temáticos.

## Visualizar datos no espaciales

**Si la tabla tiene coordenadas**, crea puntos (x = longitud, y = latitud):

```python
from arcgis.features import GeoAccessor, GeoSeriesAccessor
sdf = pd.DataFrame.spatial.from_xy(df, x_column="lon", y_column="lat", sr=4326)
```

**Si tiene direcciones**, geocodifícalas (en Online consume créditos):

```python
sdf = pd.DataFrame.spatial.from_df(df, address_column="direccion")
# o: geocoding.batch_geocode(lista_direcciones)
```

**Si tiene un código geográfico** (código INE, código postal...), únela a una capa de límites:

```python
muni = pd.DataFrame.spatial.from_layer(limites_fl)
mapa = muni.merge(stats_df, left_on="INE", right_on="codigo", how="left")
mapa.spatial.plot(map_widget=m)    # dibujar un SeDF en el widget
```

**Si no tiene ningún componente geográfico**, usa gráficos con pandas o matplotlib:

```python
df = item.usage(date_range="60D", as_df=True)
df.plot()                          # serie temporal de vistas
df.groupby("TIPO").size().plot.bar()
```

**Tablas en web maps:** `m.content.add(tabla)` la añade como **tabla independiente** y aparece en `m.content.tables`.

## Escenas y capas 3D

| Tipo de capa de escena | Datos |
|---|---|
| **3D object** | Modelos 3D (edificios texturizados, mobiliario urbano) |
| **Integrated mesh** | Malla fotorrealista continua (fotogrametría de dron o avión) |
| **Point cloud** | LiDAR |
| **Building** | Modelos BIM (disciplinas y plantas) |
| **Point** | Puntos 3D (por ejemplo, árboles) |
| **Voxel** | Datos volumétricos (subsuelo, atmósfera) |

- Un **scene layer package (.slpk)** se sube y se publica como capa de escena alojada.
- El elemento **Web Scene** guarda la escena 3D (capas, mapa base, superficie de elevación y cámara).
