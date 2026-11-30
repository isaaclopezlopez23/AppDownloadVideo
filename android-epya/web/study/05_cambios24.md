<!-- d: exam -->
# Cambios de la 2.4 (chuleta)

## Por qué importan

El examen se basa en la **2.4.2**. Mucho material de estudio, ejemplos de foros y scripts antiguos usan la 2.1–2.3, así que este tema resume las diferencias que más suelen salir en preguntas tipo "*in version 2.4.x, which...*".

| Antes (≤ 2.3) | Ahora (2.4.x) |
|---|---|
| `from arcgis.mapping import WebMap` | `from arcgis.map import Map` |
| `WebScene` | `arcgis.map.Scene` |
| `arcgis.widgets.MapView` (widget) | `Map` / `Scene` (el mismo objeto es widget y web map) |
| `arcgis.mapping.MapImageLayer`, `VectorTileLayer`, OGC... | `arcgis.layers.*` |
| — | `arcgis.layers.Service(url_or_item)`: devuelve la clase adecuada |
| `gis.content.add(props, data=...)` | `gis.content.folders.get(...).add(props, file=...).result()` |
| `item.share(everyone=..., org=..., groups=...)` | `item.sharing.sharing_level = ...` / `item.sharing.groups.add(g)` |
| `arcgis.geoanalytics` | Eliminado en la 2.4 |

## Map: equivalencias de métodos

| WebMap / MapView | Map (2.4) |
|---|---|
| `add_layer()` / `add_table()` | `m.content.add()` |
| `remove_layer(i)` | `m.content.remove(i)` |
| `clear_graphics()` / `remove_layers()` | `m.content.remove_all()` |
| `layers` / `tables` | `m.content.layers` / `m.content.tables` |
| `get_layer()` | `m.content.layers[i]` |
| `basemap` | `m.basemap.basemap` |
| `basemaps` / `gallery_basemaps` | `m.basemap.basemaps` / `m.basemap.basemap_gallery` |
| `configure_pop_ups()` | `m.content.popup(i)` |
| `update_drawing_info()` | `m.content.update_layer(...)` |
| `move_to_basemap()` | `m.content.move_to_basemap(i)` |
| `legend = True` | `m.legend.enabled = True` |
| `time_slider` / `set_time_extent()` | `m.time_slider.enabled = True` / `m.time_slider.time_extent()` |
| `mode = "3D"` | `gis.map(mode="3D")` → `Scene` |
| `heading`, `tilt` | `scene.heading`, `scene.tilt` |
| `zoom_to_layer()`, `sync_navigation()`, `export_to_html()`, `print()`, `save()`, `update()` | Igual en `Map` |
| `bookmarks` | `m.bookmarks.list` |
| `forms` | `m.content.form()` |
| `offline_areas` | `m.offline_areas` |

## Contenido y uso compartido

```python
# Añadir (2.4)
folder = gis.content.folders.get()          # raíz (o .get("Nombre"))
item = folder.add(item_properties=props, file="datos.csv").result()   # Future → .result()

# ItemProperties / ItemTypeEnum
from arcgis.gis import ItemProperties, ItemTypeEnum
props = ItemProperties(title="X", item_type=ItemTypeEnum.CSV, tags=["a"])

# Compartir (2.3+)
item.sharing.sharing_level = SharingLevel.ORG      # PRIVATE | ORG | EVERYONE
item.sharing.groups.add(group=g); item.sharing.groups.remove(group=g)
```

**Otras novedades de la 2.4:**

- `Item.remap_data()`: reasigna ids o URLs dentro de los datos de un elemento.
- `create_view()` usa por defecto `preserve_layer_ids=True`.
- `FeatureLayer.append()` admite `layer_mappings`.
- `overwrite()` ya no comprueba el tamaño del fichero, así que admite ficheros grandes.
- Nuevo `ClassificationManager` (clasificación de elementos) en `arcgis.gis.admin`.
- La 2.4.2 actualiza Python a la 3.13.
