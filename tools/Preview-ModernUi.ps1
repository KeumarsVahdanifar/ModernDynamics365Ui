<#
.SYNOPSIS
  Shows the Modern UI on a live org without deploying it (see preview.js for all options).
.EXAMPLE
  .\Preview-ModernUi.ps1 -OrgUrl https://<server>/<org> -AppId <app id> -Steps "shot:home;goto:pagetype=entitylist&etn=contact;shot:grid"
.EXAMPLE
  .\Preview-ModernUi.ps1 -AppId <id> -Headed -KeepOpen        # opens a real browser window you can click around in
#>
param(
    [string]$OrgUrl = $env:MODERNUI_ORG_URL,              # https://<server>/<org>; or set MODERNUI_ORG_URL once
    [Parameter(Mandatory)][string]$AppId,
    [string]$Steps = 'shot:home',
    [string]$Out = (Join-Path $PSScriptRoot 'preview-out'),
    [ValidateSet('', 'light', 'dark', 'system')][string]$Theme = '',
    [switch]$Off, [switch]$Solution, [switch]$Rtl, [switch]$Headed, [switch]$KeepOpen,
    [int]$Width = 1600, [int]$Height = 1000,
    [string]$Device = '',                                 # phone, iphone, iphone-se, phone-landscape, tablet, tablet-landscape, ipad
    [string]$CredentialFile = "$HOME\.dataverse\ifd.cred",
    [string]$PlaywrightPath = (Join-Path $PSScriptRoot '..\..\Dynamics365OnPremiseAI\uitest\node_modules\playwright')
)
if (-not $OrgUrl) { throw 'Pass -OrgUrl https://<server>/<org> (or set MODERNUI_ORG_URL).' }
$cred = Import-Clixml $CredentialFile
$env:DVXRM_URL = $OrgUrl
$env:DVXRM_USER = $cred.UserName
$env:DVXRM_PASS = $cred.GetNetworkCredential().Password
if (Test-Path $PlaywrightPath) { $env:PW_PATH = (Resolve-Path $PlaywrightPath).Path }
$a = @((Join-Path $PSScriptRoot 'preview.js'), '--app', $AppId, '--out', $Out, '--steps', $Steps)
if ($Device) { $a += @('--device', $Device) } else { $a += @('--width', $Width, '--height', $Height) }
if ($Theme) { $a += @('--theme', $Theme) }
if ($Off) { $a += '--off' }; if ($Solution) { $a += '--solution' }; if ($Rtl) { $a += '--rtl' }; if ($Headed) { $a += '--headed' }; if ($KeepOpen) { $a += '--keep-open' }
try { & node @a } finally { Remove-Item Env:DVXRM_PASS -ErrorAction SilentlyContinue }
