<#
.SYNOPSIS
  Integrated UI test of the Modern UI over every app of an org (read-only), plus the HTML report.
.EXAMPLE
  .\Test-ModernUi.ps1                       # stock + modern light + modern dark, all apps, then report.html
.EXAMPLE
  .\Test-ModernUi.ps1 -Runs modern-dark,solution-light -Apps <app id> -Entries 3
#>
param(
    [string]$OrgUrl = $env:MODERNUI_ORG_URL,              # https://<server>/<org>; or set MODERNUI_ORG_URL once
    [string[]]$Runs = @('stock-light', 'modern-light', 'modern-dark'),   # also: solution-light, solution-dark, modern-light-rtl, modern-dark-rtl,
                                                                         # and any run + -phone / -iphone / -tablet / -tablet-landscape (device emulation)
    [string]$Apps = 'all',
    [int]$Entries = 6, [int]$Records = 3, [int]$Width = 1600, [int]$Height = 1000,
    [string]$Out = (Join-Path $PSScriptRoot 'uitest-out'),
    [string]$CredentialFile = "$HOME\.dataverse\ifd.cred",
    [string]$PlaywrightPath = (Join-Path $PSScriptRoot '..\..\Dynamics365OnPremiseAI\uitest\node_modules\playwright')
)
if (-not $OrgUrl) { throw 'Pass -OrgUrl https://<server>/<org> (or set MODERNUI_ORG_URL).' }
$cred = Import-Clixml $CredentialFile
$env:DVXRM_URL = $OrgUrl
$env:DVXRM_USER = $cred.UserName
$env:DVXRM_PASS = $cred.GetNetworkCredential().Password
if (Test-Path $PlaywrightPath) { $env:PW_PATH = (Resolve-Path $PlaywrightPath).Path }
New-Item -ItemType Directory -Force $Out | Out-Null
try {
    $jobs = foreach ($r in $Runs) {
        $p = $r.Split('-'); $mode = $p[0]; $theme = $p[1]; $rtl = $p -contains 'rtl'
        $device = (@($p | Select-Object -Skip 2 | Where-Object { $_ -ne 'rtl' }) -join '-')
        $a = @((Join-Path $PSScriptRoot 'uitest-apps.js'), '--mode', $mode, '--theme', $theme, '--out', (Join-Path $Out $r), '--apps', $Apps, '--entries', $Entries, '--records', $Records)
        if ($device) { $a += @('--device', $device) } else { $a += @('--width', $Width, '--height', $Height) }
        if ($rtl) { $a += '--rtl' }
        Start-Process -FilePath node -ArgumentList ($a | ForEach-Object { '"' + $_ + '"' }) -NoNewWindow -PassThru -RedirectStandardOutput (Join-Path $Out "$r.stdout.txt") -RedirectStandardError (Join-Path $Out "$r.stderr.txt")
    }
    $jobs | Wait-Process
    & node (Join-Path $PSScriptRoot 'uitest-report.js') $Out
} finally { Remove-Item Env:DVXRM_PASS -ErrorAction SilentlyContinue }
