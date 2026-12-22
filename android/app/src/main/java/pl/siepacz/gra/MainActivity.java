package pl.siepacz.gra;

import android.app.Activity;
import android.content.Intent;
import android.media.AudioManager;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Pełnoekranowa gra; cała logika jest w assets/Siepacz.html. */
public class MainActivity extends Activity {
    private static final String GRA = "file:///android_asset/Siepacz.html";
    private WebView web;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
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
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return true; }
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
        web.loadUrl(GRA);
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
                + "if(panel){show(null);hud(true)}else show('menu');return 1})()", r -> { if (!"1".equals(r)) finish(); });
    }

    @Override protected void onPause() {
        web.evaluateJavascript("if(mode==='play'){save();if(!panel&&P.st!=='dead')show('menu')}if(SND.ctx)SND.ctx.suspend()", null);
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
        web.destroy();
        super.onDestroy();
    }
}
