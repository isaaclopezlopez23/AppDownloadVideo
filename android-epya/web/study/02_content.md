<!-- d: content -->
# 2 · Content Management (32 %)

## Proceso y herramientas de gestión de contenido

**Ciclo de vida de un elemento:**

1. **Planificar:** convención de nombres, etiquetas, resumen, carpetas, grupos y categorías.
2. **Añadir:** subir ficheros (CSV, shapefile .zip, FGDB .zip, GeoJSON, Excel, .sd, .tpkx, .vtpk, .slpk...) o registrar URLs.
3. **Publicar:** crear servicios alojados a partir de esos ficheros.
4. **Compartir:** con la audiencia adecuada (grupos, organización o público).
5. **Mantener:** actualizar propiedades, sobrescribir o añadir datos, crear vistas, marcar como autorizado.
6. **Retirar:** marcar como obsoleto (`deprecated`), proteger o borrar (papelera en Online).

**Herramientas:**

| Herramienta | Cuándo |
|---|---|
| Página del elemento / My Content | Cambios puntuales e interactivos |
| ArcGIS Pro | Publicar y sobrescribir servicios desde mapas |
| ArcGIS API for Python (y ArcGIS Notebooks) | Cambios masivos, repetibles y automatizados |
| ArcGIS Assistant | Editar el JSON de elementos (herramienta web) |

Elementos sin título, etiquetas ni resumen **se indexan mal** y cuesta encontrarlos.

## Añadir contenido en la 2.4: carpetas y Folder.add()

`ContentManager.add()` está **obsoleto** desde la 2.3/2.4. Ahora se sube contenido a través de las carpetas:

```python
from arcgis.gis import ItemProperties, ItemTypeEnum

root = gis.content.folders.get()               # sin argumentos: carpeta raíz
fld = gis.content.folders.create("Puertos")    # crear una carpeta
fld = gis.content.folders.get("Puertos")       # obtener una carpeta

props = ItemProperties(title="Puertos", item_type=ItemTypeEnum.CSV,
                       tags=["puertos", "costa"], snippet="Puertos de Galicia")
# o un diccionario: {"title": ..., "type": "CSV", "tags": "...", ...}

job = fld.add(item_properties=props, file="C:/datos/puertos.csv")   # devuelve un Future
csv_item = job.result()                         # ← el Item
```

- `add()` acepta `file`, `text`, `url` o `data_url`. Si no recibe ninguno, lanza un `ValueError`.
- Elementos de texto (por ejemplo una Feature Collection o un Web Map): `{"type": "Feature Collection", "text": json_str}`.
- Mover elementos: `item.move(folder="Puertos")`, y a la raíz con `item.move(folder="/")`.

## Publicar

```python
fl_item = csv_item.publish()                    # devuelve el nuevo Item ("Feature Service")
```

| Fichero de origen | Resultado de `publish()` |
|---|---|
| CSV / Excel con coordenadas o direcciones | Capa de entidades alojada |
| CSV sin ubicación (`locationType: "none"`) | Capa alojada con **tabla** |
| Shapefile **.zip** / File Geodatabase **.zip** / GeoJSON | Capa de entidades alojada |
| Service Definition (.sd) de ArcGIS Pro | El servicio definido en el .sd |
| Tile package (.tpkx) | Capa de teselas alojada |
| Vector tile package (.vtpk) | Capa de teselas vectoriales |
| Scene layer package (.slpk) | Capa de escena alojada |
| Capa de entidades alojada + `output_type="Tiles"` | Capa de teselas alojada basada en ella |

**CSV con coordenadas o direcciones:**

```python
# Coordenadas con nombres de columna no estándar
csv_item.publish(publish_parameters={"locationType": "coordinates",
                                     "latitudeFieldName": "lat_y",
                                     "longitudeFieldName": "lon_x"})
# Direcciones: se geocodifican al publicar (en Online consume créditos)
csv_item.publish(address_fields={"Address": "calle", "City": "concello", "Postal": "cp"})
```

- El elemento de origen **sigue existiendo**. La capa alojada mantiene la relación con él (`Service2Data`), y la sobrescritura la necesita.
- `fl_item.related_items(rel_type="Service2Data", direction="forward")` devuelve el elemento de datos de origen.

**Otras formas de crear capas:**

```python
sdf.spatial.to_featurelayer("census_cities", folder="Census")   # SeDF → capa alojada
gis.content.import_data(df)     # DataFrame con direcciones → FeatureCollection en memoria
                                # SeDF → capa alojada
gis.content.is_service_name_available("inspecciones", "featureService")
svc_item = gis.content.create_service(name="inspecciones", service_type="featureService")  # servicio vacío
```

Los nombres de servicio son únicos por tipo dentro de la organización. A un servicio vacío se le añaden capas con `manager.add_to_definition({"layers": [...]})`.

## Capas de entidades: estructura y definición

```python
from arcgis.features import FeatureLayer, FeatureLayerCollection

fl  = fl_item.layers[0]          # FeatureLayer
tbl = fl_item.tables[0]          # las tablas van aparte
flc = FeatureLayerCollection.fromitem(fl_item)   # el servicio completo

fl.properties.fields             # esquema
fl.properties.capabilities       # "Query,Editing,Create,Update,Delete,Extract,Sync"
fl.properties.maxRecordCount
```

| Acción | Código |
|---|---|
| Activar edición, exportación o sincronización | `flc.manager.update_definition({"capabilities": "Query,Editing,Create,Update,Delete,Extract,Sync"})` |
| Añadir un campo | `fl.manager.add_to_definition({"fields": [{"name": "ESTADO", "type": "esriFieldTypeString", "length": 50}]})` |
| Borrar un campo | `fl.manager.delete_from_definition({"fields": [{"name": "VIEJO"}]})` |
| Vaciar la capa entera | `fl.manager.truncate()` (solo capas alojadas; muy rápido) |

- **Extract** permite que **otros** exporten la capa. El propietario y los administradores pueden exportar siempre.
- **Sync** es necesaria para trabajar sin conexión (Field Maps, áreas de mapa preplanificadas).

## Editar datos

```python
# Añadir: diccionarios con "attributes" + "geometry" (o objetos Feature)
res = fl.edit_features(adds=[{"attributes": {"NOMBRE": "Porto A"},
                              "geometry": {"x": -8.55, "y": 43.01,
                                           "spatialReference": {"wkid": 4326}}}])
# Actualizar: cada entidad lleva su OBJECTID (o GlobalID con use_global_ids=True)
fl.edit_features(updates=[{"attributes": {"OBJECTID": 7, "ESTADO": "Cerrado"}}])
# Borrar por id
fl.edit_features(deletes="4,8,15")
# Comprobar el resultado
ok = all(r["success"] for r in res["addResults"])
```

- `rollback_on_failure=True` (valor por defecto): si una edición falla, **no se aplica ninguna**.
- Para grandes volúmenes, envía **lotes** (cientos o miles de entidades) o usa `append()`.

```python
fl.calculate(where="ESTADO IS NULL",
             calc_expression={"field": "ESTADO", "value": "Pendiente"})   # o "sqlExpression"
fl.delete_features(where="ANO < 2000")
```

## Actualizar datos: overwrite, append y vistas

| Necesidad | Herramienta |
|---|---|
| Sustituir **todo** con una versión nueva del fichero | `FeatureLayerCollection.fromitem(item).manager.overwrite("ruta/roads.csv")` |
| Añadir o actualizar registros sin borrar el resto | `fl.append(...)` |
| Vaciar y recargar | `fl.manager.truncate()` y después `append()` / `edit_features()` |

**overwrite:** el fichero debe tener el **mismo nombre y esquema** que el original, y hace falta el elemento de origen.

```python
fl.append(item_id=nuevo_item.id,           # el fichero tiene que estar ya subido como elemento
          upload_format="filegdb",         # csv, shapefile, filegdb, geojson, excel, featureCollection...
          source_table_name="carreteras",  # qué tabla del FGDB o ZIP se carga
          upsert=True,                     # actualiza lo que coincida e inserta el resto
          upsert_matching_field="ID_ACTIVO",   # ¡necesita un índice ÚNICO!
          field_mappings=[{"name": "NOMBRE", "sourceName": "name"}])
```

**Vistas de capa alojada:** comparten los **mismos datos** que la capa de origen, pero tienen su propio uso compartido, filtro, campos visibles y capacidades. Solo existen para capas **alojadas**.

```python
view_item = flc.manager.create_view(name="Incidencias_Publicas")
vl = view_item.layers[0]
vl.manager.update_definition({"viewDefinitionQuery": "ESTADO = 'Abierta'"})
view_item.sharing.sharing_level = SharingLevel.EVERYONE
```

Las ediciones hechas a través de una vista editable se guardan en los datos de origen.

## Exportar, descargar, actualizar y clonar

```python
exp = fl_item.export(title="Roads_FGDB", export_format="File Geodatabase")  # crea un NUEVO elemento
exp.download(save_path="C:/temp")
exp.delete()                                  # para no gastar almacenamiento

csv_item.download(save_path="C:/temp")        # descarga el fichero original
wm_json = wm_item.get_data()                  # JSON del web map (dict)

item.update(item_properties={"title": "...", "snippet": "...", "tags": "a,b"},
            thumbnail="C:/img/thumb.png")
item.update(data=json.dumps(wm_json))          # sustituir los datos (por ejemplo, el JSON del web map)
item.usage(date_range="30D", as_df=True)       # estadísticas de uso
item.resources.add(file="config.json")         # ficheros adicionales del elemento
```

**Formatos de exportación:** Shapefile, CSV, File Geodatabase, GeoJson, Feature Collection, Excel, KML...

**Cambiar una URL de servicio en muchos web maps:**

1. Busca los Web Maps.
2. Lee el JSON de cada uno con `get_data()`.
3. Cambia la `url` en `operationalLayers` (y en `tables`).
4. Guarda con `update(data=...)`.

La 2.4 añadió además `Item.remap_data()`.

**Clonar entre organizaciones.** `clone_items` se llama sobre el **destino**:

```python
target.content.clone_items(items=[app_item], folder="Clonado",
                           copy_data=True,              # False = solo el esquema
                           search_existing_items=True)  # reutiliza clones anteriores
```

`clone_items` clona también las dependencias (aplicación → web map → capas).

## Web maps con el módulo map (2.4)

```python
from arcgis.map import Map

m = Map()                          # o gis.map("Lugo")
m.content.add(fl_item)
m.content.add(tbl)                 # tabla independiente → m.content.tables
m.basemap.basemap = "topo-vector"
wm_item = m.save({"title": "Carreteras", "snippet": "Red viaria", "tags": ["vías"]})  # nuevo elemento

m2 = Map(item=wm_item)             # abrir un web map existente
m2.content.remove(0)               # quitar la primera capa
m2.content.layers                  # capas operativas
m2.update()                        # guardar en EL MISMO elemento
```

| WebMap (≤2.3) | Map (2.4) |
|---|---|
| `wm.add_layer()` | `m.content.add()` |
| `wm.remove_layer()` | `m.content.remove(i)` |
| `wm.layers` | `m.content.layers` |
| `wm.basemap` | `m.basemap.basemap` |
| `wm.configure_pop_ups()` | `m.content.popup(i)` |
| `wm.update_drawing_info()` | `m.content.update_layer(...)` |
| `wm.save()` / `wm.update()` | `m.save()` / `m.update()` |
| `wm.offline_areas` | `m.offline_areas` |

Las clases de capa como `MapImageLayer` y `VectorTileLayer` se importan de `arcgis.layers`, y `arcgis.layers.Service(url_or_item)` devuelve la clase adecuada para cada servicio.

**Adjuntos:** `fl.attachments.get_list(oid)`, `.add(oid, ruta)`, `.download(...)` y `.delete(...)`.
