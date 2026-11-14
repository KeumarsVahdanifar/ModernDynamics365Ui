<#
.SYNOPSIS
  Shows the Modern UI on a live org without deploying it (see preview.js for all options).
.EXAMPLE
  .\Preview-ModernUi.ps1 -AppId 50e684e0-6b18-a733-aa59-18650736bfe1 -Steps "shot:home;goto:pagetype=entitylist&etn=contact;shot:grid"
.EXAMPLE
  .\Preview-ModernUi.ps1 -AppId <id> -Headed -KeepOpen        # opens a real browser window you can click around in
#>
param(
    [string]$OrgUrl = 'https://crm-stage.orchidpharmed.com/Development',
    [Parameter(Mandatory)][string]$AppId,
    [string]$Steps = 'shot:home',
    [string]$Out = (Join-Path $PSScriptRoot 'preview-out'),
    [ValidateSet('', 'light', 'dark', 'system')][string]$Theme = '',
    [switch]$Off, [switch]$Rtl, [switch]$Headed, [switch]$KeepOpen,
    [int]$Width = 1600, [int]$Height = 1000,
    [string]$CredentialFile = "$HOME\.dataverse\ifd.cred",
    [string]$PlaywrightPath = (Join-Path $PSScriptRoot '..\..\Dynamics365OnPremiseAI\uitest\node_modules\playwright')
)
$cred = Import-Clixml $CredentialFile
$env:DVXRM_URL = $OrgUrl
$env:DVXRM_USER = $cred.UserName
$env:DVXRM_PASS = $cred.GetNetworkCredential().Password
if (Test-Path $PlaywrightPath) { $env:PW_PATH = (Resolve-Path $PlaywrightPath).Path }
$a = @((Join-Path $PSScriptRoot 'preview.js'), '--app', $AppId, '--out', $Out, '--steps', $Steps, '--width', $Width, '--height', $Height)
if ($Theme) { $a += @('--theme', $Theme) }
if ($Off) { $a += '--off' }; if ($Rtl) { $a += '--rtl' }; if ($Headed) { $a += '--headed' }; if ($KeepOpen) { $a += '--keep-open' }
try { & node @a } finally { Remove-Item Env:DVXRM_PASS -ErrorAction SilentlyContinue }
