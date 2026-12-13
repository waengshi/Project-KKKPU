package kz.youthera.semey;

import android.os.Bundle;
import android.view.ViewGroup;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

/**
 * На слабых телефонах Android может выгрузить из памяти движок WebView, пока приложение свёрнуто
 * или открыта тяжёлая карта. Без этой обработки приложение показывает белый экран или закрывается.
 * Здесь мы убираем «мёртвый» WebView и пересоздаём экран: сайт снова загрузится из файлов APK.
 * Файл копируется в android/ при сборке (.github/workflows/apk.yml).
 */
public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        bridge.addWebViewListener(new WebViewListener() {
            @Override
            public boolean onRenderProcessGone(WebView webView, RenderProcessGoneDetail detail) {
                try {
                    if (webView.getParent() instanceof ViewGroup) {
                        ((ViewGroup) webView.getParent()).removeView(webView);
                    }
                    webView.destroy();
                } catch (Exception ignored) {
                    // WebView уже недоступен — просто пересоздаём экран
                }
                runOnUiThread(MainActivity.this::recreate);
                return true;
            }
        });
    }
}
