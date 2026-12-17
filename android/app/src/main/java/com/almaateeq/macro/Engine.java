package com.almaateeq.macro;

import android.app.ActivityManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.media.AudioManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Locale;

/** ينفّذ إجراءات الماكرو بالترتيب في خيط خلفي. */
final class Engine {
    private Engine() { }

    private static TextToSpeech tts;
    private static boolean ttsReady;

    static void run(Context ctx, JSONObject macro) { run(ctx, macro, null); }

    static void run(final Context ctx, final JSONObject macro, final Runnable done) {
        final Context c = ctx.getApplicationContext();
        new Thread(new Runnable() {
            public void run() {
                PowerManager pm = (PowerManager) c.getSystemService(Context.POWER_SERVICE);
                PowerManager.WakeLock wl = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "macro:run");
                wl.acquire(10 * 60 * 1000L);
                String name = macro.optString("name", "ماكرو");
                StringBuilder fails = new StringBuilder();
                if (!Plan.unlocked(c)) {
                    // انتهى الشهر المجاني ولا اشتراك: لا يُنفَّذ الماكرو، ويُسجَّل السبب
                    try { Store.log(c, name, "متوقف: انتهى الشهر المجاني، اشترك ليعمل"); } catch (Exception ignored) { }
                    wl.release(); if (done != null) done.run(); return;
                }
                try {
                    JSONArray acts = macro.optJSONArray("actions");
                    if (acts == null) return;
                    for (int i = 0; i < acts.length(); i++) {
                        JSONObject a = acts.optJSONObject(i);
                        if (a == null) continue;
                        try {
                            String err = act(c, a);
                            if (err != null) fails.append(err).append(" ");
                        } catch (Exception e) {
                            fails.append("تعذّر إجراء ").append(i + 1).append(" ");
                        }
                    }
                } finally {
                    Store.log(c, name, fails.length() == 0 ? "نُفّذ" : fails.toString().trim());
                    if (wl.isHeld()) wl.release();
                    if (done != null) done.run();
                }
            }
        }).start();
    }

    /** يعيد null عند النجاح، أو جملة تشرح ما نقص. */
    private static String act(Context c, JSONObject a) throws Exception {
        String type = a.optString("type");
        switch (type) {
            case "open": return open(c, a.optString("pkg"));
            case "close": return close(c, a.optString("pkg"));
            case "volume": {
                AudioManager am = (AudioManager) c.getSystemService(Context.AUDIO_SERVICE);
                int stream = "ring".equals(a.optString("stream")) ? AudioManager.STREAM_RING
                        : "alarm".equals(a.optString("stream")) ? AudioManager.STREAM_ALARM : AudioManager.STREAM_MUSIC;
                int max = am.getStreamMaxVolume(stream);
                int v = Math.round(max * a.optInt("level", 50) / 100f);
                try { am.setStreamVolume(stream, v, 0); }
                catch (SecurityException e) { return "الصوت يحتاج إذن «عدم الإزعاج»."; }
                return null;
            }
            case "ringer": {
                AudioManager am = (AudioManager) c.getSystemService(Context.AUDIO_SERVICE);
                String m = a.optString("mode", "normal");
                int mode = "silent".equals(m) ? AudioManager.RINGER_MODE_SILENT
                        : "vibrate".equals(m) ? AudioManager.RINGER_MODE_VIBRATE : AudioManager.RINGER_MODE_NORMAL;
                try { am.setRingerMode(mode); }
                catch (SecurityException e) { return "الصامت يحتاج إذن «عدم الإزعاج»."; }
                return null;
            }
            case "bright": {
                if (!Settings.System.canWrite(c)) return "السطوع يحتاج إذن «تعديل إعدادات النظام».";
                if (a.optBoolean("auto")) {
                    Settings.System.putInt(c.getContentResolver(), Settings.System.SCREEN_BRIGHTNESS_MODE,
                            Settings.System.SCREEN_BRIGHTNESS_MODE_AUTOMATIC);
                } else {
                    Settings.System.putInt(c.getContentResolver(), Settings.System.SCREEN_BRIGHTNESS_MODE,
                            Settings.System.SCREEN_BRIGHTNESS_MODE_MANUAL);
                    int v = Math.max(1, Math.round(255 * a.optInt("level", 50) / 100f));
                    Settings.System.putInt(c.getContentResolver(), Settings.System.SCREEN_BRIGHTNESS, v);
                }
                return null;
            }
            case "lock": {
                Access s = Access.self;
                if (s == null || Build.VERSION.SDK_INT < 28) return "قفل الشاشة يحتاج خدمة «إمكانية الوصول».";
                s.performGlobalAction(Access.GLOBAL_ACTION_LOCK_SCREEN);
                return null;
            }
            case "wake": {
                PowerManager pm = (PowerManager) c.getSystemService(Context.POWER_SERVICE);
                @SuppressWarnings("deprecation")
                PowerManager.WakeLock w = pm.newWakeLock(PowerManager.SCREEN_BRIGHT_WAKE_LOCK
                        | PowerManager.ACQUIRE_CAUSES_WAKEUP, "macro:wake");
                w.acquire(a.optInt("sec", 10) * 1000L);
                return null;
            }
            case "notify": notify(c, a.optString("text", "ماكرو المعاتيق")); return null;
            case "speak": return speak(c, a.optString("text", ""));
            case "wait": Thread.sleep(Math.max(1, a.optInt("sec", 5)) * 1000L); return null;
            default: return null;
        }
    }

    private static String open(final Context c, final String pkg) throws InterruptedException {
        final Intent i = c.getPackageManager().getLaunchIntentForPackage(pkg);
        if (i == null) return "التطبيق غير مثبّت.";
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED);
        // أندرويد يمنع فتح تطبيق من الخلفية إلا لخدمة «إمكانية الوصول» أو إذن «الظهور فوق التطبيقات».
        final Context from = Access.self != null ? Access.self : c;
        new Handler(Looper.getMainLooper()).post(new Runnable() {
            public void run() { try { from.startActivity(i); } catch (Exception ignored) { } }
        });
        Thread.sleep(2500);
        if (Access.self != null) {
            if (pkg.equals(Access.current)) return null;
            // لم يظهر التطبيق: نعرضه بإشعار ملء الشاشة، فيُفتح بلمسة واحدة على الأقل.
            openByNotification(c, pkg, i);
            return Settings.canDrawOverlays(c) ? "منعه النظام، فأُرسل إشعار لفتحه."
                    : "منعه النظام: فعّل «الظهور فوق التطبيقات».";
        }
        if (Settings.canDrawOverlays(c)) return null;
        openByNotification(c, pkg, i);
        return "لم يُفتح تلقائيًا: فعّل «إمكانية الوصول».";
    }

    private static void openByNotification(Context c, String pkg, Intent launch) {
        channels(c);
        String label = pkg;
        try { label = c.getPackageManager().getApplicationLabel(c.getPackageManager().getApplicationInfo(pkg, 0)).toString(); }
        catch (Exception ignored) { }
        PendingIntent pi = PendingIntent.getActivity(c, pkg.hashCode(), launch,
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification n = new Notification.Builder(c, CH_OPEN)
                .setSmallIcon(R.drawable.ic_fg)
                .setContentTitle("حان وقت " + label)
                .setContentText("المس لفتح " + label)
                .setCategory(Notification.CATEGORY_ALARM)
                .setFullScreenIntent(pi, true)
                .setContentIntent(pi)
                .setAutoCancel(true)
                .setTimeoutAfter(5 * 60 * 1000L)
                .build();
        c.getSystemService(NotificationManager.class).notify(pkg.hashCode(), n);
    }

    private static String close(Context c, String pkg) throws InterruptedException {
        Access s = Access.self;
        if (s == null) return "الإغلاق يحتاج خدمة «إمكانية الوصول».";
        if (pkg.equals(Access.current)) {
            s.performGlobalAction(Access.GLOBAL_ACTION_HOME);
            Thread.sleep(700);
        }
        ActivityManager am = (ActivityManager) c.getSystemService(Context.ACTIVITY_SERVICE);
        am.killBackgroundProcesses(pkg);
        return null;
    }

    static final String CH_RUN = "run", CH_WATCH = "watch", CH_OPEN = "open";

    static void channels(Context c) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        nm.createNotificationChannel(new NotificationChannel(CH_RUN, "تنبيهات الماكرو", NotificationManager.IMPORTANCE_HIGH));
        nm.createNotificationChannel(new NotificationChannel(CH_OPEN, "فتح التطبيقات في وقتها", NotificationManager.IMPORTANCE_HIGH));
        NotificationChannel w = new NotificationChannel(CH_WATCH, "المراقبة الدائمة", NotificationManager.IMPORTANCE_MIN);
        w.setShowBadge(false);
        nm.createNotificationChannel(w);
    }

    private static void notify(Context c, String text) {
        channels(c);
        PendingIntent pi = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
        Notification n = new Notification.Builder(c, CH_RUN)
                .setSmallIcon(R.drawable.ic_fg)
                .setContentTitle("ماكرو المعاتيق")
                .setContentText(text)
                .setStyle(new Notification.BigTextStyle().bigText(text))
                .setContentIntent(pi)
                .setAutoCancel(true)
                .build();
        c.getSystemService(NotificationManager.class).notify((int) (System.currentTimeMillis() % 100000), n);
    }

    private static String speak(final Context c, final String text) throws InterruptedException {
        if (text.isEmpty()) return null;
        new Handler(Looper.getMainLooper()).post(new Runnable() {
            public void run() {
                if (tts != null && ttsReady) { say(text); return; }
                tts = new TextToSpeech(c, new TextToSpeech.OnInitListener() {
                    public void onInit(int st) {
                        ttsReady = st == TextToSpeech.SUCCESS;
                        if (ttsReady) { tts.setLanguage(new Locale("ar")); say(text); }
                    }
                });
            }
        });
        Thread.sleep(Math.min(30000, 1500 + text.length() * 90L));
        return null;
    }

    private static void say(String text) {
        tts.speak(text, TextToSpeech.QUEUE_ADD, null, "m" + System.nanoTime());
    }
}
