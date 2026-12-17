package com.almaateeq.macro;

import android.accessibilityservice.AccessibilityService;
import android.provider.Settings;
import android.view.accessibility.AccessibilityEvent;

import org.json.JSONObject;

/** يعرف التطبيق المفتوح، ويغلق التطبيقات ويقفل الشاشة ويفتح التطبيقات من الخلفية. */
public class Access extends AccessibilityService {

    static volatile Access self;
    static volatile String current = "";

    @Override
    protected void onServiceConnected() { self = this; }

    @Override
    public boolean onUnbind(android.content.Intent i) { self = null; return super.onUnbind(i); }

    @Override
    public void onDestroy() { self = null; super.onDestroy(); }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent e) {
        if (e.getEventType() != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED || e.getPackageName() == null) return;
        String pkg = e.getPackageName().toString();
        if (pkg.equals("com.android.systemui") || isKeyboard(pkg)) return;
        if (pkg.equals(current)) return;
        current = pkg;
        for (JSONObject m : Store.enabled(this, "app"))
            if (pkg.equals(m.optJSONObject("trigger").optString("pkg"))) Engine.run(this, m);
    }

    private boolean isKeyboard(String pkg) {
        String ime = Settings.Secure.getString(getContentResolver(), Settings.Secure.DEFAULT_INPUT_METHOD);
        return ime != null && ime.startsWith(pkg + "/");
    }

    @Override
    public void onInterrupt() { }
}
