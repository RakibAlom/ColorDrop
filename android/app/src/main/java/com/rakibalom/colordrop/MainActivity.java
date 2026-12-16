package com.rakibalom.colordrop;

import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import androidx.activity.EdgeToEdge;
import androidx.activity.SystemBarStyle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    public static class AndroidAuthBridge {
        private final MainActivity activity;

        public AndroidAuthBridge(MainActivity activity) {
            this.activity = activity;
        }

        @JavascriptInterface
        public void openSystemBrowser(String url) {
            if (url == null || url.isEmpty()) return;
            activity.runOnUiThread(() -> {
                try {
                    Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    activity.startActivity(intent);
                } catch (Throwable ignored) {
                }
            });
        }
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        try {
            EdgeToEdge.enable(
                this,
                SystemBarStyle.dark(Color.TRANSPARENT),
                SystemBarStyle.dark(Color.TRANSPARENT)
            );
        } catch (Throwable ignored) {
        }

        try {
            if (getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().addJavascriptInterface(new AndroidAuthBridge(this), "AndroidAuthBridge");
            }
        } catch (Throwable ignored) {
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        try {
            Uri data = intent != null ? intent.getData() : null;
            if (data != null && "colordrop".equals(data.getScheme()) && getBridge() != null && getBridge().getWebView() != null) {
                final String session = data.getQueryParameter("session");
                if (session != null && !session.isEmpty()) {
                    final String safeSession = session.replaceAll("[^a-zA-Z0-9_-]", "");
                    getBridge().getWebView().post(() ->
                        getBridge().getWebView().evaluateJavascript(
                            "window.dispatchEvent(new CustomEvent('colordrop-auth-return', { detail: { session: '" + safeSession + "' } }));",
                            null
                        )
                    );
                }
            }
        } catch (Throwable ignored) {
        }
    }
}
