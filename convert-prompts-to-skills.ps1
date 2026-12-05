<#
.SYNOPSIS
  Turns AI-Ley's prompt files into Copilot skills. See COPILOT_SETUP.txt.

.DESCRIPTION
  Each .github\prompts\<name>.prompt.md becomes .github\skills\<name>\SKILL.md,
  converted the same way as VS Code's "Convert Prompt to Skills" migration:
  name, description and argument-hint are kept, other prompt-only header keys
  are dropped, and disable-model-invocation: true is added so a skill runs
  only when you type /<name>.

  Prompt files are never deleted: AI-Ley copies them back on every sync, and
  .vscode\settings.json hides them from VS Code. Safe to re-run at any time.

.PARAMETER Force
  Overwrite a SKILL.md that no longer matches its prompt file.
#>
[CmdletBinding()]
param(
    [string]$RepoRoot,
    [switch]$Force
)

$ErrorActionPreference = 'Stop'
# Resolved here, not as a param default: Windows PowerShell 5.1 can give a stale $PSScriptRoot there.
if (-not $RepoRoot) { $RepoRoot = Split-Path -Parent $MyInvocation.MyCommand.Path }
$promptDir = Join-Path $RepoRoot '.github\prompts'
$skillDir = Join-Path $RepoRoot '.github\skills'
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)

# Mirrors sanitizeSkillName() in VS Code's customizationMigration.ts.
function ConvertTo-SkillName([string]$Name) {
    $n = ($Name.ToLowerInvariant() -creplace '[^a-z0-9]+', '-') -creplace '^-+|-+$', ''
    if ($n.Length -gt 64) { $n = $n.Substring(0, 64) -creplace '-+$', '' }
    if ($n) { return $n }
    return 'migrated-skill'
}

function Format-YamlValue([string]$Value) {
    if ($Value -cmatch "^[A-Za-z][A-Za-z0-9 ._/()'!?+=-]*$" -and $Value -notmatch '^(true|false|null)$') {
        return $Value
    }
    $escaped = $Value.Replace('\', '\\').Replace('"', '\"').Replace("`n", '\n').Replace("`r", '\r').Replace("`t", '\t')
    $escaped = [regex]::Replace($escaped, '[\x00-\x1F\x7F-\x9F]', { param($m) '\u{0:x4}' -f [int][char]$m.Value })
    return '"' + $escaped + '"'
}

# Splits an optional YAML front matter block into simple key/value fields and the body.
function Split-PromptFile([string]$Text) {
    $fields = @{}
    $m = [regex]::Match($Text, '\A---[ \t]*\n(?<h>(?:.*\n)*?)---[ \t]*(?:\n|\z)')
    if (-not $m.Success) { return @{ Fields = $fields; Body = $Text } }

    $lines = @($m.Groups['h'].Value.TrimEnd("`n") -split "`n")
    for ($i = 0; $i -lt $lines.Count; $i++) {
        $kv = [regex]::Match($lines[$i], '^(?<k>[A-Za-z][\w-]*)\s*:\s*(?<v>.*?)\s*$')
        if (-not $kv.Success) { continue }
        $v = $kv.Groups['v'].Value
        if ($v -match '^[|>][+-]?$') {
            $joiner = if ($v.StartsWith('|')) { "`n" } else { ' ' }
            $block = @()
            while ($i + 1 -lt $lines.Count -and $lines[$i + 1] -match '^(\s+\S|\s*$)') { $i++; $block += $lines[$i].Trim() }
            $v = @($block | Where-Object { $_ }) -join $joiner
        } elseif ($v -match "^'(.*)'$") {
            $v = $Matches[1].Replace("''", "'")
        } elseif ($v -match '^"(.*)"$') {
            $v = [regex]::Unescape($Matches[1])
        }
        $fields[$kv.Groups['k'].Value] = $v.Trim()
    }
    return @{ Fields = $fields; Body = $Text.Substring($m.Length) }
}

$prompts = @(Get-ChildItem -Path $promptDir -Filter '*.prompt.md' -File -ErrorAction SilentlyContinue | Sort-Object Name)
if ($prompts.Count -eq 0) {
    Write-Warning "No *.prompt.md files in $promptDir. Let AI-Ley finish syncing (status bar shows 'AI-Ley: Ready'), then run this again."
    exit 1
}

$plan = @(foreach ($p in $prompts) {
    $parts = Split-PromptFile ([IO.File]::ReadAllText($p.FullName) -replace "`r`n", "`n")
    $stem = $p.Name.Substring(0, $p.Name.Length - '.prompt.md'.Length)
    $friendly = if ($parts.Fields['name']) { $parts.Fields['name'] } else { $stem }
    $name = ConvertTo-SkillName $friendly
    $description = if ($parts.Fields['description']) { $parts.Fields['description'] } else { $friendly }

    $header = @('---', "name: $name", "description: $(Format-YamlValue $description)", 'disable-model-invocation: true')
    if ($parts.Fields['argument-hint']) { $header += "argument-hint: $(Format-YamlValue $parts.Fields['argument-hint'])" }
    $header += '---', ''

    [pscustomobject]@{
        Prompt  = $p.Name
        Name    = $name
        Path    = Join-Path (Join-Path $skillDir $name) 'SKILL.md'
        Content = ($header -join "`n") + ($parts.Body -replace '\A\n', '')
    }
})

$dupes = @($plan | Group-Object Name | Where-Object Count -gt 1)
if ($dupes.Count -gt 0) {
    throw "These prompt files would become the same skill: $(($dupes | ForEach-Object { $_.Group.Prompt -join ' + ' }) -join '; ')"
}

$created = 0; $updated = 0; $unchanged = 0; $skipped = 0
foreach ($s in $plan) {
    if (Test-Path -LiteralPath $s.Path) {
        $existing = [IO.File]::ReadAllText($s.Path) -replace "`r`n", "`n"
        if ($existing -ceq $s.Content) { $unchanged++; continue }
        if (-not $Force) {
            Write-Warning "$($s.Name): SKILL.md no longer matches $($s.Prompt). Left as is; run with -Force to rebuild it."
            $skipped++
            continue
        }
        $updated++
    } else {
        New-Item -ItemType Directory -Force -Path (Split-Path -Parent $s.Path) | Out-Null
        $created++
    }
    [IO.File]::WriteAllText($s.Path, $s.Content, $utf8NoBom)
}

Write-Output ("{0} prompt files: {1} skills created, {2} updated, {3} already up to date, {4} skipped." -f $plan.Count, $created, $updated, $unchanged, $skipped)
Write-Output "Skills folder: $skillDir"
