# Run by the Windows scheduled task that scripts\setup-home.ps1 registers.
# Runs the home fetch (watcher/home.py) in the home clone and appends its output
# to home-fetch.log there.
$Dir = Split-Path $PSScriptRoot -Parent
Set-Location $Dir
$env:PYTHONIOENCODING = "utf-8"
$log = Join-Path $Dir "home-fetch.log"
"==== $(Get-Date -Format o)" | Out-File -Append -Encoding utf8 $log
# Run the latest code and watch list: bring this clone up to origin/main first
# (it is a clone made only for this task, so nothing local is lost).
if (Test-Path (Join-Path $Dir ".home-clone")) {
    git fetch --quiet origin 2>&1 | Out-File -Append -Encoding utf8 $log
    git reset --quiet --hard origin/main 2>&1 | Out-File -Append -Encoding utf8 $log
}
& (Join-Path $Dir ".venv\Scripts\python.exe") -m watcher.home *>&1 | Out-File -Append -Encoding utf8 $log
"==== exit $LASTEXITCODE" | Out-File -Append -Encoding utf8 $log
