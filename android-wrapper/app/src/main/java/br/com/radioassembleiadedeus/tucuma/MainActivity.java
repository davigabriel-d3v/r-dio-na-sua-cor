package br.com.radioassembleiadedeus.tucuma;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.content.Intent;
import android.net.Uri;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.os.Build;

public class MainActivity extends Activity {
    private WebView webView;
    private static final String SITE_URL = "https://r-dio-na-sua-cor.vercel.app/";

    public class AudioBridge {
        @JavascriptInterface public void play(String url, String title) {
            Intent intent = new Intent(MainActivity.this, BackgroundAudioService.class)
                .setAction(BackgroundAudioService.ACTION_PLAY)
                .putExtra(BackgroundAudioService.EXTRA_URL, url)
                .putExtra(BackgroundAudioService.EXTRA_TITLE, title);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) startForegroundService(intent);
            else startService(intent);
        }
        @JavascriptInterface public void pause() {
            startService(new Intent(MainActivity.this, BackgroundAudioService.class).setAction(BackgroundAudioService.ACTION_PAUSE));
        }
        @JavascriptInterface public void resume() {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) startForegroundService(new Intent(MainActivity.this, BackgroundAudioService.class).setAction(BackgroundAudioService.ACTION_RESUME));
            else startService(new Intent(MainActivity.this, BackgroundAudioService.class).setAction(BackgroundAudioService.ACTION_RESUME));
        }
        @JavascriptInterface public void stop() {
            startService(new Intent(MainActivity.this, BackgroundAudioService.class).setAction(BackgroundAudioService.ACTION_STOP));
        }
    }

    private static final String AUDIO_BRIDGE_SCRIPT =
        "(function(){if(window.__radioNativeAudioInstalled)return;window.__radioNativeAudioInstalled=true;" +
        "var proto=window.HTMLMediaElement&&HTMLMediaElement.prototype;if(!proto)return;" +
        "var originalPlay=proto.play,originalPause=proto.pause;" +
        "function custom(el){var s=el.currentSrc||el.src||'';return !!s&&s.indexOf('stm15.xcast.com.br')<0&&s.indexOf('stream.zeno.fm')<0;}" +
        "proto.play=function(){if(this.tagName==='AUDIO'&&this.id==='radio-main-audio'&&custom(this)&&window.AndroidRadioAudio){" +
        "var title='Música personalizada';try{title=localStorage.getItem('radio_current_track_title')||title;}catch(e){}" +
        "window.AndroidRadioAudio.play(this.currentSrc||this.src,title);this.__radioNativePlaying=true;" +
        "var ev;try{ev=new Event('playing');this.dispatchEvent(ev);}catch(e){}return Promise.resolve();}" +
        "return originalPlay.apply(this,arguments);};" +
        "proto.pause=function(){if(this.tagName==='AUDIO'&&this.id==='radio-main-audio'&&this.__radioNativePlaying&&window.AndroidRadioAudio){" +
        "this.__radioNativePlaying=false;window.AndroidRadioAudio.pause();var ev;try{ev=new Event('pause');this.dispatchEvent(ev);}catch(e){}return;}" +
        "return originalPause.apply(this,arguments);};" +
        "window.addEventListener('pagehide',function(){/* O serviço continua ativo ao sair da tela. */});})();";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        webView = new WebView(this);
        webView.setFitsSystemWindows(true);
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);
        webView.getSettings().setJavaScriptEnabled(true);
        webView.getSettings().setDomStorageEnabled(true);
        webView.getSettings().setDatabaseEnabled(true);
        webView.getSettings().setMediaPlaybackRequiresUserGesture(false);
        webView.getSettings().setSupportMultipleWindows(false);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true);
        webView.addJavascriptInterface(new AudioBridge(), "AndroidRadioAudio");
        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                view.evaluateJavascript(AUDIO_BRIDGE_SCRIPT, null);
            }
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String scheme = uri.getScheme() == null ? "" : uri.getScheme();
                String host = uri.getHost() == null ? "" : uri.getHost();
                if ("http".equals(scheme) || "https".equals(scheme)) {
                    if (host.equals("r-dio-na-sua-cor.vercel.app") ||
                        host.endsWith(".vercel.app") ||
                        host.equals("stream.zeno.fm")) return false;
                    try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); } catch (Exception ignored) {}
                    return true;
                }
                try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); } catch (Exception ignored) {}
                return true;
            }
        });
        setContentView(webView);
        if (savedInstanceState != null) webView.restoreState(savedInstanceState);
        else webView.loadUrl(SITE_URL);
    }

    @Override protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) webView.saveState(outState);
    }

    @Override public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }

    @Override protected void onDestroy() {
        if (webView != null) {
            webView.stopLoading();
            webView.destroy();
        }
        super.onDestroy();
    }
}