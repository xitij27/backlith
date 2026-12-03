# SPDX-License-Identifier: GPL-3.0-or-later
# Measures the installed Backlith: -Mode planner (opens and closes the planner) or -Mode redraw (waits for -Runs scheduled redraws). See docs/performance.md.
param([string]$Mode, [int]$Seconds = 1000, [int]$Runs = 3)
Add-Type -ReferencedAssemblies System.Management -TypeDefinition @'
using System; using System.Collections.Generic; using System.Diagnostics; using System.Management; using System.Threading;
public static class Bench {
  static Dictionary<int,string> cmd = new Dictionary<int,string>();
  static string Cmd(int pid) {
    string c; if (cmd.TryGetValue(pid, out c)) return c;
    c = "";
    try { using (var s = new ManagementObjectSearcher("SELECT CommandLine FROM Win32_Process WHERE ProcessId=" + pid)) foreach (ManagementObject o in s.Get()) c = (o["CommandLine"] ?? "").ToString(); } catch {}
    cmd[pid] = c; return c;
  }
  // Private bytes of Backlith plus every WebView2 process whose command line contains tag.
  public static long Sample(string tag, out int engines) {
    long sum = 0; engines = 0;
    foreach (var p in Process.GetProcessesByName("backlith")) { try { sum += p.PrivateMemorySize64; } catch {} }
    foreach (var p in Process.GetProcessesByName("msedgewebview2")) {
      try { if (Cmd(p.Id).Contains(tag)) { sum += p.PrivateMemorySize64; engines++; } } catch {}
    }
    return sum;
  }
  // Waits for redraws: each is the span during which a render-webview engine exists.
  public static string Redraws(int runs, int timeoutS) {
    var res = new List<string>(); var deadline = DateTime.Now.AddSeconds(timeoutS);
    var host = Process.GetProcessesByName("backlith")[0];
    while (res.Count < runs && DateTime.Now < deadline) {
      int e; Sample("render-webview", out e);
      if (e == 0) { Thread.Sleep(10); continue; }
      host.Refresh(); var cpu0 = host.TotalProcessorTime; var t0 = DateTime.Now; long peak = 0; var last = t0; int maxE = 0;
      while ((DateTime.Now - last).TotalMilliseconds < 500) {
        long m = Sample("render-webview", out e);
        if (e > 0) { last = DateTime.Now; if (m > peak) peak = m; if (e > maxE) maxE = e; }
        Thread.Sleep(10);
      }
      host.Refresh();
      res.Add(String.Format("{0:HH:mm:ss} engine {1:F2} s, peak {2} MB private, {3} engine processes, host CPU {4:F0} ms", t0, (last - t0).TotalSeconds, peak / 1048576, maxE, (host.TotalProcessorTime - cpu0).TotalMilliseconds));
    }
    return String.Join("\n", res);
  }
}
'@
if ($Mode -eq 'planner') {
  $before = [Bench]::Sample('dev.backlith.app', [ref]0)
  $t0 = Get-Date
  Start-Process "$env:LOCALAPPDATA\Backlith\backlith.exe"
  $e = 0; do { Start-Sleep -Milliseconds 50; [void][Bench]::Sample('dev.backlith.app', [ref]$e) } while ($e -lt 1 -and ((Get-Date)-$t0).TotalSeconds -lt 20)
  Start-Sleep 15
  $peak = 0; for ($i=0; $i -lt 20; $i++) { $m = [Bench]::Sample('dev.backlith.app', [ref]$e); if ($m -gt $peak) { $peak = $m }; Start-Sleep -Milliseconds 250 }
  "planner open: $e engine processes, $([math]::Round($peak/1MB)) MB private (Backlith + planner engine)"
  # Close only the planner window.
  Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public static class W3{[DllImport("user32.dll",CharSet=CharSet.Unicode)]public static extern IntPtr FindWindowW(string c,string t);[DllImport("user32.dll")]public static extern IntPtr PostMessage(IntPtr h,uint m,IntPtr w,IntPtr l);}'
  $h = [W3]::FindWindowW('Tauri Window','Backlith planner'); [void][W3]::PostMessage($h,0x10,[IntPtr]::Zero,[IntPtr]::Zero)
  $tc = Get-Date; do { Start-Sleep -Milliseconds 100; [void][Bench]::Sample('dev.backlith.app', [ref]$e) } while ($e -gt 0 -and ((Get-Date)-$tc).TotalSeconds -lt 30)
  "planner engine gone after: $([math]::Round(((Get-Date)-$tc).TotalSeconds,1)) s; engines left: $e"
  $p = Get-Process backlith; "after close: $([math]::Round($p.PrivateMemorySize64/1MB,1)) MB private"
} else {
  [Bench]::Redraws($Runs, $Seconds)
}
