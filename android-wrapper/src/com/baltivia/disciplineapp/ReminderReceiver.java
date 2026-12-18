package com.baltivia.disciplineapp;
import android.app.*;
import android.content.*;
import android.os.Build;
public class ReminderReceiver extends BroadcastReceiver {
  public void onReceive(Context c, Intent i) {
    NotificationManager nm=(NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE);
    if (Build.VERSION.SDK_INT>=26) nm.createNotificationChannel(new NotificationChannel("reminders","Reminders",NotificationManager.IMPORTANCE_HIGH));
    Intent open=new Intent(c,MainActivity.class); open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TOP);
    PendingIntent pi=PendingIntent.getActivity(c,i.getIntExtra("id",1),open,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    Notification.Builder b=Build.VERSION.SDK_INT>=26?new Notification.Builder(c,"reminders"):new Notification.Builder(c);
    b.setSmallIcon(android.R.drawable.ic_dialog_info).setContentTitle(i.getStringExtra("title")).setContentText(i.getStringExtra("body")).setStyle(new Notification.BigTextStyle().bigText(i.getStringExtra("body"))).setContentIntent(pi).setAutoCancel(true);
    nm.notify(i.getIntExtra("id",1),b.build());
  }
  public static void schedule(Context c,int id,String title,String body,long at){
    Intent i=new Intent(c,ReminderReceiver.class); i.putExtra("id",id); i.putExtra("title",title); i.putExtra("body",body);
    PendingIntent pi=PendingIntent.getBroadcast(c,id,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    AlarmManager am=(AlarmManager)c.getSystemService(Context.ALARM_SERVICE);
    try{ if(Build.VERSION.SDK_INT>=31 && am.canScheduleExactAlarms()) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,pi); else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,pi); }
    catch(Exception e){ am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,pi); }
    SharedPreferences sp=c.getSharedPreferences("reminders",Context.MODE_PRIVATE);
    java.util.Set<String> set=new java.util.HashSet<>(sp.getStringSet("items",new java.util.HashSet<>()));
    set.add(id+"\t"+at+"\t"+title.replace("\t"," ")+"\t"+body.replace("\t"," "));
    sp.edit().putStringSet("items",set).apply();
  }
  public static void cancel(Context c,int id){
    Intent i=new Intent(c,ReminderReceiver.class);
    PendingIntent pi=PendingIntent.getBroadcast(c,id,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    AlarmManager am=(AlarmManager)c.getSystemService(Context.ALARM_SERVICE);
    am.cancel(pi); pi.cancel();
    NotificationManager nm=(NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE);
    nm.cancel(id);
    SharedPreferences sp=c.getSharedPreferences("reminders",Context.MODE_PRIVATE);
    java.util.Set<String> set=new java.util.HashSet<>();
    for(String item: sp.getStringSet("items",new java.util.HashSet<>())){
      if(!item.startsWith(id+"\t")) set.add(item);
    }
    sp.edit().putStringSet("items",set).apply();
  }
}
