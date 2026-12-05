using System;
using System.Linq;
using System.Management;
using System.Speech.Synthesis;
using System.Text;
using System.Threading;
using Newtonsoft.Json.Linq;

namespace MacroAlmaateeq
{
    /// ينفّذ إجراءات الماكرو بالترتيب في خيط خلفي.
    static class Engine
    {
        public static Action<string, string> Notify = (t, b) => { };

        public static void Run(JObject macro)
        {
            new Thread(() =>
            {
                var name = (string)macro["name"] ?? "ماكرو";
                var fails = new StringBuilder();
                var acts = macro["actions"] as JArray ?? new JArray();
                for (int i = 0; i < acts.Count; i++)
                {
                    try { var e = Act((JObject)acts[i]); if (e != null) fails.Append(e).Append(' '); }
                    catch (Exception ex) { fails.Append("تعذّر إجراء ").Append(i + 1).Append(" (").Append(ex.Message).Append(") "); }
                }
                Store.Log(name, fails.Length == 0 ? "نُفّذ" : fails.ToString().Trim());
            }) { IsBackground = true }.Start();
        }

        static string Act(JObject a)
        {
            switch ((string)a["type"])
            {
                case "open": AppList.Open((string)a["pkg"]); return null;
                case "close": return AppList.Close((string)a["pkg"]) > 0 ? null : "لم يكن التطبيق مفتوحًا.";
                case "volume": Native.SetVolume(a.Value<int?>("level") ?? 50); return null;
                case "ringer": Native.SetMute((string)a["mode"] != "normal"); return null;
                case "bright": return Brightness(a.Value<bool?>("auto") == true ? -1 : a.Value<int?>("level") ?? 50);
                case "lock": Native.LockWorkStation(); return null;
                case "wake": Native.Wake(); return null;
                case "notify": Notify("ماكرو المعاتيق", (string)a["text"] ?? ""); return null;
                case "speak": Speak((string)a["text"] ?? ""); return null;
                case "wait": Thread.Sleep(Math.Max(1, a.Value<int?>("sec") ?? 5) * 1000); return null;
            }
            return null;
        }

        static string Brightness(int level)
        {
            if (level < 0) return null; // ويندوز يضبط السطوع التلقائي من إعداداته
            try
            {
                using (var s = new ManagementObjectSearcher(new ManagementScope("root\\WMI"), new SelectQuery("WmiMonitorBrightnessMethods")))
                {
                    bool any = false;
                    foreach (ManagementObject o in s.Get()) { o.InvokeMethod("WmiSetBrightness", new object[] { 1u, (byte)level }); any = true; }
                    return any ? null : "هذه الشاشة لا تسمح بتغيير السطوع من البرامج.";
                }
            }
            catch { return "هذه الشاشة لا تسمح بتغيير السطوع من البرامج."; }
        }

        public static bool HasArabicVoice()
        {
            try { using (var s = new SpeechSynthesizer()) return s.GetInstalledVoices().Any(v => v.Enabled && v.VoiceInfo.Culture.TwoLetterISOLanguageName == "ar"); }
            catch { return false; }
        }

        static void Speak(string text)
        {
            if (string.IsNullOrWhiteSpace(text)) return;
            using (var s = new SpeechSynthesizer())
            {
                var v = s.GetInstalledVoices().FirstOrDefault(x => x.Enabled && x.VoiceInfo.Culture.TwoLetterISOLanguageName == "ar");
                if (v != null) s.SelectVoice(v.VoiceInfo.Name);
                s.SetOutputToDefaultAudioDevice();
                s.Speak(text);
            }
        }
    }
}
