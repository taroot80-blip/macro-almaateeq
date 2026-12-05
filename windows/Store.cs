using System;
using System.Collections.Generic;
using System.IO;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;

namespace MacroAlmaateeq
{
    /// يحفظ الماكروهات والسجل والإعدادات في ملف واحد داخل AppData.
    static class Store
    {
        static readonly object Lock = new object();
        static readonly string Dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "MacroAlmaateeq");
        static readonly string File_ = Path.Combine(Dir, "data.json");
        static Dictionary<string, string> data;

        static Dictionary<string, string> D
        {
            get
            {
                if (data != null) return data;
                try { data = JsonConvert.DeserializeObject<Dictionary<string, string>>(File.ReadAllText(File_)); } catch { }
                return data ?? (data = new Dictionary<string, string>());
            }
        }

        public static string Get(string k, string def = "")
        {
            lock (Lock) return D.TryGetValue(k, out var v) ? v : def;
        }

        public static void Put(string k, string v)
        {
            lock (Lock)
            {
                D[k] = v;
                Directory.CreateDirectory(Dir);
                var tmp = File_ + ".tmp";
                File.WriteAllText(tmp, JsonConvert.SerializeObject(D));
                if (File.Exists(File_)) File.Replace(tmp, File_, null); else File.Move(tmp, File_);
            }
        }

        public static JArray Macros()
        {
            try { return JArray.Parse(Get("macros", "[]")); } catch { return new JArray(); }
        }

        public static List<JObject> Enabled(string type)
        {
            var list = new List<JObject>();
            foreach (var t in Macros())
            {
                if (!(t is JObject m)) continue;
                if (m.Value<bool?>("on") == false) continue;
                if ((string)m["trigger"]?["type"] == type) list.Add(m);
            }
            return list;
        }

        public static JObject Find(string id)
        {
            foreach (var t in Macros()) if (t is JObject m && (string)m["id"] == id) return m;
            return null;
        }

        public static void Log(string name, string note)
        {
            lock (Lock)
            {
                JArray l;
                try { l = JArray.Parse(Get("log", "[]")); } catch { l = new JArray(); }
                var n = new JArray { new JObject { ["t"] = DateTimeOffset.Now.ToUnixTimeMilliseconds(), ["name"] = name, ["note"] = note } };
                for (int i = 0; i < l.Count && i < 29; i++) n.Add(l[i]);
                Put("log", n.ToString(Formatting.None));
            }
        }
    }
}
