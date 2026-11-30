package app.epya.estudio;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * Contenedor nativo de la app de estudio EPYA 2026.
 * Toda la app es una página HTML local (assets/index.html), sin conexión a internet.
 * El progreso se guarda en SharedPreferences a través del puente JavaScript "AndroidStore".
 */
public class MainActivity extends Activity {

    private static final int REQ_EXPORT = 41;
    private static final int REQ_IMPORT = 42;
    private static final int COLOR_DARK = 0xFF152131;
    private static final int COLOR_LIGHT = 0xFFE8EEF6;

    private WebView web;
    private FrameLayout root;
    private SharedPreferences prefs;
    private String pendingExport;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        prefs = getSharedPreferences("epya2026", MODE_PRIVATE);

        root = new FrameLayout(this);
        root.setBackgroundColor(COLOR_DARK);
        web = new WebView(this);
        web.setBackgroundColor(0xFF0F1722);
        root.addView(web, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(root);
        setupSystemBars();

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);      // los assets (file:///android_asset) siguen accesibles
        s.setAllowContentAccess(false);
        s.setTextZoom(100);               // el tamaño de letra se ajusta dentro de la app
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if ("file".equals(u.getScheme())) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, u));
                } catch (Exception ignored) {
                    // sin navegador: se ignora el enlace
                }
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(), "AndroidStore");
        web.loadUrl("file:///android_asset/index.html");
    }

    /** Barras del sistema: de borde a borde con relleno propio, para que nada quede debajo. */
    private void setupSystemBars() {
        Window w = getWindow();
        if (Build.VERSION.SDK_INT >= 30) {
            w.setDecorFitsSystemWindows(false);
            w.setStatusBarColor(0x00000000);
            w.setNavigationBarColor(0x00000000);
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                Insets b = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(b.left, b.top, b.right, b.bottom);
                return WindowInsets.CONSUMED;
            });
        } else {
            w.setStatusBarColor(COLOR_DARK);
            w.setNavigationBarColor(COLOR_DARK);
        }
    }

    /** Ajusta el color de fondo de las barras y de sus iconos al tema (claro/oscuro) de la app. */
    @SuppressWarnings("deprecation")
    private void applyTheme(boolean light) {
        int color = light ? COLOR_LIGHT : COLOR_DARK;
        root.setBackgroundColor(color);
        Window w = getWindow();
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = w.getInsetsController();
            if (c != null) {
                int mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                        | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                c.setSystemBarsAppearance(light ? mask : 0, mask);
            }
        } else {
            w.setStatusBarColor(color);
            w.setNavigationBarColor(color);
            if (Build.VERSION.SDK_INT >= 23) {
                View d = w.getDecorView();
                int flags = d.getSystemUiVisibility();
                flags = light ? (flags | View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR)
                              : (flags & ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
                d.setSystemUiVisibility(flags);
            }
        }
    }

    /** Puente con la página: almacenamiento, exportar/importar progreso y tema. */
    private class Bridge {
        @JavascriptInterface
        public String get(String key) {
            return prefs.getString(key, null);
        }

        @JavascriptInterface
        public void set(String key, String value) {
            prefs.edit().putString(key, value).apply();
        }

        @JavascriptInterface
        public void share(String data, String fileName) {
            runOnUiThread(() -> {
                pendingExport = data;
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("application/json");
                i.putExtra(Intent.EXTRA_TITLE, fileName);
                try {
                    startActivityForResult(i, REQ_EXPORT);
                } catch (Exception e) {
                    shareAsText(data);
                }
            });
        }

        @JavascriptInterface
        public void openImport() {
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                try {
                    startActivityForResult(i, REQ_IMPORT);
                } catch (Exception e) {
                    toast("No hay ningún selector de archivos disponible");
                }
            });
        }

        @JavascriptInterface
        public void setLight(boolean light) {
            runOnUiThread(() -> applyTheme(light));
        }
    }

    private void shareAsText(String data) {
        Intent send = new Intent(Intent.ACTION_SEND);
        send.setType("text/plain");
        send.putExtra(Intent.EXTRA_TEXT, data);
        startActivity(Intent.createChooser(send, "Exportar progreso"));
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (resultCode != RESULT_OK || data == null || data.getData() == null) return;
        Uri uri = data.getData();
        if (requestCode == REQ_EXPORT && pendingExport != null) {
            try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
                out.write(pendingExport.getBytes(StandardCharsets.UTF_8));
                toast("Progreso guardado");
            } catch (Exception e) {
                toast("No se pudo guardar: " + e.getMessage());
            }
            pendingExport = null;
        } else if (requestCode == REQ_IMPORT) {
            try (InputStream in = getContentResolver().openInputStream(uri)) {
                ByteArrayOutputStream buf = new ByteArrayOutputStream();
                byte[] b = new byte[8192];
                int n;
                while ((n = in.read(b)) > 0) buf.write(b, 0, n);
                String text = buf.toString("UTF-8");
                web.evaluateJavascript("window.onImportedText && window.onImportedText("
                        + JSONObject.quote(text) + ")", null);
            } catch (Exception e) {
                toast("No se pudo leer el archivo: " + e.getMessage());
            }
        }
    }

    private void toast(String msg) {
        Toast.makeText(this, msg, Toast.LENGTH_SHORT).show();
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        // La página decide: si puede volver atrás devuelve 1; si ya está en Inicio, se cierra la app.
        web.evaluateJavascript("(window.appBack && window.appBack()) ? 1 : 0", value -> {
            if (!"1".equals(value)) finish();
        });
    }

    @Override
    protected void onPause() {
        web.evaluateJavascript("try{save(true)}catch(e){}", null);
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            root.removeView(web);
            web.destroy();
        }
        super.onDestroy();
    }
}
