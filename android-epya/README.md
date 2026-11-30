# EPYA 2026 · App de estudio (Android, sin conexión)

App para preparar el examen **ArcGIS API for Python Associate 2026 (EPYA_2026)** en tablet o móvil, sin internet.

**Descarga:** [Releases → epya](https://github.com/isaaclopezlopez23/AppDownloadVideo/releases/tag/epya). Se recompila sola cada vez que cambia `android-epya/`.

## Qué incluye

- **Temario** en español de los 4 dominios oficiales (Administration 31 %, Content Management 32 %, Visualization 20 %, Analyze 17 %), más la ficha del examen y una chuleta de los cambios de la API 2.4.
- **227 preguntas tipo test** en inglés, como el examen, con la explicación en español. Basadas en la API 2.4.2, ArcGIS Online Q3 2025 y Enterprise 11.5.
- **Práctica** por dominio y tema, con corrección inmediata: primero las no vistas, aleatorias, solo falladas o las de peor rendimiento.
- **Simulacros** de 75 preguntas en 90 minutos (o 30 en 36), con el reparto oficial por dominios, navegador de preguntas, marcas para revisar y temporizador que sigue corriendo aunque cierres la app.
- **Repaso de fallos y preguntas marcadas**, **89 tarjetas** de repaso rápido y **estadísticas** por dominio con historial de simulacros.
- Tema claro/oscuro, tamaño de letra, y exportar/importar el progreso a un fichero.

## Estructura

```
web/                  Código de la app (HTML + CSS + JS, sin dependencias)
  app.js, app.css     Interfaz
  data/q_*.js         Banco de preguntas por dominio
  study/*.md          Temario (un fichero por tema; cada "## " es una sección)
  study/flashcards.txt  Tarjetas de repaso
  build.py            Junta todo en un único index.html
app/                  Contenedor Android (WebView, Java, sin librerías externas)
  src/main/assets/index.html   Generado por web/build.py
```

Para añadir preguntas basta con editar `web/data/q_*.js`; el workflow ejecuta `build.py` antes de compilar.

## Notas

- La app no declara el permiso `INTERNET`: todo va dentro del APK.
- El progreso se guarda en la propia app y entra en la copia de seguridad de Android. Aun así, antes de reinstalar conviene usar **Progreso → Exportar progreso**.
- Firma: si el repo tiene los secretos `ANDROID_KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS` y `KEY_PASSWORD`, el APK se firma siempre con la misma clave y las versiones nuevas se instalan encima. Sin ellos, cada compilación usa una clave distinta y hay que desinstalar antes de actualizar.
