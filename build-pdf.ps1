# Regenerates DeltaV_Study_Guide.pdf and reference.pdf using headless Chrome/Edge
param([switch]$GuideOnly)
$ErrorActionPreference = "Stop"

$dir = Split-Path -Parent $MyInvocation.MyCommand.Path

$browser = @(
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1

if (-not $browser) {
  throw "Neither Chrome nor Edge was found to render the PDF."
}

$guide = Join-Path $dir "DeltaV_Study_Guide.pdf"
node (Join-Path $dir "scripts/print-guide.cjs") $browser (Join-Path $dir "DeltaV_Study_Guide.html") $guide
if ($LASTEXITCODE -ne 0) { throw "Could not build the study guide with bookmarks." }
Write-Output "Generated $guide"
if ($GuideOnly) { return }

$targets = @(
  @{ Html = Join-Path $dir "reference.html";          Pdf = Join-Path $dir "reference.pdf" }
)

foreach ($t in $targets) {
  if (-not (Test-Path $t.Html)) { continue }
  $fileUri = ([System.Uri]$t.Html).AbsoluteUri
  $tmpProfile = Join-Path $env:TEMP ("deltav-pdf-profile-" + [System.IO.Path]::GetFileNameWithoutExtension($t.Pdf))
  if (Test-Path $t.Pdf) { Remove-Item $t.Pdf -Force }

  $argsList = @(
    "--headless=new",
    "--disable-gpu",
    "--no-first-run",
    "--no-default-browser-check",
    "--user-data-dir=`"$tmpProfile`"",
    "--no-pdf-header-footer",
    "--print-to-pdf=`"$($t.Pdf)`"",
    "`"$fileUri`""
  )

  $proc = Start-Process -FilePath $browser -ArgumentList $argsList -Wait -PassThru -NoNewWindow
  Remove-Item $tmpProfile -Recurse -Force -ErrorAction SilentlyContinue

  if (Test-Path $t.Pdf) {
    $info = Get-Item $t.Pdf
    Write-Output "Generated: $($info.FullName) ($($info.Length) bytes, exit=$($proc.ExitCode))"
  } else {
    throw "PDF generation did not produce $($t.Pdf) (exit=$($proc.ExitCode))"
  }
}
