<!-- d: analysis -->
# 4 · Analyze (17 %)

## Elegir el tipo de análisis

Las herramientas de análisis de entidades se agrupan en submódulos de `arcgis.features`, y también están todas juntas en `arcgis.features.analysis`.

| Pregunta | Herramienta | Submódulo |
|---|---|---|
| ¿Cuántos puntos hay en cada polígono? | `aggregate_points` | summarize_data |
| ¿Cuánta longitud o área (o cuántos puntos) cae dentro de cada polígono? | `summarize_within` | summarize_data |
| ¿Qué hay a menos de X distancia de cada entidad? (resumen) | `summarize_nearby` | summarize_data |
| Pasar atributos por relación espacial | `join_features` | summarize_data |
| Áreas a una distancia en línea recta | `create_buffers` | use_proximity |
| Áreas por tiempo o distancia por carretera | `create_drive_time_areas` (red, créditos) | use_proximity |
| La entidad más cercana | `find_nearest` | use_proximity |
| ¿Agrupaciones estadísticamente significativas? | `find_hot_spots` / `find_outliers` | analyze_patterns |
| Superficie de densidad | `calculate_density` | analyze_patterns |
| Predecir valores en zonas sin medidas | `interpolate_points` | analyze_patterns |
| Entidades que cumplen criterios de atributos y espaciales | `find_existing_locations` | find_locations |
| Sitios parecidos a uno de referencia | `find_similar_locations` | find_locations |
| Fusionar polígonos contiguos con el mismo valor | `dissolve_boundaries` | manage_data |
| Unir dos capas del mismo tipo | `merge_layers` | manage_data |
| Intersecar, unir o borrar dos capas | `overlay_layers` (Intersect / Union / Erase) | manage_data |
| Recortar y descargar datos | `extract_data` | manage_data |

**Ráster frente a entidades:** las superficies continuas (elevación, pendiente, NDVI) se analizan con ráster. Contar, medir distancias o unir entidades se hace con análisis de entidades.

## Ejecutar análisis

```python
from arcgis.features.use_proximity import create_buffers
import arcgis

arcgis.env.out_spatial_reference = 25829      # SR de salida
arcgis.env.analysis_extent = {...}            # extensión del análisis
arcgis.env.verbose = True                     # ver mensajes

est = create_buffers(colegios_fl, distances=[500], units="Meters", estimate=True)  # solo estima créditos
res = create_buffers(colegios_fl, distances=[500], units="Meters",
                     output_name="Colegios_500m")   # → nueva capa ALOJADA (Item)
fc  = create_buffers(colegios_fl, distances=[500])  # sin output_name → FeatureCollection en memoria
job = create_buffers(colegios_fl, distances=[500], future=True)   # asíncrono
res = job.result()
```

- **ArcGIS Online:** el análisis consume **créditos**, y `output_name` además ocupa almacenamiento.
- **Enterprise:** no hay créditos, pero el portal debe tener el análisis configurado (servidor de alojamiento).
- `context={"outSR": {...}, "extent": {...}}` permite cambiar el entorno para una sola llamada.
- `arcgis.geoanalytics` se **eliminó en la 2.4** (solo existe en la 2.3).

## Geocodificación (arcgis.geocoding)

```python
from arcgis.geocoding import geocode, reverse_geocode, batch_geocode, suggest, get_geocoders

cands = geocode("Rúa da Raíña 1, Lugo", max_locations=1, source_country="ESP")
loc = cands[0]["location"]          # {"x": lon, "y": lat}
cands[0]["score"]                   # 0–100: calidad de la coincidencia

geocode(addr, for_storage=True)     # OBLIGATORIO si guardas los resultados (en Online consume créditos)
geocode(addr, as_featureset=True)   # devuelve un FeatureSet
geocode("café", category="Coffee shop", location=[-7.56, 43.01], distance=2000)

reverse_geocode([-7.556, 43.012])   # (x, y) → dirección más cercana
res = batch_geocode(lista_direcciones)   # muchas direcciones (por lotes, MaxBatchSize; consume créditos)
s = suggest("Rúa da Ra", location=...)   # sugerencias con magicKey
geocode(s["suggestions"][0]["text"], magic_key=s["suggestions"][0]["magicKey"])
get_geocoders(gis)                  # geocodificadores de helperServices (por defecto, el primero)
```

## Geometría (arcgis.geometry)

```python
from arcgis.geometry import Point, Polyline, Polygon, Envelope, SpatialReference
pt = Point({"x": -7.556, "y": 43.012, "spatialReference": {"wkid": 4326}})   # x = LONGITUD
pl = Polyline({"paths": [[[x1, y1], [x2, y2]]], "spatialReference": {"wkid": 4326}})
pg = Polygon({"rings": [[[x1, y1], [x2, y2], [x3, y3], [x1, y1]]], "spatialReference": {"wkid": 25829}})
```

**Métodos locales del objeto** (necesitan **ArcPy o Shapely**): `pg.area`, `pl.length`, `pg.centroid`, `pg.buffer(100)`, `pg.contains(pt)`, `pt.within(pg)`, `a.intersect(b)`, `a.union(b)`, `pt.project_as(3857)`, `pg.is_valid`, `pg.JSON`, `pg.WKT`...

**Funciones del servicio de geometría** de la organización (se ejecutan en el servidor):

```python
from arcgis.geometry import project, buffer, areas_and_lengths, union, intersect, simplify
project(geometries=[pt], in_sr=4326, out_sr=3857)
```

**Filtros espaciales en consultas:**

```python
from arcgis.geometry.filters import intersects, contains, within, crosses, overlaps, touches, envelope_intersects
fl.query(where="TIPO = 'Escuela'", geometry_filter=intersects(concello_geom))
```

## Consultas a capas de entidades

```python
fs = fl.query(where="POB > 10000", out_fields="NOMBRE,POB", return_geometry=False)  # FeatureSet
sdf = fl.query(where="1=1", as_df=True)                       # SeDF directamente
n = fl.query(where="ESTADO = 'Abierta'", return_count_only=True)   # solo el número
top = fl.query(order_by_fields="POB DESC", result_record_count=5,
               return_all_records=False)                       # ¡necesario para un "top N"!
fl.query(out_fields="TIPO", return_distinct_values=True, return_geometry=False)
stats = [{"statisticType": "sum", "onStatisticField": "POB", "outStatisticFieldName": "TOTAL"}]
fl.query(out_statistics=stats, group_by_fields_for_statistics="PROVINCIA")
fl.query(out_sr=3857)                                          # reproyectar en la consulta
```

- `return_all_records=True` (valor por defecto) **pagina automáticamente** más allá de `maxRecordCount` e **ignora** `result_record_count` y `result_offset`.
- El FeatureSet resultante tiene `.features`, `.sdf`, `.spatial_reference`, `.fields` y `.to_geojson`.
- Las fechas vienen en **milisegundos desde 1970 (UTC)**. Para convertirlas: `pd.to_datetime(v, unit="ms")`.

## Spatially Enabled DataFrame (SeDF)

```python
import pandas as pd
from arcgis.features import GeoAccessor, GeoSeriesAccessor   # registran .spatial y .geom

sdf = pd.DataFrame.spatial.from_layer(fl)
sdf = pd.DataFrame.spatial.from_featureclass("C:/d/datos.gdb/viales")  # sin ArcPy: pyshp (shp) / fiona (FGDB)
sdf = pd.DataFrame.spatial.from_xy(df, "lon", "lat", sr=4326)          # x = lon, y = lat
sdf = pd.DataFrame.spatial.from_df(df, address_column="direccion")     # geocodifica

sdf.spatial.name            # columna de geometría (normalmente "SHAPE")
sdf.spatial.set_geometry("SHAPE")
sdf.spatial.sr              # referencia espacial
sdf.spatial.validate()      # ¿geometría válida y coherente?
sdf.spatial.full_extent
sdf.spatial.project(3857)   # reproyecta en el propio DataFrame

sdf["SHAPE"].geom.area      # GeoSeriesAccessor: area, length, centroid, buffer(), project_as()...

tiendas.spatial.join(distritos, how="inner", op="within")   # unión ESPACIAL
sdf.spatial.select(otra_geom_o_sdf)          # filas que intersecan
sdf.spatial.relationship(otro, op="within")  # relación espacial
sdf.spatial.overlay(otro, op="intersection") # union, erase, identity, intersection

sdf.spatial.to_featurelayer("titulo", folder="Carpeta", sanitize_columns=True)  # capa alojada
sdf.spatial.to_featureclass("C:/d/salida.shp")     # FGDB necesita ArcPy
sdf.spatial.to_featureset()
sdf.spatial.plot(map_widget=m)
```

**Preparar datos con pandas:**

- `df.dropna(subset=["lon", "lat"])`: no rellenes con 0, que pondría los puntos en (0, 0).
- `df.astype({"cod": str})` y `str.zfill(5)` para que las claves con ceros a la izquierda coincidan.
- `muni.merge(stats, left_on="INE", right_on="codigo", how="left")` hace una unión por **atributos**; `spatial.join` hace una unión **espacial**.
- `df.groupby("TIPO")["VALOR"].sum()`, `df.query("POB > 1000")`, `df.rename(columns=...)` y `df.drop(columns=...)`.
- `pd.to_datetime(...)` convierte fechas.

## Ráster básico (arcgis.raster)

```python
from arcgis.raster import ImageryLayer
from arcgis.raster.functions import ndvi, clip, hillshade, slope, aspect, stretch, colormap, apply

img = img_item.layers[0]                         # ImageryLayer
v = ndvi(img, band_indexes="5 4")                # NIR y después Rojo (Landsat 8: 5 4)
hs = hillshade(dem, azimuth=315, altitude=45)
c = clip(img, aoi_geom)
img.identify(geometry=pt)                        # valor del píxel en un punto
img.filter_by(where="CloudCover < 0.1", geometry=intersects(aoi))   # filtrar escenas
img.export_image(bbox=..., size=[800, 600], export_format="tiff", save_folder="C:/t")
```

- Las funciones ráster se aplican **al vuelo**: el servidor procesa dinámicamente y no se guarda nada.
- Para **persistir** el resultado: `.save()` o las herramientas de análisis ráster (requieren capacidades de análisis ráster y consumen créditos en Online).
- El análisis ráster intermedio o avanzado (ortomapeo, segmentación...) queda **fuera** del examen.
