# Performance

Backlith is meant to be light: between redraws only a small tray process runs, and the web engine starts only to draw the wallpaper or show the planner. This page holds the measurements.

## The PC

All figures come from one PC: Windows 11 Pro build 26300, x64, AMD Radeon 780M, 16 GB RAM, one 1920×1080 screen at 100% scaling. "Private" means private memory (committed bytes no other process shares), summed over Backlith and its WebView2 processes.

## Backlith 1.1.0 (3 December 2026)

The installed release build, measured with `scripts/benchmark.ps1`.

| What | Measured | Target |
|---|---|---|
| Idle, planner closed | 7.7 MB private, 1 process, 0 ms CPU over 60 s, no web engine running | about 20 MB, about 0% CPU, no web engine |
| One redraw (3 scheduled redraws) | web engine alive 0.40–0.58 s; peak 34–64 MB private; 2–3 engine processes; 0–47 ms CPU in the tray process | under 3 s, about 250 MB |
| Planner open | 191 MB private: Backlith plus 6 engine processes | like any small app |
| Planner closed again | engine gone within 0.3 s; Backlith back to 7.1 MB | the engine closes with the window |
| Installer | 4.8 MB (`Backlith_1.1.0_x64-setup.exe`) | — |
| On disk | 18 MB program, 9.2 MB data (settings, pictures, WebView2 cache) | — |

How to read the redraw peak:
- The sampler polls every 10 ms. A process that starts, peaks and exits between two polls is missed.
- So the 34–64 MB is a lower bound.
- The 1.0.0 run sampled the whole process tree and saw about 107 MB; treat that as the realistic peak.

## AI agents (28 December 2026)

What it costs that an AI agent can be connected, idle for 20 s on the same PC, before 1.4.0's release:

| What | Private memory | CPU |
|---|---|---|
| The helper an agent's app starts (`backlith.exe --mcp`, release build) | 1.6 MB | 0 ms |
| Backlith waiting for agents (the pipe) | no measurable difference | 0 ms |

- The pipe was measured in a small test process with a pretend desktop (2.7 MB with it, 2.8 MB without). The running 1.4.0 app, with it, was at 8.4 MB and 0 ms CPU, within the 6–9 MB of 1.3.1.
- Each connected agent app or session starts a helper of its own, which ends with it. Without a connected agent there is none.
- A change an agent makes costs one redraw, like any other change.

## Earlier measurements

**1.0.0** (2 December 2026), installed release build:
- idle: 7–8 MB private, 40 MB working set; 78 ms CPU over 60 s, about 0.008% of the machine
- one redraw: engine alive about 0.8 s, peak about 107 MB private
- planner open: 207–233 MB private

**Choosing how to draw the picture** (spike 1, 20 runs each, mockup week at 1920×1080). Each run counted every process until all had exited.

| Route | Time, median (max) | Peak private |
|---|---|---|
| Headless Edge (`--disable-gpu`) | 725 ms (909) | about 185 MB |
| WebView2, GPU on | 1,503 ms (1,747) | about 310–326 MB |
| **WebView2, `--disable-gpu` (chosen)** | **about 530 ms (1,300)** | **about 120–133 MB** |

The method and what was learned are in `docs/decisions.md` ("Spike 1", "Task 9", "The 1.1.0 checklist run").

## Running the benchmark

On the PC with Backlith installed, in PowerShell from the repository folder:

```powershell
# Opens the planner, waits 15 s, measures, then closes only the planner window.
& ([scriptblock]::Create((Get-Content .\scripts\benchmark.ps1 -Raw))) -Mode planner
# Waits for 3 scheduled redraws (up to 16 minutes).
& ([scriptblock]::Create((Get-Content .\scripts\benchmark.ps1 -Raw))) -Mode redraw -Runs 3 -Seconds 960
```

The script is run this way because PowerShell's default policy won't run script files.

Close only the planner window when measuring. Backlith's process also owns two hidden helper windows that Windows reports as visible. Closing them stops redraws until Backlith restarts.
