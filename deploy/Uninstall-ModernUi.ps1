<#
.SYNOPSIS
  Removes the Orchid Modern UI line from the server's uclient\main.htm (and, with -RemoveFiles, the modern folder).

.DESCRIPTION
  Backs up first (outside the web root), then deletes only the line that loads /uclient/modern/modern.js.
  Everything else in main.htm stays as it is. Removing just the line is enough to get the stock look back;
  the modern folder is inert without it.

.EXAMPLE
  .\Uninstall-ModernUi.ps1 -DryRun
.EXAMPLE
  .\Uninstall-ModernUi.ps1 -RemoveFiles -RecycleAppPool
#>
param(
    [string]$Server = 'crm-dev-app-srv.orchidpharmed.com',
    [string]$CredentialFile = "$HOME\.dataverse\perf-servers.cred",
    [string]$WebRoot = 'C:\Program Files\Dynamics 365\CRMWeb',
    [string]$BackupRoot = 'C:\ModernUiBackup',
    [switch]$RemoveFiles,
    [switch]$RecycleAppPool,
    [switch]$DryRun
)
$ErrorActionPreference = 'Stop'
$cred = Import-Clixml $CredentialFile
$remoteUclient = Join-Path $WebRoot 'uclient'
$s = New-PSSession -ComputerName $Server -Credential $cred
try {
    $patched = Invoke-Command -Session $s -ArgumentList $remoteUclient -ScriptBlock { param($u) ([IO.File]::ReadAllText((Join-Path $u 'main.htm'))).Contains('/uclient/modern/modern.js') }
    "main.htm patched  : $patched"
    if ($DryRun) { 'DRY RUN - would back up and ' + $(if ($patched) { 'remove the line' } else { 'leave main.htm' }) + $(if ($RemoveFiles) { ', delete uclient\modern' } else { '' }); return }
    $stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
    Invoke-Command -Session $s -ArgumentList $remoteUclient, $BackupRoot, $stamp, $RemoveFiles.IsPresent -ScriptBlock {
        param($u, $root, $stamp, $removeFiles)
        $d = Join-Path $root ($stamp + '-uninstall')
        New-Item -ItemType Directory -Force $d | Out-Null
        $f = Join-Path $u 'main.htm'
        Copy-Item $f $d
        $bytes = [IO.File]::ReadAllBytes($f)
        $bom = $bytes.Length -ge 3 -and $bytes[0] -eq 0xEF -and $bytes[1] -eq 0xBB -and $bytes[2] -eq 0xBF
        $text = [IO.File]::ReadAllText($f)
        $text = [regex]::Replace($text, '[ \t]*<script[^>]*/uclient/modern/modern\.js[^\n]*\r?\n(\r?\n)?', '')
        [IO.File]::WriteAllText($f, $text, (New-Object Text.UTF8Encoding($bom)))
        if ($removeFiles -and (Test-Path (Join-Path $u 'modern'))) { Copy-Item (Join-Path $u 'modern') $d -Recurse; Remove-Item (Join-Path $u 'modern') -Recurse -Force }
        "Backup            : $d (on the server)"
    }
    if ($RecycleAppPool) { Invoke-Command -Session $s -ScriptBlock { Import-Module WebAdministration; Restart-WebAppPool -Name 'CRMAppPool' }; 'Recycled          : CRMAppPool' }
    'Done - stock look restored (refresh the browser).'
} finally { Remove-PSSession $s }
