@echo off
setlocal EnableExtensions

set "RELEASE_DIR=%~dp0"
if "%RELEASE_DIR:~-1%"=="\" set "RELEASE_DIR=%RELEASE_DIR:~0,-1%"

echo ==================================================
echo  Mult-eClass Release Extractor
echo  Folder: %RELEASE_DIR%
echo ==================================================
echo.

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ErrorActionPreference = 'Stop';" ^
  "$dir = $env:RELEASE_DIR;" ^
  "" ^
  "Write-Host '[1/3] Removing unzipped releases in:' $dir;" ^
  "$removed = 0;" ^
  "Get-ChildItem -LiteralPath $dir -Directory -Force | ForEach-Object {" ^
  "  Write-Host '  - Removing folder:' $_.Name;" ^
  "  Remove-Item -LiteralPath $_.FullName -Recurse -Force;" ^
  "  $removed++;" ^
  "};" ^
  "Get-ChildItem -LiteralPath $dir -File -Filter '*.apk' -Force | ForEach-Object {" ^
  "  Write-Host '  - Removing APK:' $_.Name;" ^
  "  Remove-Item -LiteralPath $_.FullName -Force;" ^
  "  $removed++;" ^
  "};" ^
  "if ($removed -eq 0) { Write-Host '  (No previously unzipped releases found.)'; }" ^
  "" ^
  "Write-Host '';" ^
  "Write-Host '[2/3] Searching for latest x.y.z release zip...';" ^
  "$candidates = @(Get-ChildItem -LiteralPath $dir -File -Filter '*.zip' | ForEach-Object {" ^
  "  $m = [regex]::Match($_.BaseName, '(?<!\d)(\d+)\.(\d+)\.(\d+)(?!\d)');" ^
  "  if ($m.Success) {" ^
  "    [PSCustomObject]@{" ^
  "      File    = $_;" ^
  "      Major   = [int]$m.Groups[1].Value;" ^
  "      Minor   = [int]$m.Groups[2].Value;" ^
  "      Patch   = [int]$m.Groups[3].Value;" ^
  "      Version = ('{0}.{1}.{2}' -f $m.Groups[1].Value, $m.Groups[2].Value, $m.Groups[3].Value)" ^
  "    }" ^
  "  }" ^
  "} | Sort-Object Major, Minor, Patch -Descending);" ^
  "" ^
  "if ($candidates.Count -eq 0) {" ^
  "  [Console]::Error.WriteLine('ERROR: No release .zip file matching version format x.y.z was found in this folder.');" ^
  "  exit 1;" ^
  "}" ^
  "" ^
  "$latest = $candidates[0];" ^
  "Write-Host ('  Latest version found: v{0} ({1})' -f $latest.Version, $latest.File.Name);" ^
  "" ^
  "Write-Host '';" ^
  "Write-Host '[3/3] Extracting and renaming to Mult-eClass.apk...';" ^
  "$tmpDir = Join-Path $dir ('_extract_tmp_' + [guid]::NewGuid().ToString('N'));" ^
  "New-Item -ItemType Directory -Path $tmpDir -Force | Out-Null;" ^
  "try {" ^
  "  Add-Type -AssemblyName System.IO.Compression.FileSystem;" ^
  "  [System.IO.Compression.ZipFile]::ExtractToDirectory($latest.File.FullName, $tmpDir);" ^
  "  $apk = Get-ChildItem -LiteralPath $tmpDir -Recurse -File -Filter '*.apk' | Select-Object -First 1;" ^
  "  if (-not $apk) {" ^
  "    $apk = Get-ChildItem -LiteralPath $tmpDir -Recurse -File | Select-Object -First 1;" ^
  "  }" ^
  "  if (-not $apk) {" ^
  "    [Console]::Error.WriteLine(('ERROR: The zip archive {0} did not contain any files.' -f $latest.File.Name));" ^
  "    exit 1;" ^
  "  }" ^
  "  $dest = Join-Path $dir 'Mult-eClass.apk';" ^
  "  Move-Item -LiteralPath $apk.FullName -Destination $dest -Force;" ^
  "  Write-Host ('  Extracted {0} -> Mult-eClass.apk ({1:N2} MB)' -f $apk.Name, ((Get-Item -LiteralPath $dest).Length / 1MB));" ^
  "} finally {" ^
  "  if (Test-Path -LiteralPath $tmpDir) {" ^
  "    Remove-Item -LiteralPath $tmpDir -Recurse -Force;" ^
  "  }" ^
  "}" ^
  "Write-Host '';" ^
  "Write-Host 'Done! Ready: Mult-eClass.apk';"

set "EXIT_CODE=%ERRORLEVEL%"
echo.
if not "%EXIT_CODE%"=="0" (
  echo Failed with exit code %EXIT_CODE%.
)

rem Pause only when double-clicked from Windows Explorer (not from PowerShell, cmd, or CI)
if /i not "%~1"=="--no-pause" (
  powershell -NoProfile -ExecutionPolicy Bypass -Command "if (-not [Console]::IsInputRedirected) { $p = (Get-CimInstance Win32_Process -Filter ('ProcessId=' + $PID)).ParentProcessId; $gp = (Get-CimInstance Win32_Process -Filter ('ProcessId=' + $p)).ParentProcessId; $name = (Get-Process -Id $gp -ErrorAction SilentlyContinue).ProcessName; if ($name -eq 'explorer') { exit 0 } }; exit 1" >nul 2>&1
  if not errorlevel 1 pause
)

exit /b %EXIT_CODE%
