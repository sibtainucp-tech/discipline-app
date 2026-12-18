package com.baltivia.disciplineapp;
import android.app.Activity;
import android.app.AlertDialog;
import android.os.*;
import android.webkit.*;
import android.Manifest;
import android.content.pm.PackageManager;
public class MainActivity extends Activity {
  public class Bridge {
    @JavascriptInterface public void notify(String title,String body){ ReminderReceiver.schedule(MainActivity.this,(int)(System.currentTimeMillis()%2000000000),title,body,System.currentTimeMillis()+500); }
    @JavascriptInterface public void schedule(int id,String title,String body,double at){ ReminderReceiver.schedule(MainActivity.this,id,title,body,(long)at); }
    @JavascriptInterface public void requestPermission(){ if(Build.VERSION.SDK_INT>=33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED) requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},1); }
    @JavascriptInterface public String permissionStatus(){
      if(Build.VERSION.SDK_INT<33) return "granted";
      return checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)==PackageManager.PERMISSION_GRANTED ? "granted" : "denied";
    }
  }
  protected void onCreate(Bundle b){ super.onCreate(b);
    if(Build.VERSION.SDK_INT>=33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED) requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},1);
    WebView w=new WebView(this); setContentView(w);
    WebSettings s=w.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(true); s.setDatabaseEnabled(true); s.setAllowContentAccess(true);
    w.addJavascriptInterface(new Bridge(),"AndroidBridge");
    w.setWebViewClient(new WebViewClient());
    // Without a WebChromeClient, window.prompt/confirm/alert are silently ignored.
    w.setWebChromeClient(new WebChromeClient(){
      public boolean onJsAlert(WebView v,String url,String msg,final JsResult r){
        new AlertDialog.Builder(MainActivity.this).setMessage(msg)
          .setPositiveButton("OK",(d,i)->r.confirm()).setOnCancelListener(d->r.cancel()).show();
        return true;
      }
      public boolean onJsConfirm(WebView v,String url,String msg,final JsResult r){
        new AlertDialog.Builder(MainActivity.this).setMessage(msg)
          .setPositiveButton("OK",(d,i)->r.confirm())
          .setNegativeButton("Cancel",(d,i)->r.cancel()).setOnCancelListener(d->r.cancel()).show();
        return true;
      }
      public boolean onJsPrompt(WebView v,String url,String msg,String def,final JsPromptResult r){
        final android.widget.EditText input=new android.widget.EditText(MainActivity.this);
        input.setText(def==null?"":def);
        new AlertDialog.Builder(MainActivity.this).setMessage(msg).setView(input)
          .setPositiveButton("OK",(d,i)->r.confirm(input.getText().toString()))
          .setNegativeButton("Cancel",(d,i)->r.cancel()).setOnCancelListener(d->r.cancel()).show();
        return true;
      }
    });
    w.loadUrl("file:///android_asset/index.html");
  }
}
