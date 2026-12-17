using System;
using System.Diagnostics;
using System.Linq;
using System.Runtime.InteropServices;
using Microsoft.Win32;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;

namespace MacroAlmaateeq
{
    /// الجسر بين الواجهة (www) وويندوز؛ أسماء الدوال نفسها في نسخة أندرويد.
    [ComVisible(true)]
    [ClassInterface(ClassInterfaceType.AutoDual)]
    public class Bridge
    {
        readonly MainForm form;
        public Bridge(MainForm f) { form = f; }

        const string RunKey = @"Software\Microsoft\Windows\CurrentVersion\Run";

        public string platform() => "windows";
        public string macros() => Store.Get("macros", "[]");
        public void save(string json) => Store.Put("macros", json);
        public string log() => Store.Get("log", "[]");
        public string get(string k) => Store.Get("ui_" + k, "");
        public void put(string k, string v) => Store.Put("ui_" + k, v);
        public void buzz(int ms) { }
        public void theme(bool light) => form.BeginInvoke((Action)(() => form.PaintTheme(light)));

        public void runNow(string id)
        {
            var m = Store.Find(id);
            if (m != null) Engine.Run(m);
        }

        public string apps() => JsonConvert.SerializeObject(AppList.All().Select(a => new { a.pkg, a.label }));

        public static bool AutoStart()
        {
            using (var k = Registry.CurrentUser.OpenSubKey(RunKey)) return k?.GetValue("MacroAlmaateeq") != null;
        }

        public string perms()
        {
            // مفاتيح أندرويد كلها صحيحة هنا حتى لا تظهر تنبيهاتها؛ ولويندوز مفتاحان خاصان.
            var o = new JObject();
            foreach (var k in new[] { "access", "exact", "overlay", "dnd", "write", "battery", "notif", "location", "bt" }) o[k] = true;
            o["honor"] = false;
            o["autostart"] = AutoStart();
            o["voice"] = Engine.HasArabicVoice();
            return o.ToString(Formatting.None);
        }

        public void ask(string which)
        {
            switch (which)
            {
                case "autostart":
                    using (var k = Registry.CurrentUser.CreateSubKey(RunKey))
                    {
                        if (AutoStart()) k.DeleteValue("MacroAlmaateeq", false);
                        else k.SetValue("MacroAlmaateeq", "\"" + Application_.Exe + "\" --tray");
                    }
                    form.BeginInvoke((Action)(() => form.Refresh_()));
                    break;
                case "voice":
                    try { Process.Start(new ProcessStartInfo("ms-settings:regionlanguage") { UseShellExecute = true }); } catch { }
                    break;
            }
        }
    }

    static class Application_
    {
        public static string Exe => Process.GetCurrentProcess().MainModule.FileName;
    }
}
