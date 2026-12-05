using System;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Threading;
using System.Windows.Forms;

namespace MacroAlmaateeq
{
    static class Program
    {
        [STAThread]
        static void Main(string[] args)
        {
            // نسخة واحدة فقط؛ والثانية توقظ الأولى وتُظهر نافذتها.
            var mutex = new Mutex(true, "MacroAlmaateeq.single", out bool first);
            var show = new EventWaitHandle(false, EventResetMode.AutoReset, "MacroAlmaateeq.show");
            if (!first) { show.Set(); return; }

            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            var form = new MainForm();
            var menu = new ContextMenuStrip { RightToLeft = RightToLeft.Yes };
            var tray = new NotifyIcon
            {
                Icon = new Icon(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "app.ico")),
                Text = "ماكرو المعاتيق",
                Visible = true,
                ContextMenuStrip = menu
            };
            menu.Items.Add("افتح ماكرو المعاتيق", null, (s, e) => form.ShowUp());
            menu.Items.Add("سجل التنفيذ", null, (s, e) => form.ShowUp());
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add("إيقاف البرنامج نهائيًا", null, (s, e) => { form.Exiting = true; tray.Visible = false; Application.Exit(); });
            tray.DoubleClick += (s, e) => form.ShowUp();

            form.Balloon = (t, b) => tray.ShowBalloonTip(5000, t, b, ToolTipIcon.Info);
            Engine.Notify = (t, b) => form.BeginInvoke((Action)(() => tray.ShowBalloonTip(8000, t, b, ToolTipIcon.Info)));

            new Thread(() => { while (show.WaitOne()) form.BeginInvoke((Action)form.ShowUp); }) { IsBackground = true }.Start();

            Triggers.Start();

            // التشغيل مع ويندوز يمرّر --tray فيبدأ مخفيًا بجانب الساعة.
            bool hidden = args.Any(a => a == "--tray");
            if (!hidden) form.Show();
            else { var h = form.Handle; } // ينشئ النافذة مخفية لتعمل BeginInvoke
            Application.Run();
            GC.KeepAlive(mutex);
        }
    }
}
