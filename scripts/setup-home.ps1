# One-time setup of the home fetch (watcher/home.py) on this PC.
#
#   powershell -ExecutionPolicy Bypass -File scripts\setup-home.ps1
#
# 1. Clones the repository into a folder of its own (default: job-watcher-home in
#    your user folder). The home fetch resets that folder to origin/main on every
#    run, so it must never be your working copy.
# 2. Makes a Python virtual environment there and installs requirements.txt.
# 3. Marks the folder with a .home-clone file (home.py refuses to run without it).
# 4. Registers a Windows scheduled task that runs scripts\home-fetch.ps1 every day
#    at -At (default 8:00 AM). If the PC is off or asleep then, the task runs as
#    soon as it can. It runs only while you are signed in, so git can use your
#    saved GitHub sign-in.
#
# Run it again at any time: it keeps the clone and updates the task.
param(
    [string]$Dir = (Join-Path $env:USERPROFILE "job-watcher-home"),
    [string]$At = "8:00AM",
    [string]$Repo = "https://github.com/chuckstew460-collab/job-watcher.git",
    [string]$TaskName = "Job Watcher home fetch"
)
$ErrorActionPreference = "Stop"

if (-not (Test-Path (Join-Path $Dir ".git"))) {
    git clone --quiet $Repo $Dir
    if ($LASTEXITCODE -ne 0) { throw "git clone failed" }
}
Set-Location $Dir
git pull --quiet --ff-only origin main

$python = Join-Path $Dir ".venv\Scripts\python.exe"
if (-not (Test-Path $python)) {
    $launcher = Get-Command py -ErrorAction SilentlyContinue
    if ($launcher) { py -3 -m venv .venv } else { python -m venv .venv }
    if ($LASTEXITCODE -ne 0) { throw "could not create the virtual environment" }
}
& $python -m pip install --quiet --disable-pip-version-check -r requirements.txt
if ($LASTEXITCODE -ne 0) { throw "pip install failed" }

$marker = Join-Path $Dir ".home-clone"
if (-not (Test-Path $marker)) {
    Set-Content -Path $marker -Value "This folder is reset to origin/main by watcher/home.py. Do not edit here."
}

$script = Join-Path $Dir "scripts\home-fetch.ps1"
$action = New-ScheduledTaskAction -Execute "powershell.exe" `
    -Argument "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$script`"" `
    -WorkingDirectory $Dir
$trigger = New-ScheduledTaskTrigger -Daily -At $At
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries `
    -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Hours 1)
Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Settings $settings `
    -Description "Job Watcher: fetch the Workday boards (and Adzuna) from home and push them." `
    -Force | Out-Null

Write-Output "Home fetch ready in $Dir; task '$TaskName' runs daily at $At."
Write-Output "Run it now with:  Start-ScheduledTask -TaskName '$TaskName'"
Write-Output "Log:              $Dir\home-fetch.log"
