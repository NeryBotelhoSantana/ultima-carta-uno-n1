package br.com.nerybotelho.ultimacarta;

import android.app.Activity;
import android.content.pm.ApplicationInfo;
import android.net.Uri;
import android.os.Bundle;
import android.view.ViewGroup;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import androidx.webkit.WebViewAssetLoader;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;

public final class MainActivity extends Activity {
    private static final String GAME_HOST = "ultima-carta-uno-n1.vercel.app";
    private static final String HOME = "https://" + GAME_HOST + "/";
    private WebView webView;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout content = new FrameLayout(this);
        content.setFitsSystemWindows(true);
        WebView.setWebContentsDebuggingEnabled(
                (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0);
        webView = new WebView(this);
        webView.setBackgroundColor(android.graphics.Color.BLACK);
        content.addView(webView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(content);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setMediaPlaybackRequiresUserGesture(true);

        WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .setDomain(GAME_HOST)
                .addPathHandler("/", this::loadGameAsset)
                .build();
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                // A mesma origem permite aproveitar a API da N1 sem mudar o servidor.
                if (isGameOrigin(url) && "/api/game".equals(url.getPath())) return null;
                WebResourceResponse local = loader.shouldInterceptRequest(url);
                return local != null ? local : unavailable();
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                return !isGameOrigin(url) || !"/".equals(url.getPath());
            }
        });
        webView.setWebChromeClient(new WebChromeClient());
        webView.loadUrl(HOME);
    }

    private static boolean isGameOrigin(Uri url) {
        return "https".equals(url.getScheme()) && GAME_HOST.equals(url.getHost())
                && (url.getPort() == -1 || url.getPort() == 443);
    }

    private WebResourceResponse loadGameAsset(String path) {
        String file = path.isEmpty() ? "index.html" : path;
        String type = switch (file) {
            case "index.html" -> "text/html";
            case "style.css" -> "text/css";
            case "app.mjs", "engine.mjs" -> "text/javascript";
            case "icon.svg" -> "image/svg+xml";
            default -> null;
        };
        if (type == null) return unavailable();
        try {
            return new WebResourceResponse(type, "UTF-8", getAssets().open(file));
        } catch (IOException e) {
            return unavailable();
        }
    }

    private static WebResourceResponse unavailable() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    @Override
    protected void onPause() {
        webView.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        webView.onResume();
    }

    @Override
    protected void onDestroy() {
        ((ViewGroup) webView.getParent()).removeView(webView);
        webView.destroy();
        super.onDestroy();
    }
}
