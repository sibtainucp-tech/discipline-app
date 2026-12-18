package com.baltivia.disciplineapp;
import android.app.Activity;
import android.app.AlertDialog;
import android.os.*;
import android.webkit.*;
import android.Manifest;
import android.content.pm.PackageManager;
import android.app.DownloadManager;
import android.content.*;
import android.net.Uri;
import android.os.Environment;
public class MainActivity extends Activity {
  public class Bridge {
    @JavascriptInterface public void notify(String title,String body){ ReminderReceiver.schedule(MainActivity.this,(int)(System.currentTimeMillis()%2000000000),title,body,System.currentTimeMillis()+500); }
    @JavascriptInterface public void schedule(int id,String title,String body,double at){ ReminderReceiver.schedule(MainActivity.this,id,title,body,(long)at); }
    @JavascriptInterface public void cancel(int id){ ReminderReceiver.cancel(MainActivity.this,id); }
    @JavascriptInterface public void downloadAndInstall(final String url){
      runOnUiThread(() -> {
        try{
          DownloadManager dm=(DownloadManager)getSystemService(DOWNLOAD_SERVICE);
          DownloadManager.Request req=new DownloadManager.Request(Uri.parse(url));
          req.setTitle("Questbound update"); req.setDescription("Downloading the latest Questbound");
          req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
          String fname="questbound-"+System.currentTimeMillis()+".apk"; req.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS,fname);
          req.setMimeType("application/vnd.android.package-archive");
          final long id=dm.enqueue(req);
          BroadcastReceiver done=new BroadcastReceiver(){
            public void onReceive(Context c,Intent i){
              if(i.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID,-1)!=id) return;
              try{ unregisterReceiver(this); }catch(Exception e){}
              Uri uri=dm.getUriForDownloadedFile(id);
              if(uri==null) return;
              Intent install=new Intent(Intent.ACTION_VIEW);
              install.setDataAndType(uri,"application/vnd.android.package-archive");
              install.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_GRANT_READ_URI_PERMISSION);
              startActivity(install);
            }
          };
          if(Build.VERSION.SDK_INT>=33) registerReceiver(done,new IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE),Context.RECEIVER_EXPORTED);
          else registerReceiver(done,new IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE));
        }catch(Exception e){
          startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(url)));
        }
      });
    }
    @JavascriptInterface public void requestPermission(){ if(Build.VERSION.SDK_INT>=33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED) requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},1); }
    @JavascriptInterface public String permissionStatus(){
      if(Build.VERSION.SDK_INT<33) return "granted";
      return checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)==PackageManager.PERMISSION_GRANTED ? "granted" : "denied";
    }
  }
  protected void onCreate(Bundle b){ super.onCreate(b);
    if(Build.VERSION.SDK_INT>=33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED) requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},1);
    WebView w=new WebView(this); setContentView(w);
    WebSettings s=w.getSettings(); s.setCacheMode(WebSettings.LOAD_NO_CACHE); w.clearCache(true); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(true); s.setDatabaseEnabled(true); s.setAllowContentAccess(true);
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
    try{ int vc=getPackageManager().getPackageInfo(getPackageName(),0).versionCode; android.content.SharedPreferences sp=getSharedPreferences("qb",MODE_PRIVATE); if(sp.getInt("vc",0)!=vc){ w.clearCache(true); sp.edit().putInt("vc",vc).apply(); } }catch(Exception e){} w.loadUrl("file:///android_asset/index.html?v="+System.currentTimeMillis());
  }
}
