using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Linq;
using System.Net.NetworkInformation;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows.Forms;
using Newtonsoft.Json.Linq;

namespace MacroAlmaateeq
{
    /// يراقب كل ثانيتين: الوقت، والشاحن، والبطارية، والواي فاي، والتطبيق المفتوح في المقدمة.
    static class Triggers
    {
        static System.Threading.Timer timer;
        static readonly Dictionary<string, string> firedMinute = new Dictionary<string, string>();
        static PowerLineStatus? lastPower;
        static int lastBattery = -1;
        static bool? lastWifi;
        static int lastFgPid;
        static int busy;
        static int tick;

        public static void Start() { timer = new System.Threading.Timer(_ => Tick(), null, 1500, 2000); }

        static void Tick()
        {
            if (Interlocked.Exchange(ref busy, 1) == 1) return;
            try
            {
                tick++;
                Time();
                Power();
                if (tick % 5 == 0) Wifi();
                Foreground();
            }
            catch { }
            finally { busy = 0; }
        }

        static void Time()
        {
            var now = DateTime.Now;
            var key = now.ToString("yyyyMMddHHmm");
            int dow = (int)now.DayOfWeek + 1; // 1 الأحد … 7 السبت، مثل نسخة أندرويد
            foreach (var m in Store.Enabled("time"))
            {
                var t = (JObject)m["trigger"];
                if ((t.Value<int?>("h") ?? -1) != now.Hour || (t.Value<int?>("m") ?? -1) != now.Minute) continue;
                var days = t["days"] as JArray;
                if (days != null && days.Count > 0 && !days.Any(d => (int)d == dow)) continue;
                var id = (string)m["id"];
                if (firedMinute.TryGetValue(id, out var k) && k == key) continue;
                firedMinute[id] = key;
                Engine.Run(m);
            }
        }

        static void Power()
        {
            var ps = SystemInformation.PowerStatus;
            if (ps.BatteryChargeStatus.HasFlag(BatteryChargeStatus.NoSystemBattery)) return;
            var line = ps.PowerLineStatus;
            if (lastPower != null && line != lastPower && line != PowerLineStatus.Unknown)
                foreach (var m in Store.Enabled("power"))
                    if ((m["trigger"].Value<bool?>("on") ?? true) == (line == PowerLineStatus.Online)) Engine.Run(m);
            lastPower = line;

            int pct = (int)Math.Round(ps.BatteryLifePercent * 100);
            if (lastBattery >= 0 && pct != lastBattery)
                foreach (var m in Store.Enabled("battery"))
                {
                    int below = m["trigger"].Value<int?>("below") ?? 20;
                    if (lastBattery > below && pct <= below) Engine.Run(m);
                }
            lastBattery = pct;
        }

        static void Wifi()
        {
            var macros = Store.Enabled("wifi");
            bool up = NetworkInterface.GetAllNetworkInterfaces().Any(n =>
                n.NetworkInterfaceType == NetworkInterfaceType.Wireless80211 && n.OperationalStatus == OperationalStatus.Up);
            if (lastWifi != null && up != lastWifi && macros.Count > 0)
            {
                string ssid = up ? Ssid() : "";
                foreach (var m in macros)
                {
                    var t = (JObject)m["trigger"];
                    if ((t.Value<bool?>("on") ?? true) != up) continue;
                    var want = ((string)t["name"] ?? "").Trim();
                    if (up && want.Length > 0 && !string.Equals(want, ssid, StringComparison.OrdinalIgnoreCase)) continue;
                    Engine.Run(m);
                }
            }
            lastWifi = up;
        }

        static string Ssid()
        {
            try
            {
                var p = Process.Start(new ProcessStartInfo("netsh", "wlan show interfaces")
                { RedirectStandardOutput = true, UseShellExecute = false, CreateNoWindow = true });
                var o = p.StandardOutput.ReadToEnd();
                p.WaitForExit(3000);
                var m = Regex.Match(o, @"^\s*SSID\s*:\s*(.+?)\s*$", RegexOptions.Multiline);
                return m.Success ? m.Groups[1].Value : "";
            }
            catch { return ""; }
        }

        static void Foreground()
        {
            var macros = Store.Enabled("app");
            Native.GetWindowThreadProcessId(Native.GetForegroundWindow(), out uint pid);
            if ((int)pid == lastFgPid || pid == 0) return;
            lastFgPid = (int)pid;
            if (macros.Count == 0) return;
            Process p;
            try { p = Process.GetProcessById((int)pid); } catch { return; }
            foreach (var m in macros)
                if (AppList.Owns((string)m["trigger"]["pkg"] ?? "", p)) Engine.Run(m);
        }
    }
}
