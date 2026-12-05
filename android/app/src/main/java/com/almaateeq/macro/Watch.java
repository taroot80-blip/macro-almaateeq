package com.almaateeq.macro;

import android.app.Notification;
import android.app.PendingIntent;
import android.app.Service;
import android.bluetooth.BluetoothDevice;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ServiceInfo;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.NetworkRequest;
import android.net.wifi.WifiInfo;
import android.net.wifi.WifiManager;
import android.os.BatteryManager;
import android.os.Build;
import android.os.IBinder;

import org.json.JSONObject;

/** خدمة دائمة خفيفة تراقب الشحن والبطارية والواي فاي والبلوتوث. */
public class Watch extends Service {

    private int lastLevel = -1;
    private boolean wifiOn;
    private ConnectivityManager.NetworkCallback netCb;

    static boolean needed(Context c) {
        return !Store.enabled(c, "power").isEmpty() || !Store.enabled(c, "battery").isEmpty()
                || !Store.enabled(c, "wifi").isEmpty() || !Store.enabled(c, "bt").isEmpty();
    }

    static void sync(Context c) {
        Intent i = new Intent(c, Watch.class);
        try {
            if (needed(c)) c.startForegroundService(i);
            else c.stopService(i);
        } catch (Exception ignored) { }
    }

    @Override
    public void onCreate() {
        super.onCreate();
        Engine.channels(this);
        PendingIntent pi = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
        Notification n = new Notification.Builder(this, Engine.CH_WATCH)
                .setSmallIcon(R.drawable.ic_fg)
                .setContentTitle("ماكرو المعاتيق يعمل")
                .setContentText("يراقب الشحن والشبكات لتشغيل ماكروهاتك")
                .setContentIntent(pi)
                .setOngoing(true)
                .build();
        if (Build.VERSION.SDK_INT >= 34) startForeground(7, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        else startForeground(7, n);

        IntentFilter f = new IntentFilter();
        f.addAction(Intent.ACTION_POWER_CONNECTED);
        f.addAction(Intent.ACTION_POWER_DISCONNECTED);
        f.addAction(Intent.ACTION_BATTERY_CHANGED);
        f.addAction(BluetoothDevice.ACTION_ACL_CONNECTED);
        f.addAction(BluetoothDevice.ACTION_ACL_DISCONNECTED);
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(rx, f, Context.RECEIVER_EXPORTED);
        else registerReceiver(rx, f);

        ConnectivityManager cm = getSystemService(ConnectivityManager.class);
        netCb = new ConnectivityManager.NetworkCallback() {
            @Override public void onAvailable(Network n) { if (!wifiOn) { wifiOn = true; wifi(true); } }
            @Override public void onLost(Network n) { if (wifiOn) { wifiOn = false; wifi(false); } }
        };
        cm.registerNetworkCallback(new NetworkRequest.Builder()
                .addTransportType(NetworkCapabilities.TRANSPORT_WIFI).build(), netCb);
    }

    @Override
    public int onStartCommand(Intent i, int flags, int id) {
        if (!needed(this)) stopSelf();
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        try { unregisterReceiver(rx); } catch (Exception ignored) { }
        try { getSystemService(ConnectivityManager.class).unregisterNetworkCallback(netCb); } catch (Exception ignored) { }
        super.onDestroy();
    }

    @Override public IBinder onBind(Intent i) { return null; }

    private final BroadcastReceiver rx = new BroadcastReceiver() {
        @Override
        public void onReceive(Context c, Intent i) {
            String a = i.getAction();
            if (a == null) return;
            switch (a) {
                case Intent.ACTION_POWER_CONNECTED: power(true); break;
                case Intent.ACTION_POWER_DISCONNECTED: power(false); break;
                case Intent.ACTION_BATTERY_CHANGED: battery(i); break;
                case BluetoothDevice.ACTION_ACL_CONNECTED: bt(i, true); break;
                case BluetoothDevice.ACTION_ACL_DISCONNECTED: bt(i, false); break;
                default: break;
            }
        }
    };

    private void power(boolean on) {
        for (JSONObject m : Store.enabled(this, "power"))
            if (m.optJSONObject("trigger").optBoolean("on", true) == on) Engine.run(this, m);
    }

    private void battery(Intent i) {
        int lv = i.getIntExtra(BatteryManager.EXTRA_LEVEL, -1), sc = i.getIntExtra(BatteryManager.EXTRA_SCALE, 100);
        if (lv < 0) return;
        int pct = Math.round(lv * 100f / sc);
        int prev = lastLevel;
        lastLevel = pct;
        if (prev < 0 || prev == pct) return;
        for (JSONObject m : Store.enabled(this, "battery")) {
            int below = m.optJSONObject("trigger").optInt("below", 20);
            if (prev > below && pct <= below) Engine.run(this, m);
        }
    }

    private void wifi(boolean on) {
        String ssid = "";
        if (on) {
            try {
                @SuppressWarnings("deprecation")
                WifiInfo w = getApplicationContext().getSystemService(WifiManager.class).getConnectionInfo();
                if (w != null && w.getSSID() != null) ssid = w.getSSID().replace("\"", "");
            } catch (Exception ignored) { }
        }
        for (JSONObject m : Store.enabled(this, "wifi")) {
            JSONObject t = m.optJSONObject("trigger");
            if (t.optBoolean("on", true) != on) continue;
            String want = t.optString("name", "").trim();
            if (on && !want.isEmpty() && !want.equalsIgnoreCase(ssid)) continue;
            Engine.run(this, m);
        }
    }

    private void bt(Intent i, boolean on) {
        String name = "";
        try {
            BluetoothDevice d = i.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE);
            if (d != null && d.getName() != null) name = d.getName();
        } catch (SecurityException ignored) { }
        for (JSONObject m : Store.enabled(this, "bt")) {
            JSONObject t = m.optJSONObject("trigger");
            if (t.optBoolean("on", true) != on) continue;
            String want = t.optString("name", "").trim();
            if (!want.isEmpty() && !name.toLowerCase().contains(want.toLowerCase())) continue;
            Engine.run(this, m);
        }
    }
}
