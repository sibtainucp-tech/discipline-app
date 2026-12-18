package com.baltivia.disciplineapp;
import android.app.Activity;
import android.os.*;
import android.webkit.*;
import android.Manifest;
import android.content.pm.PackageManager;
public class MainActivity extends Activity {
  public class Bridge {
    @JavascriptInterface public void notify(String title,String body){ ReminderReceiver.schedule(MainActivity.this,(int)(System.currentTimeMillis()%2000000000),title,body,System.currentTimeMillis()+500); }
    @JavascriptInterface public void schedule(int id,String title,String body,double at){ ReminderReceiver.schedule(MainActivity.this,id,title,body,(long)at); }
    @JavascriptInterface public void requestPermission(){ if(Build.VERSION.SDK_INT>=33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED) requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},1); }
  }
  protected void onCreate(Bundle b){ super.onCreate(b);
    if(Build.VERSION.SDK_INT>=33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED) requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},1);
    WebView w=new WebView(this); setContentView(w);
    WebSettings s=w.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(true); s.setDatabaseEnabled(true); s.setAllowContentAccess(true);
    w.addJavascriptInterface(new Bridge(),"AndroidBridge");
    w.setWebViewClient(new WebViewClient());
    w.loadUrl("file:///android_asset/index.html");
  }
}
