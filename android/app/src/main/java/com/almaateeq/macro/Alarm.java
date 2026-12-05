package com.almaateeq.macro;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Calendar;

/** محفّز الوقت: منبّه دقيق لكل ماكرو، يُعاد ضبطه بعد كل تنفيذ. */
public class Alarm extends BroadcastReceiver {

    @Override
    public void onReceive(Context c, Intent i) {
        String id = i.getStringExtra("id");
        if (id == null) return;
        JSONObject m = Store.find(c, id);
        if (m == null || !m.optBoolean("on", true)) return;
        Engine.run(c, m);
        schedule(c, m);
    }

    private static PendingIntent pi(Context c, String id) {
        Intent i = new Intent(c, Alarm.class).putExtra("id", id);
        return PendingIntent.getBroadcast(c, id.hashCode(), i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static boolean exactAllowed(Context c) {
        if (Build.VERSION.SDK_INT < 31) return true;
        return c.getSystemService(AlarmManager.class).canScheduleExactAlarms();
    }

    static void scheduleAll(Context c) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        JSONArray a = Store.macros(c);
        for (int i = 0; i < a.length(); i++) {
            JSONObject m = a.optJSONObject(i);
            if (m == null) continue;
            JSONObject t = m.optJSONObject("trigger");
            boolean timed = t != null && "time".equals(t.optString("type")) && m.optBoolean("on", true);
            if (timed) schedule(c, m); else am.cancel(pi(c, m.optString("id")));
        }
        // ماكرو حُذف: لا يبقى له منبّه لأن onReceive لا يجده فيتوقف عنده.
    }

    static void schedule(Context c, JSONObject m) {
        JSONObject t = m.optJSONObject("trigger");
        if (t == null) return;
        long at = next(t.optInt("h", 7), t.optInt("m", 0), t.optJSONArray("days"));
        if (at <= 0) return;
        AlarmManager am = c.getSystemService(AlarmManager.class);
        PendingIntent p = pi(c, m.optString("id"));
        if (exactAllowed(c)) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p);
        else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p);
    }

    /** أقرب موعد قادم؛ days قيم Calendar.DAY_OF_WEEK (1 الأحد … 7 السبت)، وفارغة تعني كل يوم. */
    static long next(int h, int min, JSONArray days) {
        Calendar now = Calendar.getInstance();
        for (int d = 0; d <= 7; d++) {
            Calendar x = Calendar.getInstance();
            x.add(Calendar.DAY_OF_YEAR, d);
            x.set(Calendar.HOUR_OF_DAY, h);
            x.set(Calendar.MINUTE, min);
            x.set(Calendar.SECOND, 0);
            x.set(Calendar.MILLISECOND, 0);
            if (!x.after(now)) continue;
            if (days == null || days.length() == 0) return x.getTimeInMillis();
            int dow = x.get(Calendar.DAY_OF_WEEK);
            for (int k = 0; k < days.length(); k++) if (days.optInt(k) == dow) return x.getTimeInMillis();
        }
        return -1;
    }
}
