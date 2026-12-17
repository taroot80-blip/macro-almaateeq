package com.almaateeq.macro;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** بعد تشغيل الهاتف أو تحديث التطبيق أو منح إذن المنبّهات: يُعاد ضبط كل شيء. */
public class Boot extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        Alarm.scheduleAll(c);
        Watch.sync(c);
    }
}
