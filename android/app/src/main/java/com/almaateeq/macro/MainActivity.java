package com.almaateeq.macro;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationManager;
import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.Drawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.Settings;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.LinearLayout;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;

public class MainActivity extends Activity {

    private static final int DARK = 0xff0b0805;
    private WebView web;
    private View topPad, bottomPad;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Engine.channels(this);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(DARK);
        topPad = new View(this);
        bottomPad = new View(this);
        web = new WebView(this);
        web.setBackgroundColor(DARK);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        root.addView(topPad, new LinearLayout.LayoutParams(-1, 0));
        root.addView(web, new LinearLayout.LayoutParams(-1, 0, 1f));
        root.addView(bottomPad, new LinearLayout.LayoutParams(-1, 0));
        setContentView(root);
        root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            public WindowInsets onApplyWindowInsets(View v, WindowInsets in) {
                int top, bottom;
                if (Build.VERSION.SDK_INT >= 30) {
                    android.graphics.Insets i = in.getInsets(WindowInsets.Type.systemBars()
                            | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                    top = i.top; bottom = i.bottom;
                } else { top = in.getSystemWindowInsetTop(); bottom = in.getSystemWindowInsetBottom(); }
                topPad.getLayoutParams().height = top;
                bottomPad.getLayoutParams().height = bottom;
                topPad.requestLayout();
                bottomPad.requestLayout();
                return in;
            }
        });
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Bridge(), "M");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                if (!"icon.macro".equals(r.getUrl().getHost())) return null;
                return new WebResourceResponse("image/png", null, new ByteArrayInputStream(icon(r.getUrl().getLastPathSegment())));
            }
        });
        paint("tasweeq".equals(Store.prefs(this).getString("ui_theme", "")));
        web.loadUrl("file:///android_asset/www/index.html");
        Alarm.scheduleAll(this);
        Watch.sync(this);
    }

    private byte[] icon(String pkg) {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        try {
            Drawable d = getPackageManager().getApplicationIcon(pkg);
            Bitmap bm = Bitmap.createBitmap(96, 96, Bitmap.Config.ARGB_8888);
            d.setBounds(0, 0, 96, 96);
            d.draw(new Canvas(bm));
            bm.compress(Bitmap.CompressFormat.PNG, 100, o);
        } catch (Exception ignored) { }
        return o.toByteArray();
    }

    private void js(final String code) {
        runOnUiThread(new Runnable() { public void run() { web.evaluateJavascript(code, null); } });
    }

    @Override
    protected void onResume() { super.onResume(); js("window.refresh&&refresh()"); }

    @Override
    public void onRequestPermissionsResult(int req, String[] p, int[] r) { js("window.refresh&&refresh()"); }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.back?back():false", new ValueCallback<String>() {
            public void onReceiveValue(String v) { if (!"true".equals(v)) finish(); }
        });
    }

    /** ألوان أشرطة النظام حسب الواجهة: الذهبية الداكنة، أو «تسويق» برأس أخضر وأسفل فاتح. */
    @SuppressWarnings("deprecation")
    private void paint(boolean light) {
        int top = light ? 0xff173a2b : DARK, bottom = light ? 0xffffffff : DARK;
        getWindow().setStatusBarColor(top);
        getWindow().setNavigationBarColor(bottom);
        topPad.setBackgroundColor(top);
        bottomPad.setBackgroundColor(bottom);
        web.setBackgroundColor(light ? 0xfff6f7f5 : DARK);
        View d = getWindow().getDecorView();
        int f = d.getSystemUiVisibility();
        f = light ? (f | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR) : (f & ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        d.setSystemUiVisibility(f & ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
    }

    private boolean accessOn() {
        if (Access.self != null) return true;
        String list = Settings.Secure.getString(getContentResolver(), Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
        return list != null && list.contains(getPackageName() + "/");
    }

    private boolean granted(String p) { return checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED; }

    private void start(Intent i) {
        try { startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); }
        catch (Exception e) {
            startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())));
        }
    }

    class Bridge {
        @JavascriptInterface public String macros() { return Store.macros(MainActivity.this).toString(); }

        @JavascriptInterface public void save(String json) { Store.save(MainActivity.this, json); }

        @JavascriptInterface public String log() { return Store.prefs(MainActivity.this).getString("log", "[]"); }

        @JavascriptInterface public String get(String k) { return Store.prefs(MainActivity.this).getString("ui_" + k, ""); }

        @JavascriptInterface public void put(String k, String v) { Store.prefs(MainActivity.this).edit().putString("ui_" + k, v).apply(); }

        @JavascriptInterface
        public void runNow(String id) {
            JSONObject m = Store.find(MainActivity.this, id);
            if (m != null) Engine.run(MainActivity.this, m);
        }

        @JavascriptInterface
        public String apps() {
            PackageManager pm = getPackageManager();
            Intent i = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
            List<ResolveInfo> l = pm.queryIntentActivities(i, 0);
            final java.text.Collator col = java.text.Collator.getInstance(new java.util.Locale("ar"));
            Collections.sort(l, new Comparator<ResolveInfo>() {
                public int compare(ResolveInfo a, ResolveInfo b) {
                    return col.compare(a.loadLabel(pm).toString(), b.loadLabel(pm).toString());
                }
            });
            JSONArray a = new JSONArray();
            java.util.HashSet<String> seen = new java.util.HashSet<String>();
            for (ResolveInfo r : l) {
                String pkg = r.activityInfo.packageName;
                if (pkg.equals(getPackageName()) || !seen.add(pkg)) continue;
                try { a.put(new JSONObject().put("pkg", pkg).put("label", r.loadLabel(pm).toString())); }
                catch (Exception ignored) { }
            }
            return a.toString();
        }

        @JavascriptInterface
        public String perms() {
            try {
                JSONObject o = new JSONObject();
                o.put("access", accessOn());
                o.put("exact", Alarm.exactAllowed(MainActivity.this));
                o.put("overlay", Settings.canDrawOverlays(MainActivity.this));
                o.put("dnd", getSystemService(NotificationManager.class).isNotificationPolicyAccessGranted());
                o.put("write", Settings.System.canWrite(MainActivity.this));
                o.put("battery", getSystemService(PowerManager.class).isIgnoringBatteryOptimizations(getPackageName()));
                o.put("notif", Build.VERSION.SDK_INT < 33 || granted(Manifest.permission.POST_NOTIFICATIONS));
                o.put("location", granted(Manifest.permission.ACCESS_FINE_LOCATION));
                o.put("bt", Build.VERSION.SDK_INT < 31 || granted(Manifest.permission.BLUETOOTH_CONNECT));
                o.put("honor", "HONOR".equalsIgnoreCase(Build.MANUFACTURER) || "HUAWEI".equalsIgnoreCase(Build.MANUFACTURER));
                return o.toString();
            } catch (Exception e) { return "{}"; }
        }

        @JavascriptInterface
        public void ask(final String which) {
            runOnUiThread(new Runnable() { public void run() { askNow(which); } });
        }

        @JavascriptInterface
        public void theme(final boolean light) {
            runOnUiThread(new Runnable() { public void run() { paint(light); } });
        }

        @JavascriptInterface
        public void buzz(int ms) {
            Vibrator v = (Vibrator) getSystemService(VIBRATOR_SERVICE);
            if (v != null && v.hasVibrator()) v.vibrate(VibrationEffect.createOneShot(Math.max(5, ms), 80));
        }
    }

    private void askNow(String which) {
        String pkg = "package:" + getPackageName();
        switch (which) {
            case "access": start(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)); break;
            case "exact":
                if (Build.VERSION.SDK_INT >= 31) start(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse(pkg)));
                break;
            case "overlay": start(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse(pkg))); break;
            case "dnd": start(new Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS)); break;
            case "write": start(new Intent(Settings.ACTION_MANAGE_WRITE_SETTINGS, Uri.parse(pkg))); break;
            case "battery": start(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse(pkg))); break;
            case "notif":
                if (Build.VERSION.SDK_INT >= 33) requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1);
                break;
            case "location": requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION}, 2); break;
            case "bt":
                if (Build.VERSION.SDK_INT >= 31) requestPermissions(new String[]{Manifest.permission.BLUETOOTH_CONNECT}, 3);
                break;
            case "honor": {
                // إدارة تشغيل التطبيقات في هونر/هواوي؛ وإن لم توجد نفتح صفحة التطبيق.
                Intent i = new Intent().setComponent(new ComponentName("com.hihonor.systemmanager",
                        "com.hihonor.systemmanager.startupmgr.ui.StartupNormalAppListActivity"));
                try { startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); break; } catch (Exception ignored) { }
                i.setComponent(new ComponentName("com.huawei.systemmanager",
                        "com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity"));
                try { startActivity(i); break; } catch (Exception ignored) { }
                start(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse(pkg)));
                break;
            }
            default: break;
        }
    }
}
