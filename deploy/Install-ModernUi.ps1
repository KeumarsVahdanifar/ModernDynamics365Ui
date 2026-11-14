<#
.SYNOPSIS
  Installs the Orchid Modern UI on a CRM web server: copies uclient\modern and adds ONE line to uclient\main.htm.

.DESCRIPTION
  1. Backs up the server's uclient\main.htm (and an existing uclient\modern) to a folder OUTSIDE the web root.
  2. Copies ..\uclient\modern to <CRMWeb>\uclient\modern.
  3. Inserts the line from modern\INJECT.txt before "<!-- css -->" in the server's main.htm, in place
     (keeps the file's BOM and CRLF; works even if a CRM update changed main.htm since our copy was taken).
  4. Optionally recycles CRMAppPool so the server re-reads main.htm.
  The runtime only switches on for the orgs in CONFIG.enabledOrgs (modern.js), so other orgs on the same
  server keep the stock look.

.EXAMPLE
  .\Install-ModernUi.ps1 -DryRun                     # shows what would happen, changes nothing
.EXAMPLE
  .\Install-ModernUi.ps1 -RecycleAppPool             # install + recycle CRMAppPool (all 4 workers restart)
#>
param(
    [string]$Server = 'crm-dev-app-srv.orchidpharmed.com',
    [string]$CredentialFile = "$HOME\.dataverse\perf-servers.cred",
    [string]$WebRoot = 'C:\Program Files\Dynamics 365\CRMWeb',
    [string]$BackupRoot = 'C:\ModernUiBackup',
    [switch]$RecycleAppPool,
    [switch]$DryRun
)
$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$localModern = (Resolve-Path (Join-Path $here '..\uclient\modern')).Path
$line = (Get-Content (Join-Path $localModern 'INJECT.txt') -Raw -Encoding UTF8).Trim()
$cred = Import-Clixml $CredentialFile
$remoteUclient = Join-Path $WebRoot 'uclient'

$s = New-PSSession -ComputerName $Server -Credential $cred
try {
    $state = Invoke-Command -Session $s -ArgumentList $remoteUclient -ScriptBlock {
        param($u)
        $f = Join-Path $u 'main.htm'
        [pscustomobject]@{
            MainExists   = Test-Path $f
            Patched      = (Test-Path $f) -and ([IO.File]::ReadAllText($f)).Contains('/uclient/modern/modern.js')
            HasAnchor    = (Test-Path $f) -and ([IO.File]::ReadAllText($f)).Contains('<!-- css -->')
            ModernExists = Test-Path (Join-Path $u 'modern')
            MainHash     = if (Test-Path $f) { (Get-FileHash $f -Algorithm SHA256).Hash } else { '' }
        }
    }
    "Server            : $Server"
    "main.htm present  : $($state.MainExists)   already patched: $($state.Patched)   anchor found: $($state.HasAnchor)"
    "modern\ present   : $($state.ModernExists)"
    if (-not $state.MainExists) { throw "uclient\main.htm not found under $WebRoot" }
    if (-not $state.Patched -and -not $state.HasAnchor) { throw 'main.htm has no "<!-- css -->" line - this CRM build differs; patch it by hand (see README).' }
    if ($DryRun) { 'DRY RUN - would back up main.htm (+ modern\), copy modern\, ' + $(if ($state.Patched) { 'leave main.htm (already patched)' } else { 'insert the line into main.htm' }) + $(if ($RecycleAppPool) { ', recycle CRMAppPool' } else { '' }); return }

    $stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
    $backup = Invoke-Command -Session $s -ArgumentList $remoteUclient, $BackupRoot, $stamp -ScriptBlock {
        param($u, $root, $stamp)
        $d = Join-Path $root $stamp
        New-Item -ItemType Directory -Force $d | Out-Null
        Copy-Item (Join-Path $u 'main.htm') $d
        if (Test-Path (Join-Path $u 'modern')) { Copy-Item (Join-Path $u 'modern') $d -Recurse }
        $d
    }
    "Backup            : $backup (on the server)"

    Copy-Item -ToSession $s -Path $localModern -Destination $remoteUclient -Recurse -Force
    'Copied            : uclient\modern'

    if (-not $state.Patched) {
        Invoke-Command -Session $s -ArgumentList $remoteUclient, $line -ScriptBlock {
            param($u, $line)
            $f = Join-Path $u 'main.htm'
            $bytes = [IO.File]::ReadAllBytes($f)
            $bom = $bytes.Length -ge 3 -and $bytes[0] -eq 0xEF -and $bytes[1] -eq 0xBB -and $bytes[2] -eq 0xBF
            $text = [IO.File]::ReadAllText($f)
            $eol = if ($text.Contains("`r`n")) { "`r`n" } else { "`n" }
            $text = $text.Replace("`t<!-- css -->", "`t" + $line + $eol + $eol + "`t<!-- css -->")
            [IO.File]::WriteAllText($f, $text, (New-Object Text.UTF8Encoding($bom)))
        }
        'Patched           : uclient\main.htm (+1 line)'
    }

    if ($RecycleAppPool) {
        Invoke-Command -Session $s -ScriptBlock { Import-Module WebAdministration; Restart-WebAppPool -Name 'CRMAppPool' }
        'Recycled          : CRMAppPool'
    } else {
        'Note              : if the new look does not appear after a browser refresh, recycle CRMAppPool (-RecycleAppPool).'
    }
    'Done. Open the app, press Ctrl+F5 once. Add ?modernui=off to the URL to compare with the stock look.'
} finally { Remove-PSSession $s }
