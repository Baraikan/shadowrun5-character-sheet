using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Threading;
using System.Windows.Forms;
using System.Management;
using Microsoft.Win32;

namespace ShadowrunSheetLauncher
{
    internal static class Program
    {
        private const string AppTitle = "Теневой лист — Shadowrun 5";
        private const int Port = 48731;

        private static readonly Dictionary<string, byte[]> Assets = new Dictionary<string, byte[]>(StringComparer.OrdinalIgnoreCase);
        private static TcpListener listener;
        private static volatile bool running = true;
        private static readonly string debugLogPath = Environment.GetEnvironmentVariable("SR5_DEBUG_LOG");

        private static void Log(string message)
        {
            if (String.IsNullOrEmpty(debugLogPath)) return;
            try { File.AppendAllText(debugLogPath, DateTime.Now.ToString("HH:mm:ss.fff") + " " + message + "\r\n"); }
            catch { }
        }

        [STAThread]
        private static int Main(string[] args)
        {
            try
            {
                Application.EnableVisualStyles();
                Log("main start");

                string browser = FindBrowser();
                Log("browser=" + (browser == null ? "(null)" : browser));
                if (browser == null)
                {
                    ShowError("Не найден Google Chrome, Opera или Microsoft Edge. Установите браузер и запустите снова.");
                    return 1;
                }

                string storage = ResolveStorageDir();
                Log("storage=" + (storage == null ? "(null)" : storage));
                if (storage == null)
                {
                    ShowError("Не удалось создать папку для сохранений в LocalAppData или TEMP.\nПроверьте права доступа.");
                    return 1;
                }

                string browserFileName = Path.GetFileName(browser).ToLowerInvariant();
                string browserPathLower = browser.ToLowerInvariant();
                string browserKey = browserFileName.Contains("chrome")
                    ? "chrome"
                    : (browserPathLower.Contains("opera") ? "opera" : "edge");
                string profile = Path.Combine(storage, "browser-profile-" + browserKey);
                Directory.CreateDirectory(profile);

                LoadAssets();

                listener = new TcpListener(IPAddress.Loopback, Port);
                listener.Start();
                Log("listener started");
                Thread serverThread = new Thread(ServerLoop);
                serverThread.IsBackground = true;
                serverThread.Start();
                // Дать серверу прогреться до первого запроса окна браузера.
                Thread.Sleep(300);

                string url = "http://127.0.0.1:" + Port + "/index.html";
                ProcessStartInfo start = new ProcessStartInfo();
                start.FileName = browser;
                // Opera (включая GX) не открывает --app как отдельное окно,
                // поэтому для неё используем обычное новое окно с нужной страницей.
                start.Arguments = (browserKey == "opera" ? "--new-window " + url : "--app=" + url)
                    + " --user-data-dir=\"" + profile + "\""
                    + " --window-size=1440,950"
                    + " --no-sandbox"
                    + " --test-type"
                    + " --no-first-run --no-default-browser-check";
                // Запускаем браузер напрямую. Некоторые версии Edge при уже
                // открытом основном браузере передают окно другому процессу
                // и сразу завершаются, поэтому одной только WaitForExit мало.
                start.UseShellExecute = false;

                Log("starting browser args=" + start.Arguments);
                Process browserProcess = Process.Start(start);
                Log("browser started id=" + (browserProcess == null ? "null" : browserProcess.Id.ToString()));
                if (browserProcess == null)
                {
                    ShowError("Не удалось запустить окно браузера.");
                    return 1;
                }
                DateTime launchedAt = DateTime.Now;
                bool browserSeen = false;
                while (true)
                {
                    if (IsBrowserUsingProfile(profile))
                    {
                        browserSeen = true;
                        Thread.Sleep(500);
                        continue;
                    }
                    if (!browserProcess.HasExited)
                    {
                        Thread.Sleep(500);
                        continue;
                    }
                    // Если WMI ещё не успел увидеть процесс, даём браузеру
                    // несколько секунд на запуск/передачу окна.
                    if (!browserSeen && (DateTime.Now - launchedAt).TotalSeconds < 8)
                    {
                        Thread.Sleep(250);
                        continue;
                    }
                    break;
                }
                try { Log("browser exited code=" + browserProcess.ExitCode); } catch { }
                Log("main returning 0");
                return 0;
            }
            catch (SocketException)
            {
                ShowError("Программа уже запущена или порт " + Port + " занят другим приложением.");
                return 1;
            }
            catch (Exception error)
            {
                Log("EXCEPTION: " + error.ToString());
                ShowError("Не удалось запустить приложение:\n" + error.Message);
                return 1;
            }
            finally
            {
                Log("finally stopping listener");
                running = false;
                if (listener != null)
                {
                    try { listener.Stop(); } catch { }
                }
            }
        }

        private static void ShowError(string message)
        {
            MessageBox.Show(message, AppTitle, MessageBoxButtons.OK, MessageBoxIcon.Error);
        }

        private static bool IsBrowserUsingProfile(string profile)
        {
            try
            {
                using (ManagementObjectSearcher searcher = new ManagementObjectSearcher(
                    "SELECT CommandLine FROM Win32_Process WHERE Name='msedge.exe' OR Name='chrome.exe' OR Name='opera.exe' OR Name='opera_gx.exe'"))
                using (ManagementObjectCollection results = searcher.Get())
                {
                    foreach (ManagementBaseObject item in results)
                    {
                        string commandLine = Convert.ToString(item["CommandLine"]);
                        if (!String.IsNullOrEmpty(commandLine)
                            && commandLine.IndexOf(profile, StringComparison.OrdinalIgnoreCase) >= 0)
                        {
                            return true;
                        }
                    }
                }
            }
            catch { }
            return false;
        }

        private static byte[] LoadAsset(string resourceName)
        {
            using (Stream stream = typeof(Program).Assembly.GetManifestResourceStream(resourceName))
            {
                if (stream == null)
                {
                    throw new InvalidOperationException("В exe не найден встроенный ресурс: " + resourceName);
                }
                using (MemoryStream buffer = new MemoryStream())
                {
                    stream.CopyTo(buffer);
                    return buffer.ToArray();
                }
            }
        }

        private static void LoadAssets()
        {
            byte[] index = LoadAsset("index.html");
            byte[] styles = LoadAsset("styles.css");
            byte[] script = LoadAsset("app.js");
            byte[] catalog = LoadAsset("catalog.js");
            byte[] lifeModules = LoadAsset("life-modules.js");
            Assets["/"] = index;
            Assets["/index.html"] = index;
            Assets["/styles.css"] = styles;
            Assets["/app.js"] = script;
            Assets["/data/catalog.js"] = catalog;
            Assets["/data/life-modules.js"] = lifeModules;
        }

        private static void ServerLoop()
        {
            while (running)
            {
                TcpClient client = null;
                try
                {
                    client = listener.AcceptTcpClient();
                }
                catch
                {
                    break;
                }
                ThreadPool.QueueUserWorkItem(delegate(object state) { HandleClient((TcpClient)state); }, client);
            }
        }

        private static void HandleClient(TcpClient client)
        {
            try
            {
                using (client)
                {
                    client.ReceiveTimeout = 5000;
                    client.SendTimeout = 5000;
                    NetworkStream stream = client.GetStream();
                    byte[] buffer = new byte[16384];
                    int total = 0;
                    while (total < buffer.Length)
                    {
                        int read = stream.Read(buffer, total, buffer.Length - total);
                        if (read <= 0) break;
                        total += read;
                        string probe = Encoding.ASCII.GetString(buffer, 0, total);
                        if (probe.IndexOf("\r\n\r\n", StringComparison.Ordinal) >= 0) break;
                    }
                    string request = Encoding.ASCII.GetString(buffer, 0, total);
                    string[] lines = request.Split(new string[] { "\r\n" }, StringSplitOptions.None);
                    string[] parts = lines[0].Split(' ');
                    string rawPath = parts.Length > 1 ? parts[1] : "/";
                    int query = rawPath.IndexOf('?');
                    if (query >= 0) rawPath = rawPath.Substring(0, query);
                    string path = Uri.UnescapeDataString(rawPath);
                    if (path.Length == 0) path = "/";

                    byte[] body;
                    string contentType;
                    int status = 200;
                    if (Assets.TryGetValue(path, out body))
                    {
                        if (path.EndsWith(".css", StringComparison.OrdinalIgnoreCase)) contentType = "text/css; charset=utf-8";
                        else if (path.EndsWith(".js", StringComparison.OrdinalIgnoreCase)) contentType = "application/javascript; charset=utf-8";
                        else contentType = "text/html; charset=utf-8";
                    }
                    else
                    {
                        status = 404;
                        body = Encoding.UTF8.GetBytes("Not found");
                        contentType = "text/plain; charset=utf-8";
                    }

                    string header = "HTTP/1.1 " + status + (status == 200 ? " OK" : " Not Found") + "\r\n"
                        + "Content-Type: " + contentType + "\r\n"
                        + "Content-Length: " + body.Length + "\r\n"
                        + "Cache-Control: no-store\r\n"
                        + "Connection: close\r\n"
                        + "\r\n";
                    byte[] headerBytes = Encoding.ASCII.GetBytes(header);
                    stream.Write(headerBytes, 0, headerBytes.Length);
                    stream.Write(body, 0, body.Length);
                    stream.Flush();
                }
            }
            catch
            {
                // Браузер может закрыть соединение раньше ответа — это нормально.
            }
        }

        private static string FindBrowser()
        {
            string pf = Environment.GetEnvironmentVariable("ProgramFiles") ?? @"C:\Program Files";
            string pf86 = Environment.GetEnvironmentVariable("ProgramFiles(x86)") ?? @"C:\Program Files (x86)";
            string local = Environment.GetEnvironmentVariable("LOCALAPPDATA") ?? "";
            string force = (Environment.GetEnvironmentVariable("SR5_FORCE_BROWSER") ?? "").Trim().ToLowerInvariant();

            List<string> chrome = new List<string>();
            chrome.Add(Path.Combine(pf, @"Google\Chrome\Application\chrome.exe"));
            chrome.Add(Path.Combine(pf86, @"Google\Chrome\Application\chrome.exe"));
            chrome.Add(Path.Combine(local, @"Google\Chrome\Application\chrome.exe"));
            List<string> opera = new List<string>();
            opera.Add(Path.Combine(local, @"Programs\Opera\opera.exe"));
            opera.Add(Path.Combine(pf, @"Opera\opera.exe"));
            opera.Add(Path.Combine(pf86, @"Opera\opera.exe"));
            opera.Add(Path.Combine(local, @"Programs\Opera\launcher.exe"));
            opera.Add(Path.Combine(local, @"Programs\Opera GX\opera.exe"));
            opera.Add(Path.Combine(pf, @"Opera GX\opera.exe"));
            opera.Add(Path.Combine(pf86, @"Opera GX\opera.exe"));
            List<string> edge = new List<string>();
            edge.Add(Path.Combine(pf86, @"Microsoft\Edge\Application\msedge.exe"));
            edge.Add(Path.Combine(pf, @"Microsoft\Edge\Application\msedge.exe"));
            edge.Add(Path.Combine(local, @"Microsoft\Edge\Application\msedge.exe"));

            List<string> candidates = new List<string>();
            if (force == "edge") { candidates.AddRange(edge); candidates.AddRange(chrome); candidates.AddRange(opera); }
            else if (force == "opera") { candidates.AddRange(opera); candidates.AddRange(chrome); candidates.AddRange(edge); }
            else { candidates.AddRange(chrome); candidates.AddRange(opera); candidates.AddRange(edge); }
            foreach (string candidate in candidates)
            {
                if (File.Exists(candidate)) return candidate;
            }

            string[] appPaths;
            if (force == "edge") appPaths = new string[] { "msedge.exe", "chrome.exe", "opera.exe" };
            else if (force == "opera") appPaths = new string[] { "opera.exe", "chrome.exe", "msedge.exe" };
            else appPaths = new string[] { "chrome.exe", "opera.exe", "msedge.exe" };
            foreach (string exeName in appPaths)
            {
                string fromRegistry = ReadAppPath(exeName);
                if (fromRegistry != null && File.Exists(fromRegistry)) return fromRegistry;
            }
            return null;
        }

        private static string ReadAppPath(string exeName)
        {
            try
            {
                string keyPath = @"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\" + exeName;
                using (RegistryKey key = Registry.CurrentUser.OpenSubKey(keyPath))
                {
                    if (key != null)
                    {
                        object value = key.GetValue(null);
                        if (value != null) return Convert.ToString(value);
                    }
                }
                using (RegistryKey key = Registry.LocalMachine.OpenSubKey(keyPath))
                {
                    if (key != null)
                    {
                        object value = key.GetValue(null);
                        if (value != null) return Convert.ToString(value);
                    }
                }
            }
            catch { }
            return null;
        }

        private static string ResolveStorageDir()
        {
            List<string> candidates = new List<string>();
            string overridden = Environment.GetEnvironmentVariable("SR5_STORAGE_DIR");
            if (!String.IsNullOrEmpty(overridden)) candidates.Add(overridden);
            string local = Environment.GetEnvironmentVariable("LOCALAPPDATA");
            if (!String.IsNullOrEmpty(local)) candidates.Add(Path.Combine(local, "ShadowrunSheet5"));
            string temp = Path.GetTempPath();
            if (!String.IsNullOrEmpty(temp)) candidates.Add(Path.Combine(temp, "ShadowrunSheet5"));
            try
            {
                string exeDir = Path.GetDirectoryName(Application.ExecutablePath);
                if (!String.IsNullOrEmpty(exeDir)) candidates.Add(Path.Combine(exeDir, "ShadowrunSheet5-profile"));
            }
            catch { }

            foreach (string candidate in candidates)
            {
                try
                {
                    Directory.CreateDirectory(candidate);
                    string probe = Path.Combine(candidate, ".write-test");
                    File.WriteAllText(probe, "ok");
                    File.Delete(probe);
                    return candidate;
                }
                catch { }
            }
            return null;
        }
    }
}
