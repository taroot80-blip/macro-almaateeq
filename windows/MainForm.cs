using System;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace MacroAlmaateeq
{
    public class MainForm : Form
    {
        readonly WebView2 web = new WebView2 { Dock = DockStyle.Fill };
        public bool Exiting;
        bool hintShown;
        public Action<string, string> Balloon;

        public MainForm()
        {
            Text = "ماكرو المعاتيق";
            Icon = new Icon(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "app.ico"));
            ClientSize = new Size(460, 860);
            MinimumSize = new Size(380, 600);
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Color.FromArgb(11, 8, 5);
            web.DefaultBackgroundColor = BackColor;
            Controls.Add(web);
            Load += async (s, e) => await Init();
            FormClosing += (s, e) =>
            {
                if (Exiting || e.CloseReason != CloseReason.UserClosing) return;
                e.Cancel = true;
                Hide();
                if (!hintShown) { hintShown = true; Balloon?.Invoke("ماكرو المعاتيق ما زال يعمل", "تجده بجانب الساعة. ماكروهاتك تعمل في وقتها."); }
            };
        }

        async System.Threading.Tasks.Task Init()
        {
            try
            {
                var data = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "MacroAlmaateeq", "WebView2");
                var env = await CoreWebView2Environment.CreateAsync(null, data);
                await web.EnsureCoreWebView2Async(env);
            }
            catch
            {
                if (MessageBox.Show("يحتاج البرنامج «Microsoft Edge WebView2». هل تريد تنزيله الآن؟", "ماكرو المعاتيق",
                        MessageBoxButtons.YesNo, MessageBoxIcon.Information, MessageBoxDefaultButton.Button1,
                        MessageBoxOptions.RtlReading | MessageBoxOptions.RightAlign) == DialogResult.Yes)
                    Process.Start(new ProcessStartInfo("https://go.microsoft.com/fwlink/p/?LinkId=2124703") { UseShellExecute = true });
                return;
            }
            var core = web.CoreWebView2;
            core.Settings.AreDevToolsEnabled = false;
            core.Settings.IsStatusBarEnabled = false;
            core.Settings.AreDefaultContextMenusEnabled = false;
            core.Settings.IsZoomControlEnabled = false;
            core.AddHostObjectToScript("M", new Bridge(this));
            await core.AddScriptToExecuteOnDocumentCreatedAsync("window.M = chrome.webview.hostObjects.sync.M;");
            core.SetVirtualHostNameToFolderMapping("app.macro", Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "www"), CoreWebView2HostResourceAccessKind.Allow);
            core.AddWebResourceRequestedFilter("https://icon.macro/*", CoreWebView2WebResourceContext.All);
            core.WebResourceRequested += (s, e) =>
            {
                var pkg = Uri.UnescapeDataString(new Uri(e.Request.Uri).AbsolutePath.TrimStart('/'));
                var ms = new MemoryStream();
                try { using (var b = Native.ShellIcon("shell:AppsFolder\\" + pkg, 64)) b?.Save(ms, ImageFormat.Png); } catch { }
                ms.Position = 0;
                e.Response = core.Environment.CreateWebResourceResponse(ms, 200, "OK", "Content-Type: image/png\r\nCache-Control: max-age=86400");
            };
            core.Navigate("https://app.macro/index.html");
        }

        public void PaintTheme(bool light)
        {
            BackColor = light ? Color.FromArgb(246, 247, 245) : Color.FromArgb(11, 8, 5);
            if (web.CoreWebView2 != null) web.DefaultBackgroundColor = BackColor;
        }

        public void Refresh_() { web.CoreWebView2?.ExecuteScriptAsync("window.refresh&&refresh()"); }

        public void ShowUp()
        {
            Show();
            if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal;
            Activate();
            Refresh_();
        }

        protected override void OnActivated(EventArgs e) { base.OnActivated(e); Refresh_(); }
    }
}
