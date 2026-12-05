using System;
using System.Drawing;
using System.Runtime.InteropServices;

namespace MacroAlmaateeq
{
    static class Native
    {
        [DllImport("user32.dll")] public static extern bool LockWorkStation();
        [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
        [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
        [DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr h, int msg, IntPtr w, IntPtr l);
        [DllImport("user32.dll")] public static extern void mouse_event(uint f, int dx, int dy, uint d, UIntPtr e);
        [DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint f);

        /// يوقظ الشاشة: رسالة تشغيل الشاشة وحركة فأرة لا تُرى.
        public static void Wake()
        {
            SendMessage((IntPtr)0xffff, 0x0112, (IntPtr)0xF170, (IntPtr)(-1));
            mouse_event(0x0001, 1, 0, 0, UIntPtr.Zero);
            mouse_event(0x0001, -1, 0, 0, UIntPtr.Zero);
            SetThreadExecutionState(0x00000002 | 0x00000001);
        }

        // ———— مستوى الصوت (Core Audio) ————
        [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class MMDeviceEnumerator { }

        [Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        interface IMMDeviceEnumerator
        {
            int NotImpl1();
            [PreserveSig] int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice ppDevice);
        }

        [Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        interface IMMDevice
        {
            [PreserveSig] int Activate(ref Guid iid, int dwClsCtx, IntPtr pActivationParams, [MarshalAs(UnmanagedType.IUnknown)] out object ppInterface);
        }

        [Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        interface IAudioEndpointVolume
        {
            int RegisterControlChangeNotify(IntPtr p);
            int UnregisterControlChangeNotify(IntPtr p);
            int GetChannelCount(out int c);
            int SetMasterVolumeLevel(float level, Guid ctx);
            int SetMasterVolumeLevelScalar(float level, Guid ctx);
            int GetMasterVolumeLevel(out float level);
            int GetMasterVolumeLevelScalar(out float level);
            int SetChannelVolumeLevel(uint ch, float level, Guid ctx);
            int SetChannelVolumeLevelScalar(uint ch, float level, Guid ctx);
            int GetChannelVolumeLevel(uint ch, out float level);
            int GetChannelVolumeLevelScalar(uint ch, out float level);
            int SetMute([MarshalAs(UnmanagedType.Bool)] bool mute, Guid ctx);
            int GetMute(out bool mute);
        }

        static IAudioEndpointVolume Endpoint()
        {
            var en = (IMMDeviceEnumerator)new MMDeviceEnumerator();
            Marshal.ThrowExceptionForHR(en.GetDefaultAudioEndpoint(0, 1, out var dev));
            var iid = typeof(IAudioEndpointVolume).GUID;
            Marshal.ThrowExceptionForHR(dev.Activate(ref iid, 23, IntPtr.Zero, out var o));
            return (IAudioEndpointVolume)o;
        }

        public static void SetVolume(int percent)
        {
            var ep = Endpoint();
            ep.SetMute(false, Guid.Empty);
            ep.SetMasterVolumeLevelScalar(Math.Max(0, Math.Min(100, percent)) / 100f, Guid.Empty);
        }

        public static void SetMute(bool mute) => Endpoint().SetMute(mute, Guid.Empty);

        // ———— أيقونات التطبيقات من مجلد التطبيقات في ويندوز ————
        [DllImport("shell32.dll", CharSet = CharSet.Unicode, PreserveSig = false)]
        static extern void SHCreateItemFromParsingName(string path, IntPtr pbc, [In] ref Guid riid, [MarshalAs(UnmanagedType.Interface)] out IShellItemImageFactory ppv);

        [ComImport, Guid("bcc18b79-ba16-442f-80c4-8a59c30c463b"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        interface IShellItemImageFactory
        {
            [PreserveSig] int GetImage(SIZE size, int flags, out IntPtr phbm);
        }

        [StructLayout(LayoutKind.Sequential)] struct SIZE { public int cx, cy; public SIZE(int x, int y) { cx = x; cy = y; } }

        [DllImport("gdi32.dll")] static extern bool DeleteObject(IntPtr h);

        public static Bitmap ShellIcon(string parsingName, int size)
        {
            var iid = typeof(IShellItemImageFactory).GUID;
            SHCreateItemFromParsingName(parsingName, IntPtr.Zero, ref iid, out var f);
            if (f.GetImage(new SIZE(size, size), 0, out var hbm) != 0) return null;
            try
            {
                // نحفظ الشفافية: نقرأ بكسلات الصورة 32 بت كما هي.
                using (var src = Image.FromHbitmap(hbm))
                {
                    var bmp = new Bitmap(src.Width, src.Height, System.Drawing.Imaging.PixelFormat.Format32bppArgb);
                    var r = new Rectangle(0, 0, src.Width, src.Height);
                    var sd = src.LockBits(r, System.Drawing.Imaging.ImageLockMode.ReadOnly, src.PixelFormat);
                    var dd = bmp.LockBits(r, System.Drawing.Imaging.ImageLockMode.WriteOnly, bmp.PixelFormat);
                    var buf = new byte[sd.Stride * src.Height];
                    Marshal.Copy(sd.Scan0, buf, 0, buf.Length);
                    Marshal.Copy(buf, 0, dd.Scan0, Math.Min(buf.Length, dd.Stride * src.Height));
                    src.UnlockBits(sd); bmp.UnlockBits(dd);
                    return bmp;
                }
            }
            finally { DeleteObject(hbm); }
        }
    }
}
