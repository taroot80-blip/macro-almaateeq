using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;

namespace MacroAlmaateeq
{
    /// قائمة التطبيقات كما في قائمة ابدأ (برامج سطح المكتب وتطبيقات المتجر معًا).
    /// معرّف التطبيق pkg هو اسمه في shell:AppsFolder، وبه يُفتح ويُغلق.
    static class AppList
    {
        public class App { public string pkg, label; }

        static List<App> cache;
        static DateTime cacheAt;

        public static List<App> All()
        {
            if (cache != null && (DateTime.Now - cacheAt).TotalMinutes < 5) return cache;
            var list = new List<App>();
            try
            {
                var shell = Activator.CreateInstance(Type.GetTypeFromProgID("Shell.Application"));
                dynamic folder = ((dynamic)shell).NameSpace("shell:::{4234d49b-0245-4df3-b780-3893943456e1}");
                foreach (dynamic item in folder.Items())
                {
                    string name = item.Name, path = item.Path;
                    if (string.IsNullOrWhiteSpace(name) || string.IsNullOrWhiteSpace(path)) continue;
                    if (path.EndsWith(".url", StringComparison.OrdinalIgnoreCase) || path.StartsWith("http", StringComparison.OrdinalIgnoreCase)) continue;
                    var low = name.ToLowerInvariant();
                    if (low.Contains("uninstall") || name.Contains("إزالة")) continue;
                    list.Add(new App { pkg = path, label = name });
                }
            }
            catch { }
            var ar = System.Globalization.CultureInfo.GetCultureInfo("ar");
            cache = list.GroupBy(a => a.pkg).Select(g => g.First())
                .OrderBy(a => a.label, StringComparer.Create(ar, true)).ToList();
            cacheAt = DateTime.Now;
            return cache;
        }

        static readonly Dictionary<string, Environment.SpecialFolder> Known = new Dictionary<string, Environment.SpecialFolder>(StringComparer.OrdinalIgnoreCase)
        {
            ["{6D809377-6AF0-444B-8957-A3773F02200E}"] = Environment.SpecialFolder.ProgramFiles,
            ["{7C5A40EF-A0FB-4BFC-874A-C0F2E0B9FA8E}"] = Environment.SpecialFolder.ProgramFilesX86,
            ["{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}"] = Environment.SpecialFolder.System,
            ["{F38BF404-1D43-42F2-9305-67DE0B28FC23}"] = Environment.SpecialFolder.Windows,
        };

        /// مسار الملف التنفيذي إن كان التطبيق من برامج سطح المكتب.
        public static string ExePath(string pkg)
        {
            if (string.IsNullOrEmpty(pkg)) return null;
            var p = pkg;
            if (p.StartsWith("{"))
            {
                int i = p.IndexOf('}');
                if (i > 0 && Known.TryGetValue(p.Substring(0, i + 1), out var sf))
                    p = Path.Combine(Environment.GetFolderPath(sf), p.Substring(i + 1).TrimStart('\\'));
            }
            return p.EndsWith(".exe", StringComparison.OrdinalIgnoreCase) ? p : null;
        }

        /// هل هذه العملية تخص التطبيق؟ بالاسم لبرامج سطح المكتب، وبمجلد الحزمة لتطبيقات المتجر.
        public static bool Owns(string pkg, Process p)
        {
            var exe = ExePath(pkg);
            if (exe != null) return string.Equals(p.ProcessName, Path.GetFileNameWithoutExtension(exe), StringComparison.OrdinalIgnoreCase);
            int bang = pkg.IndexOf('!');
            if (bang < 0) return false;
            var family = pkg.Substring(0, bang).Split('_')[0];
            try
            {
                var path = p.MainModule?.FileName ?? "";
                return path.IndexOf("\\WindowsApps\\" + family + "_", StringComparison.OrdinalIgnoreCase) >= 0;
            }
            catch { return false; }
        }

        public static void Open(string pkg)
        {
            var exe = ExePath(pkg);
            if (exe != null && File.Exists(exe)) Process.Start(new ProcessStartInfo(exe) { UseShellExecute = true, WorkingDirectory = Path.GetDirectoryName(exe) });
            else Process.Start(new ProcessStartInfo("explorer.exe", "shell:AppsFolder\\" + pkg) { UseShellExecute = true });
        }

        /// إغلاق لطيف أولًا (كأنك ضغطت ×)، ثم إنهاء ما بقي بعد ثلاث ثوانٍ.
        public static int Close(string pkg)
        {
            var mine = Process.GetProcesses().Where(p => { try { return Owns(pkg, p); } catch { return false; } }).ToList();
            foreach (var p in mine) { try { p.CloseMainWindow(); } catch { } }
            System.Threading.Thread.Sleep(3000);
            int n = 0;
            foreach (var p in mine)
            {
                try { if (!p.HasExited) p.Kill(); n++; } catch { }
            }
            return n;
        }
    }
}
