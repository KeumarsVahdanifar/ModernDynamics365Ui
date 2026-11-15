<#
.SYNOPSIS
  Removes the server-file install of Modern UI: deletes its line from uclient\main.htm on every server
  (and, with -RemoveFiles, the uclient\modern folder). For the solution install, delete the solution instead.

.DESCRIPTION
  Backs up first (outside the web root), then deletes only the line that loads /uclient/modern/*.
  Everything else in main.htm stays as it is. Removing the line is enough to get the stock look back;
  the modern folder is inert without it.

.EXAMPLE
  .\Uninstall-ModernUi.ps1 -Server crm-app-01 -DryRun
.EXAMPLE
  .\Uninstall-ModernUi.ps1 -Server crm-app-01,crm-app-02 -RemoveFiles -RecycleAppPool
#>
param(
    [Parameter(Mandatory)][string[]]$Server,
    [pscredential]$Credential,
    [string]$CredentialFile,
    [string]$WebRoot = 'C:\Program Files\Dynamics 365\CRMWeb',
    [string]$BackupRoot = 'C:\ModernUiBackup',
    [switch]$RemoveFiles,
    [switch]$RecycleAppPool,
    [switch]$DryRun
)
$ErrorActionPreference = 'Stop'
if (-not $Credential -and $CredentialFile) { $Credential = Import-Clixml $CredentialFile }
$remoteUclient = Join-Path $WebRoot 'uclient'
$lineRegex = '[ \t]*<script[^>\r\n]*/uclient/modern/modern\.(config\.)?js[^\r\n]*\r?\n(\r?\n)?'
foreach ($srv in $Server) {
    $p = @{ ComputerName = $srv }; if ($Credential) { $p.Credential = $Credential }
    $s = New-PSSession @p
    try {
        $patched = Invoke-Command -Session $s -ArgumentList $remoteUclient, $lineRegex -ScriptBlock { param($u, $rx) [regex]::IsMatch([IO.File]::ReadAllText((Join-Path $u 'main.htm')), $rx) }
        "== $srv"
        "main.htm has line : $patched"
        if ($DryRun) { 'DRY RUN - would back up and ' + $(if ($patched) { 'remove the line' } else { 'leave main.htm' }) + $(if ($RemoveFiles) { ', delete uclient\modern' } else { '' }); continue }
        $stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
        Invoke-Command -Session $s -ArgumentList $remoteUclient, $BackupRoot, $stamp, $RemoveFiles.IsPresent, $lineRegex -ScriptBlock {
            param($u, $root, $stamp, $removeFiles, $rx)
            $d = Join-Path $root ($stamp + '-uninstall')
            New-Item -ItemType Directory -Force $d | Out-Null
            $f = Join-Path $u 'main.htm'
            Copy-Item $f $d
            $bytes = [IO.File]::ReadAllBytes($f)
            $bom = $bytes.Length -ge 3 -and $bytes[0] -eq 0xEF -and $bytes[1] -eq 0xBB -and $bytes[2] -eq 0xBF
            $text = [regex]::Replace([IO.File]::ReadAllText($f), $rx, '')
            [IO.File]::WriteAllText($f, $text, (New-Object Text.UTF8Encoding($bom)))
            if ($removeFiles -and (Test-Path (Join-Path $u 'modern'))) { Copy-Item (Join-Path $u 'modern') $d -Recurse; Remove-Item (Join-Path $u 'modern') -Recurse -Force }
            "Backup            : $d (on the server)"
        }
        if ($RecycleAppPool) { Invoke-Command -Session $s -ScriptBlock { Import-Module WebAdministration; Restart-WebAppPool -Name 'CRMAppPool' }; 'Recycled          : CRMAppPool' }
    } finally { Remove-PSSession $s }
}
if (-not $DryRun) { 'Done - stock look restored (refresh the browser).' }
