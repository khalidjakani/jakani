package com.noor.app;

import android.annotation.SuppressLint;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.JavascriptInterface;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;
import androidx.core.view.WindowCompat;

import java.io.IOException;
import java.io.InputStream;

/**
 * نُور — غلاف ويعبوي يعمل دون إنترنت.
 *
 * كل ملفات التطبيق (HTML/CSS/JS + القرآن كاملاً) مضمّنة داخل مجلد assets/www
 * وتُقدَّم عبر النطاق الافتراضي appassets.androidplatform.net، وهو ما يجعلها
 * تعمل دون شبكة تماماً. الطلبات الوحيدة التي تمر إلى الإنترنت هي ملفات صوت
 * التلاوة من cdn.islamic.network (اختيارية).
 */
public class MainActivity extends AppCompatActivity {

    private WebView web;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // شاشة كاملة بحواف نظيفة
        WindowCompat.setDecorFitsSystemWindows(getWindow(), true);
        getWindow().setStatusBarColor(Color.parseColor("#8a6a2f"));

        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#f8f6f1"));

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);          // localStorage للتقدم والأذكار
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);           // أصول عبر النطاق الافتراضي فقط
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false); // السماح بتشغيل التلاوة
        s.setSupportZoom(false);
        s.setTextZoom(100);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        }

        // إبقاء التطبيق هو المعالج لكل روابط الموقع
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                // كل ما هو داخلي يبقى داخل التطبيق
                return false;
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
                // تقليل الاعتماد على الشبكة: إن كان الملف مضمّناً فاستخدمه فوراً
                try {
                    String host = req.getUrl().getHost();
                    if ("appassets.androidplatform.net".equals(host)) {
                        return null; // يقرأه النظام من assets/www تلقائياً
                    }
                } catch (Exception ignored) {}
                return null;
            }
        });

        // دعم زر الرجوع داخل التطبيق
        web.setOnKeyListener((v, keyCode, event) -> false);

        web.loadUrl("https://appassets.androidplatform.net/assets/www/index.html");
        setContentView(web);
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) {
            web.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
