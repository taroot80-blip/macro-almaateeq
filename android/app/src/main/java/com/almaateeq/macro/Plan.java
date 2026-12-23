package com.almaateeq.macro;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.net.Uri;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;

import org.json.JSONObject;

import java.util.Collections;
import java.util.List;

/**
 * خطة «ماكرو المعاتيق» (من النسخة 1.5):
 * - الشهر الأول من التثبيت مجاني كامل وبلا إعلانات.
 * - بعده تبقى الماكروهات تعمل، وتظهر الإعلانات، ويُعرض شراءان من Google Play (مرة واحدة لكل منهما):
 *   · macro_6months: ستة أشهر بلا إعلانات (يُشترى مرة واحدة فقط؛ إذا انتهت عادت الإعلانات).
 *   · macro_lifetime: النسخة الكاملة مدى الحياة بلا إعلانات.
 */
public final class Plan {

    public static final String PASS = "macro_6months";
    public static final String LIFE = "macro_lifetime";
    static final long DAY = 24L * 60 * 60 * 1000;
    static final long TRIAL_MS = 30 * DAY;
    static final long PASS_MS = 183 * DAY;

    public interface Listener { void onPlan(JSONObject state); }

    private final Activity act;
    private final Listener listener;
    private final SharedPreferences prefs;
    private BillingClient client;
    private ProductDetails passDetails, lifeDetails;
    private volatile String passPrice = "", lifePrice = "";

    public Plan(Activity act, Listener listener) {
        this.act = act;
        this.listener = listener;
        this.prefs = act.getSharedPreferences("plan", 0);
        if (!prefs.contains("start")) prefs.edit().putLong("start", firstInstall()).apply();
    }

    private long firstInstall() {
        try {
            PackageInfo p = act.getPackageManager().getPackageInfo(act.getPackageName(), 0);
            return p.firstInstallTime;
        } catch (Exception e) { return System.currentTimeMillis(); }
    }

    /** الماكروهات تعمل دائمًا؛ الشراء يرفع الإعلانات فقط. */
    public static boolean unlocked(android.content.Context c) { return true; }

    public long trialLeftMs() {
        return Math.max(0, prefs.getLong("start", System.currentTimeMillis()) + TRIAL_MS - System.currentTimeMillis());
    }
    public boolean lifetime() { return prefs.getBoolean("life", false); }
    /** المالك (حساب المطوّر) لا يرى عبارات الشراء ويرى «أنت المالك». */
    public boolean owner() { return prefs.getBoolean("owner", false); }
    public void republish() { publish(); }
    public long passLeftMs() {
        long t = prefs.getLong("passAt", 0);
        return t == 0 ? 0 : Math.max(0, t + PASS_MS - System.currentTimeMillis());
    }
    public boolean passUsed() { return prefs.getLong("passAt", 0) != 0; }
    /** بلا إعلانات: الشهر المجاني، أو الأشهر الستة، أو النسخة الكاملة. */
    public boolean adFree() { return lifetime() || passLeftMs() > 0 || trialLeftMs() > 0; }

    public void start() {
        client = BillingClient.newBuilder(act)
                .setListener(new PurchasesUpdatedListener() {
                    @Override
                    public void onPurchasesUpdated(BillingResult r, List<Purchase> list) {
                        if (r.getResponseCode() == BillingClient.BillingResponseCode.OK && list != null) handle(list, false);
                        else publish();
                    }
                })
                .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
                .enableAutoServiceReconnection()
                .build();
        connect();
        publish();
    }

    private void connect() {
        client.startConnection(new BillingClientStateListener() {
            @Override
            public void onBillingSetupFinished(BillingResult r) {
                if (r.getResponseCode() != BillingClient.BillingResponseCode.OK) { publish(); return; }
                refresh();
                loadDetails();
            }
            @Override public void onBillingServiceDisconnected() { }
        });
    }

    /** يقرأ المشتريات من Google Play (عند الفتح وعند العودة إلى التطبيق). */
    public void refresh() {
        if (client == null || !client.isReady()) return;
        client.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(),
                (r, list) -> { if (r.getResponseCode() == BillingClient.BillingResponseCode.OK) handle(list, true); });
    }

    private void handle(List<Purchase> list, boolean full) {
        boolean life = false; long passAt = prefs.getLong("passAt", 0);
        for (Purchase p : list) {
            if (p.getPurchaseState() != Purchase.PurchaseState.PURCHASED) continue;
            if (p.getProducts().contains(LIFE)) life = true;
            if (p.getProducts().contains(PASS)) passAt = p.getPurchaseTime();
            if (!p.isAcknowledged()) {
                client.acknowledgePurchase(AcknowledgePurchaseParams.newBuilder().setPurchaseToken(p.getPurchaseToken()).build(), r -> { });
            }
        }
        SharedPreferences.Editor e = prefs.edit();
        if (full) e.putBoolean("life", life); else if (life) e.putBoolean("life", true);
        if (passAt != 0) e.putLong("passAt", passAt);
        e.apply();
        publish();
    }

    private void loadDetails() {
        QueryProductDetailsParams q = QueryProductDetailsParams.newBuilder()
                .setProductList(java.util.Arrays.asList(
                        QueryProductDetailsParams.Product.newBuilder().setProductId(PASS).setProductType(BillingClient.ProductType.INAPP).build(),
                        QueryProductDetailsParams.Product.newBuilder().setProductId(LIFE).setProductType(BillingClient.ProductType.INAPP).build()))
                .build();
        client.queryProductDetailsAsync(q, (r, res) -> {
            List<ProductDetails> l = res.getProductDetailsList();
            if (l != null) for (ProductDetails d : l) {
                String price = "";
                try { price = d.getOneTimePurchaseOfferDetails().getFormattedPrice(); } catch (Exception ignored) { }
                if (PASS.equals(d.getProductId())) { passDetails = d; passPrice = price; }
                if (LIFE.equals(d.getProductId())) { lifeDetails = d; lifePrice = price; }
            }
            publish();
        });
    }

    /** يفتح شاشة الشراء من Google Play: "pass" للأشهر الستة، و"life" للنسخة الكاملة. */
    public void buy(String which) {
        ProductDetails d = "pass".equals(which) ? passDetails : lifeDetails;
        if ("pass".equals(which) && passUsed()) return;
        if (client == null || !client.isReady() || d == null) {
            if (client != null && !client.isReady()) connect();
            notReady();
            return;
        }
        BillingFlowParams p = BillingFlowParams.newBuilder()
                .setProductDetailsParamsList(Collections.singletonList(BillingFlowParams.ProductDetailsParams.newBuilder()
                        .setProductDetails(d).build()))
                .build();
        client.launchBillingFlow(act, p);
    }

    private void notReady() {
        try { JSONObject o = state(); o.put("error", "تعذّر الوصول إلى Google Play الآن. تأكد من الإنترنت وجرّب بعد قليل."); listener.onPlan(o); }
        catch (Exception ignored) { }
    }

    public JSONObject state() {
        JSONObject o = new JSONObject();
        try {
            o.put("life", lifetime());
            o.put("owner", owner());
            o.put("trialDays", (int) Math.ceil(trialLeftMs() / (double) DAY));
            o.put("passDays", (int) Math.ceil(passLeftMs() / (double) DAY));
            o.put("passUsed", passUsed());
            o.put("adFree", adFree());
            o.put("passPrice", passPrice);
            o.put("lifePrice", lifePrice);
        } catch (Exception ignored) { }
        return o;
    }

    private void publish() { listener.onPlan(state()); }

    public void release() { if (client != null) client.endConnection(); }
}
