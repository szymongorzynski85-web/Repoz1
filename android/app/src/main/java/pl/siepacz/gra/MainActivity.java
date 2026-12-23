package pl.siepacz.gra;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.util.Log;
import android.webkit.JavascriptInterface;
import android.media.AudioManager;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import java.util.Collections;

/** Pełnoekranowa gra: uruchamia wersję wbudowaną albo nowszą, pobraną z GitHuba. */
public class MainActivity extends Activity {
    // stały adres = ten sam zapis gry w każdej wersji; plik podajemy sami, nic tu nie łączy się z siecią
    private static final String DOM = "https://gra.siepacz.invalid/";
    private static final String GITHUB = "https://raw.githubusercontent.com/szymongorzynski85-web/Repoz1/main/";
    private WebView web;
    private Aktualizator akt;
    private Aktualizator.Wersja wbudowana, wersja;
    private volatile boolean pracuje;
    private String stan = "";

    /** Wywoływane z gry (ui.js). */
    private final class Most {
        @JavascriptInterface public String wersja() { return wersja.nazwa; }
        @JavascriptInterface public void gotowe() { Log.i("Siepacz", "GOTOWE " + wersja.numer); akt.gotowe(wersja); runOnUiThread(() -> { if (stan.isEmpty()) sprawdz(); else pokaz(stan); }); }
        @JavascriptInterface public String schowek() {
            ClipData c = getSystemService(ClipboardManager.class).getPrimaryClip();
            return c == null || c.getItemCount() == 0 ? "" : String.valueOf(c.getItemAt(0).coerceToText(MainActivity.this));
        }
        @JavascriptInterface public void kopiuj(String t) { getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("Zapis gry", t)); }
        @JavascriptInterface public void wyjdz() { Log.i("Siepacz", "WYJSCIE"); runOnUiThread(MainActivity.this::finishAndRemoveTask); }
        @JavascriptInterface public void sprawdz() { runOnUiThread(MainActivity.this::sprawdz); }
        @JavascriptInterface public void zastosuj() { runOnUiThread(() -> { stan = "aktualna"; uruchom(); }); }
    }

    private void pokaz(String s) { stan = s; if (web != null) web.evaluateJavascript("typeof apka==='function'&&apka('" + s + "')", null); }

    private void sprawdz() {
        if (pracuje) return;
        pracuje = true; pokaz("sprawdzam");
        new Thread(() -> {
            String wynik;
            try {
                Aktualizator.Wersja n = akt.pobierz(wersja, p -> runOnUiThread(() -> pokaz("pobieram:" + p)));
                if (n != null) Log.i("Siepacz", "POBRANO " + n.numer);
                wynik = n == null ? "aktualna" : "nowa";
            } catch (Exception e) { Log.w("Siepacz", "aktualizacja: " + e); wynik = "blad"; }
            String w = wynik; pracuje = false; runOnUiThread(() -> { if (!isDestroyed()) pokaz(w); });
        }).start();
    }

    private void uruchom() {
        wersja = akt.wybierz(wbudowana);
        if (wersja != wbudowana) try { akt.start(wersja); } catch (IOException e) { wersja = wbudowana; }
        web.loadUrl(DOM + "?w=" + wersja.numer);
    }

    private WebResourceResponse plik(String sciezka) {
        try {
            if (!"/".equals(sciezka)) throw new IOException();
            return new WebResourceResponse("text/html", "utf-8", 200, "OK", Collections.singletonMap("Cache-Control", "no-store"),
                    wersja == wbudowana ? getAssets().open("Siepacz.html") : akt.otworz(wersja));
        } catch (IOException e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Brak", Collections.emptyMap(), new ByteArrayInputStream(new byte[0])); }
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        // podgląd z komputera tylko w wersji testowej
        WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0);
        web = new WebView(this);
        web.setBackgroundColor(0xFF050303);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setLongClickable(false);
        web.setHapticFeedbackEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true); // zapis gry
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        akt = new Aktualizator(GITHUB, new File(getFilesDir(), "gra"));
        try { wbudowana = Aktualizator.Wersja.czytaj(Aktualizator.tekst(getAssets().open("wersja.json"))); }
        catch (IOException e) { throw new IllegalStateException(e); }
        web.addJavascriptInterface(new Most(), "Apka");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return r.getUrl().toString().startsWith(DOM) ? plik(r.getUrl().getPath()) : null;
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !r.getUrl().toString().startsWith(DOM); }
            @Override public void onPageFinished(WebView v, String url) {
                v.evaluateJavascript("document.getElementById('bFs').hidden=true", null);
            }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                finish();
                startActivity(new Intent(MainActivity.this, MainActivity.class));
                return true;
            }
        });
        setContentView(web);
        uruchom();
    }

    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    /** Wstecz: zamyka okno albo otwiera pauzę; na ekranie tytułowym wychodzi z gry. */
    @Override public void onBackPressed() {
        web.evaluateJavascript("(()=>{if(mode!=='play')return 0;if(panel==='dead')return 1;"
                + "if(panel){show(null);hud(true)}else show('menu');return 1})()", r -> { if (!"1".equals(r)) finishAndRemoveTask(); });
    }

    @Override protected void onPause() {
        web.evaluateJavascript("if(mode==='play'){save();if(!panel&&P.st!=='dead')show('menu')}if(SND.sleep)SND.sleep();else if(SND.ctx)SND.ctx.suspend()", null);
        super.onPause();
        web.postDelayed(pauza, 150);
    }

    private final Runnable pauza = () -> web.onPause();

    @Override protected void onResume() {
        super.onResume();
        web.removeCallbacks(pauza);
        web.onResume();
        web.evaluateJavascript("if(typeof SND!=='undefined')SND.unlock()", null);
    }

    @Override protected void onDestroy() {
        web.removeCallbacks(pauza);
        web.destroy(); web = null;
        super.onDestroy();
    }
}
