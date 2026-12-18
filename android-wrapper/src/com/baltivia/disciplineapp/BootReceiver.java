package com.baltivia.disciplineapp;
import android.content.*;
public class BootReceiver extends BroadcastReceiver {
  public void onReceive(Context c, Intent i){
    SharedPreferences sp=c.getSharedPreferences("reminders",Context.MODE_PRIVATE);
    for(String s: sp.getStringSet("items",new java.util.HashSet<>())){
      String[] p=s.split("\t",4); if(p.length==4){ long at=Long.parseLong(p[1]); if(at>System.currentTimeMillis()) ReminderReceiver.schedule(c,Integer.parseInt(p[0]),p[2],p[3],at); }
    }
  }
}
