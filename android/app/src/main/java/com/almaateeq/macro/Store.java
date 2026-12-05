package com.almaateeq.macro;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

/** يحفظ الماكروهات نصَّ JSON واحدًا، ويسجّل آخر ما نُفّذ. */
final class Store {
    private Store() { }

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("macro", Context.MODE_PRIVATE);
    }

    static JSONArray macros(Context c) {
        try { return new JSONArray(prefs(c).getString("macros", "[]")); }
        catch (Exception e) { return new JSONArray(); }
    }

    static void save(Context c, String json) {
        prefs(c).edit().putString("macros", json).apply();
        Alarm.scheduleAll(c);
        Watch.sync(c);
    }

    /** الماكروهات المفعّلة ذات المحفّز المطلوب. */
    static java.util.List<JSONObject> enabled(Context c, String type) {
        java.util.List<JSONObject> out = new java.util.ArrayList<JSONObject>();
        JSONArray a = macros(c);
        for (int i = 0; i < a.length(); i++) {
            JSONObject m = a.optJSONObject(i);
            if (m == null || !m.optBoolean("on", true)) continue;
            JSONObject t = m.optJSONObject("trigger");
            if (t != null && type.equals(t.optString("type"))) out.add(m);
        }
        return out;
    }

    static JSONObject find(Context c, String id) {
        JSONArray a = macros(c);
        for (int i = 0; i < a.length(); i++) {
            JSONObject m = a.optJSONObject(i);
            if (m != null && id.equals(m.optString("id"))) return m;
        }
        return null;
    }

    static synchronized void log(Context c, String name, String note) {
        try {
            JSONArray l = new JSONArray(prefs(c).getString("log", "[]"));
            JSONObject e = new JSONObject();
            e.put("t", System.currentTimeMillis());
            e.put("name", name);
            e.put("note", note);
            JSONArray n = new JSONArray();
            n.put(e);
            for (int i = 0; i < l.length() && i < 29; i++) n.put(l.get(i));
            prefs(c).edit().putString("log", n.toString()).apply();
        } catch (Exception ignored) { }
    }
}
