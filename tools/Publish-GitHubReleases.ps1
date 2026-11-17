<#
.SYNOPSIS
  Creates (or updates) the GitHub release of every version tag: notes from CHANGELOG.md, and that version's
  zips (managed, unmanaged, full package) taken from the tagged commit's dist/ folder.
.DESCRIPTION
  Needs the GitHub CLI (https://cli.github.com, `winget install GitHub.cli`) signed in once with `gh auth login`.
  Safe to run again: existing releases get their notes and files replaced.
.EXAMPLE
  .\tools\Publish-GitHubReleases.ps1                    # every tag v*
.EXAMPLE
  .\tools\Publish-GitHubReleases.ps1 -Tags v1.4.0       # one release
#>
param(
    [string[]]$Tags,
    [string]$Repo = 'KeumarsVahdanifar/ModernDynamics365Ui'
)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
Set-Location $root
if (-not (Get-Command gh -ErrorAction SilentlyContinue)) { throw 'GitHub CLI not found: winget install GitHub.cli, then gh auth login' }
if (-not $Tags) { $Tags = @(git tag --list 'v*' --sort=version:refname) }
$changelog = [IO.File]::ReadAllText((Join-Path $root 'CHANGELOG.md'))
$work = Join-Path ([IO.Path]::GetTempPath()) ('mui-release-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory $work | Out-Null
try {
    foreach ($tag in $Tags) {
        $ver = $tag.TrimStart('v')
        # notes: the "## <version>" section of CHANGELOG.md
        $m = [regex]::Match($changelog, '(?ms)^## ' + [regex]::Escape($ver) + '\s*\r?\n(.*?)(?=^## |\z)')
        $notes = if ($m.Success) { $m.Groups[1].Value.Trim() } else { "Modern UI $ver" }
        $notesFile = Join-Path $work "$ver.md"
        [IO.File]::WriteAllText($notesFile, $notes, (New-Object Text.UTF8Encoding $false))
        # files: dist/ of the tagged commit
        $assets = @()
        foreach ($f in (git ls-tree --name-only "$tag" dist/) ) {
            if ($f -notmatch '\.zip$') { continue }
            $out = Join-Path $work ([IO.Path]::GetFileName($f))
            $p = Start-Process git -ArgumentList @('show', "${tag}:$f") -NoNewWindow -Wait -PassThru -RedirectStandardOutput $out
            if ($p.ExitCode -ne 0) { throw "git show ${tag}:$f failed" }
            $assets += $out
        }
        $exists = $true; gh release view $tag --repo $Repo *> $null; if ($LASTEXITCODE -ne 0) { $exists = $false }
        if ($exists) {
            gh release edit $tag --repo $Repo --title "Modern UI $ver" --notes-file $notesFile | Out-Null
            if ($assets) { gh release upload $tag @assets --repo $Repo --clobber | Out-Null }
        } else {
            $latest = if ($tag -eq ($Tags | Select-Object -Last 1)) { '--latest' } else { '--latest=false' }
            gh release create $tag @assets --repo $Repo --title "Modern UI $ver" --notes-file $notesFile --verify-tag $latest | Out-Null
        }
        if ($LASTEXITCODE -ne 0) { throw "gh failed for $tag" }
        "{0}: {1} file(s)" -f $tag, $assets.Count
    }
} finally { Remove-Item -Recurse -Force $work -ErrorAction SilentlyContinue }
