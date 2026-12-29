using System.IO;
using System.Windows;
using System.Windows.Threading;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.Wpf;

namespace NectraForma;
internal static class Program {
    [STAThread] public static int Main(string[] args) {
        bool smoke = args.Contains("--smoke-test");
        var app = new Application();
        var view = new WebView2();
        var win = new Window {
            Title="Nectra Forma 0.22.1", Width=1460, Height=950, MinWidth=800, MinHeight=600,
            Content=view, WindowStartupLocation=WindowStartupLocation.CenterScreen, ShowInTaskbar=!smoke
        };
        string profileRoot=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Nectra","Forma");
        string log=Path.Combine(profileRoot,smoke?$"startup-smoke-{Environment.ProcessId}.log":"startup.log");
        bool finished=false, ready=false, closing=false;
        void WriteStatus(string message) {
            try { Directory.CreateDirectory(profileRoot); File.WriteAllText(log,DateTimeOffset.Now+" "+message); } catch {}
            if(smoke) Console.Error.WriteLine(message);
        }
        var timer=new DispatcherTimer { Interval=TimeSpan.FromSeconds(45) };
        void Failure(string message) {
            if(finished||closing)return;
            finished=true;timer.Stop();WriteStatus(message);
            if(!smoke)MessageBox.Show(win,message+"\n\nStart-Browser.bat can be used instead.\nStartup log: "+log,
                "Nectra Forma startup",MessageBoxButton.OK,MessageBoxImage.Warning);
            app.Shutdown(1);
        }
        timer.Tick+=(_,_)=>Failure("The editor did not respond within 45 seconds.");
        win.Loaded += async (_,_) => {
            timer.Start();WriteStatus("Initializing WebView2");
            try {
                string assets=Path.Combine(AppContext.BaseDirectory,"assets");
                if(!File.Exists(Path.Combine(assets,"index.html")))throw new FileNotFoundException("Application assets missing. Extract the entire portable ZIP.");
                string data=smoke?Path.Combine(profileRoot,"Smoke-"+Environment.ProcessId):Path.Combine(profileRoot,"WebView2");
                var environment=await CoreWebView2Environment.CreateAsync(null,data);
                if(closing||finished)return;
                await view.EnsureCoreWebView2Async(environment);
                if(closing||finished)return;
                var core=view.CoreWebView2;
                core.SetVirtualHostNameToFolderMapping("forma.local",assets,CoreWebView2HostResourceAccessKind.Deny);
                core.NavigationStarting += (_,e) => { if(!Uri.TryCreate(e.Uri,UriKind.Absolute,out var u)||u.Scheme!="https"||u.Host!="forma.local")e.Cancel=true; };
                core.NewWindowRequested += (_,e) => e.Handled=true;
                core.Settings.AreDevToolsEnabled=false;
                core.Settings.AreDefaultContextMenusEnabled=false;
                core.NavigationCompleted += (_,e)=>{if(!e.IsSuccess&&!ready)Failure("Editor navigation failed: "+e.WebErrorStatus);};
                core.ProcessFailed += (_,e)=>{
                    string kind=e.ProcessFailedKind.ToString();
                    if(kind=="BrowserProcessExited"||kind=="RenderProcessExited"||(kind=="RenderProcessUnresponsive"&&(!ready||smoke)))
                        Failure("WebView2 process error: "+kind);
                };
                core.WebMessageReceived += async (_,e)=>{
                    if(finished||closing||ready)return;
                    string? value=null;try{value=e.TryGetWebMessageAsString();}catch{}
                    if(value!="forma-ready"||!Uri.TryCreate(e.Source,UriKind.Absolute,out var uri)||uri.Host!="forma.local"||uri.Scheme!="https")return;
                    ready=true;WriteStatus("First canvas frame ready");
                    if(!smoke){timer.Stop();return;}
                    try{
                        string result=await core.ExecuteScriptAsync("(()=>{document.getElementById('tab-library').click();document.getElementById('look-satinloop').click();return true})()");
                        if(result!="true")throw new InvalidOperationException("Visual selection failed");
                        for(int i=0;i<80&&!finished&&!closing;i++){
                            await Task.Delay(250);
                            result=await core.ExecuteScriptAsync("Boolean(window.formaStartup?.ready && window.formaStartup.renderedFrames>=2 && window.formaStartup.renderErrorCount===0 && !dirty && layers[selectedLayer].look==='satinloop')");
                            if(result=="true"){
                                finished=true;timer.Stop();WriteStatus("Windows WebView2 startup and selection passed");app.Shutdown(0);return;
                            }
                        }
                        if(!finished&&!closing)Failure("Visual selection did not produce a frame");
                    }catch(Exception ex){Failure("Smoke test failed: "+ex.Message);}
                };
                view.Source=new Uri("https://forma.local/index.html");
            } catch(Exception e) {
                Failure("WebView2 initialization failed. Install the Microsoft Edge WebView2 Runtime if missing.\n"+e.Message);
            }
        };
        win.Closed += (_,_)=>{closing=true;timer.Stop();view.Dispose();};
        return app.Run(win);
    }
}
