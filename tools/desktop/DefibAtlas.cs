// Adapted from Medical Alarm Atlas (2026). See Alarm-Atlas.LICENSE.txt.
// Framework WinForms desktop host for the public, standalone teaching page.
// No local server or privileged installer is needed.
using System;
using System.Diagnostics;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Text;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("Defib Atlas")]
[assembly: AssemblyProduct("Defib Atlas")]
[assembly: AssemblyDescription("Defibrillation protection | 防除颤试验离线培训")]
[assembly: AssemblyCopyright("© 2026 Medical Defib Atlas contributors")]
[assembly: AssemblyVersion("1.0.0.0")]

namespace DefibAtlas
{
    internal static class Portable
    {
        internal static readonly string Root = Path.Combine(
            Environment.GetEnvironmentVariable("LOCALAPPDATA") ??
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Defib Atlas");
        internal static readonly bool Chinese =
            CultureInfo.CurrentUICulture.TwoLetterISOLanguageName == "zh";
        internal static byte[] Course;

        [STAThread]
        private static void Main()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            try
            {
                Course = Resource("Defib-Atlas.html");
                AppDomain.CurrentDomain.AssemblyResolve += ResolveWebView;
                RunWindow();
            }
            catch (Exception error)
            {
                BrowserFallback(error);
            }
        }

        internal static byte[] Resource(string name)
        {
            using (Stream packed = Assembly.GetExecutingAssembly().GetManifestResourceStream(name))
            {
                if (packed == null) throw new InvalidDataException("Missing resource " + name);
                using (var gzip = new GZipStream(packed, CompressionMode.Decompress))
                using (var bytes = new MemoryStream())
                {
                    gzip.CopyTo(bytes);
                    return bytes.ToArray();
                }
            }
        }

        private static Assembly ResolveWebView(object sender, ResolveEventArgs args)
        {
            var name = new AssemblyName(args.Name).Name;
            if (name != "Microsoft.Web.WebView2.Core" && name != "Microsoft.Web.WebView2.WinForms")
                return null;
            return Assembly.Load(Resource(name + ".dll"));
        }

        // WebView2Loader is the only native SDK library. Keep the matching CPU build
        // in the current user's data folder, independent of where the EXE lives.
        private static string PrepareLoader()
        {
            string arch = IntPtr.Size == 4 ? "x86" :
                Environment.GetEnvironmentVariable("PROCESSOR_ARCHITECTURE") == "ARM64" ? "arm64" : "x64";
            string sdk = Encoding.ASCII.GetString(Resource("sdk-version"));
            string folder = Path.Combine(Root, "WebView2Loader", sdk, arch);
            StoreFile(folder, "WebView2Loader.dll", Resource(arch + ".loader"));
            return folder;
        }

        private static string StoreFile(string folder, string name, byte[] content)
        {
            Directory.CreateDirectory(folder);
            string path = Path.Combine(folder, name);
            if (File.Exists(path) && File.ReadAllBytes(path).SequenceEqual(content))
                return path;
            string pending = path + "." + Guid.NewGuid().ToString("N") + ".tmp";
            try
            {
                File.WriteAllBytes(pending, content);
                if (File.Exists(path)) File.Replace(pending, path, null);
                else File.Move(pending, path);
            }
            catch (IOException)
            {
                // A second launch may have populated this folder in the meantime.
                if (!File.Exists(path) || !File.ReadAllBytes(path).SequenceEqual(content)) throw;
            }
            finally
            {
                if (File.Exists(pending)) File.Delete(pending);
            }
            return path;
        }

        [MethodImpl(MethodImplOptions.NoInlining)]
        private static void RunWindow()
        {
            CoreWebView2Environment.SetLoaderDllFolderPath(PrepareLoader());
            using (var form = new AtlasWindow()) Application.Run(form);
        }

        internal static void BrowserFallback(Exception error)
        {
            string message = Chinese
                ? "独立窗口需要可用的 Microsoft Edge WebView2。是否用浏览器打开内置的离线网页？"
                : "The desktop window requires Microsoft Edge WebView2. Open the built-in offline page in your browser?";
            if (Course != null && MessageBox.Show(message, "Defib Atlas",
                    MessageBoxButtons.YesNo, MessageBoxIcon.Information) == DialogResult.Yes)
            {
                try
                {
                    string file = StoreFile(Path.Combine(Root, "Browser"), "Defib-Atlas.html", Course);
                    Process.Start(new ProcessStartInfo(file) { UseShellExecute = true });
                    return;
                }
                catch (Exception failed) { error = failed; }
            }
            else if (Course != null) return;
            string help = Chinese
                ? "无法打开课程。请改用分享包里的 Defib-Atlas.html。"
                : "Could not open the course. Use Defib-Atlas.html from the web edition.";
            MessageBox.Show(help + Environment.NewLine + error.Message, "Defib Atlas",
                MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }

    internal sealed class AtlasWindow : Form
    {
        private const string Origin = "https://defib-atlas.invalid/";
        private const string CopyUrl = Origin + "Defib-Atlas.html";
        private static readonly string[] PublicLinks = {
            "std.samr.gov.cn", "www.iso.org", "webstore.iec.ch", "www.medteq.net",
            "github.com", "eliolai.github.io"
        };
        private readonly WebView2 view = new WebView2();
        private readonly Label loading = new Label();
        private bool ready, closing, checking;

        internal AtlasWindow()
        {
            Text = "Defib Atlas";
            Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            BackColor = Color.White;
            MinimumSize = new Size(660, 480);
            Size = new Size(1400, 900);
            StartPosition = FormStartPosition.CenterScreen;
            WindowState = FormWindowState.Maximized;
            loading.Text = Portable.Chinese ? "正在打开离线课程…" : "Opening offline lessons…";
            loading.TextAlign = ContentAlignment.MiddleCenter;
            loading.Font = new Font("Microsoft YaHei UI", 11);
            loading.ForeColor = Color.FromArgb(0, 110, 101);
            loading.Dock = view.Dock = DockStyle.Fill;
            Controls.Add(loading);
            Controls.Add(view);
            loading.BringToFront();
            Shown += LoadLessons;
            FormClosing += SaveProgress;
        }

        private async void LoadLessons(object sender, EventArgs e)
        {
            try
            {
                var environment = await CoreWebView2Environment.CreateAsync(
                    null, Path.Combine(Portable.Root, "Profile"),
                    new CoreWebView2EnvironmentOptions("--disable-background-networking --disable-sync"));
                if (IsDisposed) return;
                await view.EnsureCoreWebView2Async(environment);
                if (IsDisposed) return;
                var core = view.CoreWebView2;
                core.Settings.AreHostObjectsAllowed = false;
                core.Settings.IsPasswordAutosaveEnabled = false;
                core.Settings.IsGeneralAutofillEnabled = false;
                core.Settings.AreDefaultContextMenusEnabled = false;
                core.Settings.IsWebMessageEnabled = false;
                core.Settings.IsStatusBarEnabled = false;
                view.AllowExternalDrop = false;
                core.PermissionRequested += (s, args) => args.State = CoreWebView2PermissionState.Deny;
                core.NavigationStarting += (s, args) => args.Cancel = !IsLesson(args.Uri);
                core.NewWindowRequested += OpenLink;
                core.AddWebResourceRequestedFilter("*", CoreWebView2WebResourceContext.All);
                core.WebResourceRequested += (s, args) =>
                {
                    bool course = IsLesson(args.Request.Uri) && args.Request.Method == "GET";
                    // The page and all its assets come from the embedded public file.
                    args.Response = environment.CreateWebResourceResponse(
                        course ? new MemoryStream(Portable.Course, false) : Stream.Null,
                        course ? 200 : 404, course ? "OK" : "Not Found",
                        "Content-Type: text/html; charset=utf-8\r\nCache-Control: no-store\r\n" +
                        "Content-Security-Policy: default-src 'none'; script-src 'unsafe-inline'; " +
                        "style-src 'unsafe-inline'; img-src data: blob:; media-src blob:; " +
                        "object-src 'none'; base-uri 'none'; form-action 'none'\r\n");
                };
                core.DocumentTitleChanged += (s, args) =>
                {
                    if (!String.IsNullOrWhiteSpace(core.DocumentTitle)) Text = core.DocumentTitle;
                };
                core.ContainsFullScreenElementChanged += (s, args) =>
                {
                    FormBorderStyle = core.ContainsFullScreenElement
                        ? FormBorderStyle.None : FormBorderStyle.Sizable;
                };
                core.NavigationCompleted += PageReady;
                core.Navigate(Origin);
            }
            catch (Exception error) { FallBack(error); }
        }

        private static bool IsLesson(string url)
        {
            Uri target;
            return Uri.TryCreate(url, UriKind.Absolute, out target) &&
                target.GetLeftPart(UriPartial.Path) == Origin;
        }

        private async void PageReady(object sender, CoreWebView2NavigationCompletedEventArgs args)
        {
            if (IsDisposed || closing) return;
            try
            {
                if (!args.IsSuccess) throw new IOException(args.WebErrorStatus.ToString());
                string script = "window.DefibPortable && window.DefibPortable.attachDesktop(" +
                    Encoding.UTF8.GetString(Portable.Resource("notices.json")) + ")";
                string result = await view.CoreWebView2.ExecuteScriptAsync(script);
                if (IsDisposed) return;
                if (result != "true") throw new InvalidDataException("Offline lesson did not initialize.");
                ready = true;
                loading.Hide();
                view.Focus();
            }
            catch (Exception error) { FallBack(error); }
        }

        private void OpenLink(object sender, CoreWebView2NewWindowRequestedEventArgs args)
        {
            args.Handled = true;
            if (!args.IsUserInitiated || !IsLesson(view.CoreWebView2.Source)) return;
            Uri uri;
            if (!Uri.TryCreate(args.Uri, UriKind.Absolute, out uri) || uri.Scheme != "https") return;
            bool copy = uri.AbsoluteUri == CopyUrl;
            if (!copy && (!PublicLinks.Contains(uri.Host) || !uri.IsDefaultPort || uri.UserInfo.Length != 0))
                return;
            // Run file pickers outside the WebView callback to avoid reentrancy.
            BeginInvoke(new Action(() =>
            {
                try
                {
                    if (copy)
                    {
                        using (var save = new SaveFileDialog())
                        {
                            save.FileName = "Defib-Atlas.html";
                            save.DefaultExt = "html";
                            save.Filter = "HTML (*.html)|*.html";
                            if (save.ShowDialog(this) == DialogResult.OK)
                                File.WriteAllBytes(save.FileName, Portable.Course);
                        }
                    }
                    else Process.Start(new ProcessStartInfo(uri.AbsoluteUri) { UseShellExecute = true });
                }
                catch (Exception error)
                {
                    MessageBox.Show(this, error.Message, "Defib Atlas", MessageBoxButtons.OK, MessageBoxIcon.Error);
                }
            }));
        }

        private async void SaveProgress(object sender, FormClosingEventArgs args)
        {
            if (!ready || closing || args.CloseReason != CloseReason.UserClosing) return;
            args.Cancel = true;
            if (checking) return;
            checking = true;
            try
            {
                // Save synchronously in the renderer before releasing the WebView.
                string saved = await view.CoreWebView2.ExecuteScriptAsync(
                    "window.DefibPortable && window.DefibPortable.flush()");
                if (IsDisposed) return;
                if (saved == "false")
                {
                    string message = Portable.Chinese
                        ? "本机存储不可用。请先导出需要保留的练习。仍要退出吗？"
                        : "Local storage is unavailable. Export practice before closing. Exit anyway?";
                    if (MessageBox.Show(this, message, "Defib Atlas", MessageBoxButtons.YesNo,
                            MessageBoxIcon.Warning, MessageBoxDefaultButton.Button2) != DialogResult.Yes)
                        return;
                }
            }
            catch (InvalidOperationException) { /* The renderer has already stopped. */ }
            catch (System.Runtime.InteropServices.COMException) { /* The window has been released. */ }
            finally { checking = false; }
            closing = true;
            BeginInvoke(new Action(Close));
        }

        private void FallBack(Exception error)
        {
            if (IsDisposed || closing) return;
            closing = true;
            Hide();
            Portable.BrowserFallback(error);
            Close();
        }
    }
}
