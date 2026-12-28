package com.joetech.repair;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.ParcelFileDescriptor;
import android.print.PageRange;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;

import androidx.core.content.FileProvider;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.webkit.WebViewAssetLoader;

import java.io.File;
import java.util.ArrayList;
import java.util.List;

/** ملفات التطبيق كلها جوه الـ APK، وبتتفتح من عنوان محلي آمن. أي رابط بره بيتفتح في تطبيقه. */
public class MainActivity extends Activity {
    private static final String HOST = WebViewAssetLoader.DEFAULT_DOMAIN;
    private static final String HOME = "https://" + HOST + "/index.html";
    private static final int PICK = 1;

    private WebView web;
    private ValueCallback<Uri[]> waiting;
    private Uri shot;
    private File shotFile;

    @Override
    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView()).setAppearanceLightStatusBars(false);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(10, 80, 220));
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(10, 80, 220));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        // نبعد عن الساعة وشريط التنقل والكيبورد
        ViewCompat.setOnApplyWindowInsetsListener(root, (v, all) -> {
            Insets i = all.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime());
            v.setPadding(i.left, i.top, i.right, i.bottom);
            return WindowInsetsCompat.CONSUMED;
        });

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);

        WebViewAssetLoader files = new WebViewAssetLoader.Builder()
                .setDomain(HOST)
                .addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return files.shouldInterceptRequest(r.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri url = r.getUrl();
                if (HOST.equals(url.getHost()) && !"/privacy.html".equals(url.getPath())) return false;
                if (HOST.equals(url.getHost())) url = Uri.parse("https://youseftark2005-web.github.io/Joe-tech/privacy.html");
                openOutside(url);
                return true;
            }

            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                recreate();
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> done, FileChooserParams p) {
                return pickPhotos(done, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
            }
        });
        web.addJavascriptInterface(new Printer(), "AndroidPrint");
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::goBack);
        }
        if (state == null || web.restoreState(state) == null) web.loadUrl(HOME);
    }

    private void openOutside(Uri url) {
        String scheme = String.valueOf(url.getScheme());
        if (!scheme.equals("https") && !scheme.equals("http") && !scheme.equals("tel")) return;
        try {
            startActivity(new Intent(scheme.equals("tel") ? Intent.ACTION_DIAL : Intent.ACTION_VIEW, url));
        } catch (ActivityNotFoundException e) {
            // مفيش تطبيق يفتح الرابط
        }
    }

    private boolean pickPhotos(ValueCallback<Uri[]> done, boolean many) {
        if (waiting != null) waiting.onReceiveValue(null);
        waiting = done;
        Intent gallery = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE)
                .setType("image/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE, many);
        Intent menu = Intent.createChooser(gallery, "اختار صورة");
        shot = null;
        Intent camera = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
        File dir = new File(getCacheDir(), "shots");
        if (camera.resolveActivity(getPackageManager()) != null && (dir.isDirectory() || dir.mkdirs())) {
            File[] old = dir.listFiles();
            if (old != null) for (File f : old) if (f.lastModified() < System.currentTimeMillis() - 3600000L) f.delete();
            shotFile = new File(dir, System.currentTimeMillis() + ".jpg");
            shot = FileProvider.getUriForFile(this, getPackageName() + ".files", shotFile);
            camera.putExtra(MediaStore.EXTRA_OUTPUT, shot);
            camera.setClipData(ClipData.newRawUri("", shot));
            camera.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            menu.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{camera});
        }
        try {
            startActivityForResult(menu, PICK);
        } catch (ActivityNotFoundException e) {
            waiting = null;
            return false;
        }
        return true;
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code != PICK || waiting == null) return;
        List<Uri> got = new ArrayList<>();
        if (result == RESULT_OK) {
            if (data != null && data.getClipData() != null) {
                for (int i = 0; i < data.getClipData().getItemCount(); i++) got.add(data.getClipData().getItemAt(i).getUri());
            } else if (data != null && data.getData() != null) {
                got.add(data.getData());
            }
            if (got.isEmpty() && shot != null && shotFile.length() > 0) got.add(shot);
        }
        waiting.onReceiveValue(got.isEmpty() ? null : got.toArray(new Uri[0]));
        waiting = null;
    }

    /** window.print مش موجودة جوه التطبيقات، فبنستخدم طباعة أندرويد. */
    private class Printer {
        @JavascriptInterface
        public void print(String title) {
            runOnUiThread(() -> {
                PrintDocumentAdapter page = web.createPrintDocumentAdapter(title);
                PrintDocumentAdapter wrapped = new PrintDocumentAdapter() {
                    @Override public void onStart() { page.onStart(); }
                    @Override public void onLayout(PrintAttributes a, PrintAttributes b, CancellationSignal c, LayoutResultCallback d, Bundle e) { page.onLayout(a, b, c, d, e); }
                    @Override public void onWrite(PageRange[] a, ParcelFileDescriptor b, CancellationSignal c, WriteResultCallback d) { page.onWrite(a, b, c, d); }
                    @Override public void onFinish() {
                        page.onFinish();
                        web.evaluateJavascript("dispatchEvent(new Event('afterprint'))", null);
                    }
                };
                getSystemService(PrintManager.class).print(title, wrapped,
                        new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build());
            });
        }
    }

    private void goBack() {
        web.evaluateJavascript("Boolean(window.androidBack && androidBack())", used -> {
            if (!"true".equals(used)) moveTaskToBack(true);
        });
    }

    @Override
    @SuppressLint("GestureBackNavigation")
    public void onBackPressed() {
        goBack();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onPause() {
        super.onPause();
        web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        ((FrameLayout) web.getParent()).removeView(web);
        web.destroy();
        super.onDestroy();
    }
}
