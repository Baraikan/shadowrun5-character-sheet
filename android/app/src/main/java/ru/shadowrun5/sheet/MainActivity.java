package ru.shadowrun5.sheet;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.util.Log;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Offline Android-оболочка листа. Веб-приложение не копируется в отдельную
 * реализацию: index.html, styles.css, app.js и data/catalog.js лежат в assets.
 * Страница отдаётся через перехват запросов с постоянного https-origin,
 * поэтому localStorage android WebView работает как в обычном браузере.
 */
public class MainActivity extends Activity {
    private static final String APP_HOST = "appassets.local";
    private static final String START_URL = "https://" + APP_HOST + "/index.html";
    private static final int REQ_FILE_CHOOSER = 1001;
    private static final int REQ_CREATE_DOCUMENT = 1002;

    private WebView webView;
    private ValueCallback<Uri[]> filePathCallback;
    private String pendingExportContent;
    private long lastBackPressAt = 0L;

    private static final String BACK_JS =
        "(function(){try{" +
        "var root=document.getElementById('modalRoot');" +
        "if(root && root.childElementCount>0){" +
        "var close=root.querySelector('[data-action=\"close-modal\"]');" +
        "if(close){close.click();return true;}}" +
        "if(document.body.classList.contains('nav-open')){" +
        "var toggle=document.getElementById('menuToggle');" +
        "if(toggle){toggle.click();return true;}}" +
        "return false;" +
        "}catch(e){return false;}})()";

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Локальная debug-сборка: разрешает проверку WebView через adb/DevTools.
        WebView.setWebContentsDebuggingEnabled(true);

        int bg = Color.rgb(14, 18, 21);
        getWindow().setStatusBarColor(bg);
        getWindow().setNavigationBarColor(bg);

        webView = new WebView(this);
        webView.setBackgroundColor(bg);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setBuiltInZoomControls(true);
        settings.setDisplayZoomControls(false);
        settings.setSupportZoom(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (uri == null || !APP_HOST.equals(uri.getHost())) return null;
                String path = uri.getPath();
                if (path == null || path.isEmpty() || "/".equals(path)) path = "/index.html";
                if (!path.startsWith("/")) path = "/" + path;
                String assetPath = path.substring(1);
                if ("data/catalog.js".equals(assetPath)) assetPath = "catalog.js";
                if ("data/life-modules.js".equals(assetPath)) assetPath = "life-modules.js";
                if ("data/auto-bonuses.js".equals(assetPath)) assetPath = "auto-bonuses.js";
                if ("data/gear-accessories.js".equals(assetPath)) assetPath = "gear-accessories.js";
                if ("data/reference.js".equals(assetPath)) assetPath = "reference.js";
                if (assetPath.contains("..")) return notFound();
                try {
                    InputStream stream = getAssets().open(assetPath);
                    String mime = mimeFor(assetPath);
                    Map<String, String> headers = new HashMap<String, String>();
                    headers.put("Cache-Control", "no-store");
                    if (mime.startsWith("text/") || mime.contains("javascript")
                        || mime.contains("json") || mime.contains("svg")) {
                        return new WebResourceResponse(mime, "utf-8", 200, "OK", headers, stream);
                    }
                    return new WebResourceResponse(mime, null, 200, "OK", headers, stream);
                } catch (IOException error) {
                    Log.w("SR5Assets", "Не удалось открыть asset: " + assetPath, error);
                    return notFound();
                }
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                return uri == null || !APP_HOST.equals(uri.getHost());
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                             FileChooserParams params) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                    filePathCallback = null;
                }
                filePathCallback = callback;
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[] {
                    "application/json", "text/plain", "application/octet-stream"
                });
                try {
                    startActivityForResult(Intent.createChooser(intent, "Выберите JSON-файл листа"),
                        REQ_FILE_CHOOSER);
                    return true;
                } catch (Exception error) {
                    filePathCallback = null;
                    callback.onReceiveValue(null);
                    Toast.makeText(MainActivity.this,
                        "Не удалось открыть выбор файла", Toast.LENGTH_LONG).show();
                    return false;
                }
            }
        });

        webView.addJavascriptInterface(new AndroidBridge(), "SR5Android");

        FrameLayout root = new FrameLayout(this);
        root.addView(webView, new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(root);
        webView.loadUrl(START_URL);
    }

    private static WebResourceResponse notFound() {
        return new WebResourceResponse(
            "text/plain", "utf-8", 404, "Not Found",
            new HashMap<String, String>(),
            new ByteArrayInputStream("Not found".getBytes(StandardCharsets.UTF_8)));
    }

    private static String mimeFor(String path) {
        String lower = path.toLowerCase(Locale.ROOT);
        if (lower.endsWith(".html") || lower.endsWith(".htm")) return "text/html";
        if (lower.endsWith(".css")) return "text/css";
        if (lower.endsWith(".js")) return "application/javascript";
        if (lower.endsWith(".json")) return "application/json";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".ico")) return "image/x-icon";
        return "application/octet-stream";
    }

    private void saveTextFile(String filename, String content) {
        pendingExportContent = content == null ? "" : content;
        String safeName = filename == null || filename.trim().isEmpty()
            ? "shadowrun5-sheet.json" : filename.replace('/', '_').replace('\\', '_');
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType("application/json");
        intent.putExtra(Intent.EXTRA_TITLE, safeName);
        try {
            startActivityForResult(intent, REQ_CREATE_DOCUMENT);
        } catch (Exception error) {
            pendingExportContent = null;
            Toast.makeText(this, "Не удалось открыть сохранение файла", Toast.LENGTH_LONG).show();
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_FILE_CHOOSER) {
            if (filePathCallback == null) return;
            Uri result = null;
            if (resultCode == RESULT_OK && data != null) result = data.getData();
            filePathCallback.onReceiveValue(result == null ? null : new Uri[] { result });
            filePathCallback = null;
            return;
        }
        if (requestCode == REQ_CREATE_DOCUMENT) {
            String content = pendingExportContent;
            pendingExportContent = null;
            if (resultCode != RESULT_OK || data == null || data.getData() == null || content == null) {
                return;
            }
            try (OutputStream output = getContentResolver().openOutputStream(data.getData(), "wt")) {
                if (output == null) throw new IOException("No output stream");
                output.write(content.getBytes(StandardCharsets.UTF_8));
                output.flush();
                Toast.makeText(this, "Лист экспортирован в JSON", Toast.LENGTH_SHORT).show();
            } catch (Exception error) {
                Toast.makeText(this, "Не удалось сохранить JSON-файл", Toast.LENGTH_LONG).show();
            }
        }
    }

    private void finishOrWarn() {
        long now = System.currentTimeMillis();
        if (now - lastBackPressAt < 2000L) {
            finish();
        } else {
            lastBackPressAt = now;
            Toast.makeText(this, "Нажмите «Назад» ещё раз, чтобы выйти", Toast.LENGTH_SHORT).show();
        }
    }

    @Override
    public void onBackPressed() {
        if (webView == null) {
            finishOrWarn();
            return;
        }
        webView.evaluateJavascript(BACK_JS, new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String value) {
                if ("true".equals(value)) {
                    lastBackPressAt = 0L;
                    return;
                }
                if (webView != null && webView.canGoBack()) {
                    webView.goBack();
                } else {
                    finishOrWarn();
                }
            }
        });
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.removeJavascriptInterface("SR5Android");
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    private class AndroidBridge {
        @JavascriptInterface
        public void saveTextFile(final String filename, final String content) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    MainActivity.this.saveTextFile(filename, content);
                }
            });
        }

        @JavascriptInterface
        public void printPage() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (webView == null) return;
                    try {
                        PrintManager printManager =
                            (PrintManager) getSystemService(Context.PRINT_SERVICE);
                        String jobName = getString(R.string.app_name) + " — Shadowrun 5";
                        PrintDocumentAdapter adapter = webView.createPrintDocumentAdapter(jobName);
                        printManager.print(jobName, adapter, new PrintAttributes.Builder().build());
                    } catch (Exception error) {
                        Toast.makeText(MainActivity.this,
                            "Не удалось открыть печать", Toast.LENGTH_LONG).show();
                    }
                }
            });
        }

        @JavascriptInterface
        public void openExternal(final String url) {
            if (url == null) return;
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        String target = url.trim();
                        if (!target.startsWith("https://github.com/")
                            && !target.startsWith("https://objects.githubusercontent.com/")
                            && !target.startsWith("https://release-assets.githubusercontent.com/")) {
                            Toast.makeText(MainActivity.this, "Недопустимая ссылка обновления", Toast.LENGTH_LONG).show();
                            return;
                        }
                        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(target));
                        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        startActivity(intent);
                    } catch (Exception error) {
                        Toast.makeText(MainActivity.this,
                            "Не удалось открыть ссылку на обновление", Toast.LENGTH_LONG).show();
                    }
                }
            });
        }
    }
}
