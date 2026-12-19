using System.IO;
using System.Windows;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.Wpf;
namespace NectraForma;
internal static class Program {
    [STAThread] public static void Main() {
        var app = new Application();
        var view = new WebView2();
        var win = new Window { Title="Nectra Forma 0.21", Width=1460, Height=950, MinWidth=800, MinHeight=600, Content=view, WindowStartupLocation=WindowStartupLocation.CenterScreen };
        win.Loaded += async (_,_) => {
            try {
                string data=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Nectra","Forma","WebView2");
                var environment=await CoreWebView2Environment.CreateAsync(null,data);
                await view.EnsureCoreWebView2Async(environment);
                var core=view.CoreWebView2;
                core.SetVirtualHostNameToFolderMapping("forma.local",Path.Combine(AppContext.BaseDirectory,"assets"),CoreWebView2HostResourceAccessKind.Deny);
                core.NavigationStarting += (_,e) => { if(!Uri.TryCreate(e.Uri,UriKind.Absolute,out var u) || u.Scheme!="https" || u.Host!="forma.local") e.Cancel=true; };
                core.NewWindowRequested += (_,e) => e.Handled=true;
                core.Settings.AreDevToolsEnabled=false;
                core.Settings.AreDefaultContextMenusEnabled=false;
                view.Source=new Uri("https://forma.local/index.html");
            } catch(Exception e) {
                MessageBox.Show("WebView2 initialization failed. Install the Microsoft Edge WebView2 Runtime or use Start-Browser.bat.\n\n"+e.Message,"Nectra Forma",MessageBoxButton.OK,MessageBoxImage.Error);
                win.Close();
            }
        };
        win.Closed += (_,_)=>view.Dispose();
        app.Run(win);
    }
}
