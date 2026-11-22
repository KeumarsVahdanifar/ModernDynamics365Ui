<#
.SYNOPSIS
  Server-file install of Modern UI for Dynamics 365 (CRM 9.1 on-premises): copies uclient\modern to every
  CRM front-end server and adds ONE line to uclient\main.htm. The solution install (dist\*.zip) needs no
  server access at all - use this one only when you want the splash screen and no flash of the stock look.

.DESCRIPTION
  For each server:
  1. Backs up uclient\main.htm (and an existing uclient\modern) to -BackupRoot, outside the web root.
  2. Copies ..\uclient\modern to <CRMWeb>\uclient\modern. An existing modern.config.js on the server is
     KEPT (it holds your settings) unless you pass -OverwriteConfig.
  3. Puts the line from modern\INJECT.txt before "<!-- css -->" in main.htm, in place (keeps the BOM and
     line endings). A line from an older version is replaced, so running this again upgrades.
  4. Optionally recycles CRMAppPool so the server re-reads main.htm.
  Which orgs and apps switch on is decided by modern.config.js (enabledOrgs / enabledApps / rollout).

.EXAMPLE
  .\Install-ModernUi.ps1 -Server crm-app-01 -DryRun                 # shows what would happen, changes nothing
.EXAMPLE
  .\Install-ModernUi.ps1 -Server crm-app-01,crm-app-02 -RecycleAppPool
.EXAMPLE
  .\Install-ModernUi.ps1 -Server crm-app-01 -CredentialFile $HOME\crm-admin.cred   # Export-Clixml'd PSCredential
#>
param(
    [Parameter(Mandatory)][string[]]$Server,
    [pscredential]$Credential,
    [string]$CredentialFile,
    [string]$WebRoot = 'C:\Program Files\Dynamics 365\CRMWeb',
    [string]$BackupRoot = 'C:\ModernUiBackup',
    [switch]$OverwriteConfig,
    [switch]$RecycleAppPool,
    [switch]$DryRun
)
$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$localModern = (Resolve-Path (Join-Path $here '..\uclient\modern')).Path
$line = (Get-Content (Join-Path $localModern 'INJECT.txt') -Raw -Encoding UTF8).Trim()
if (-not $Credential -and $CredentialFile) { $Credential = Import-Clixml $CredentialFile }
$remoteUclient = Join-Path $WebRoot 'uclient'
$lineRegex = '[ \t]*<script[^>\r\n]*/uclient/modern/modern\.(config\.)?js[^\r\n]*'

foreach ($srv in $Server) {
    $p = @{ ComputerName = $srv }; if ($Credential) { $p.Credential = $Credential }
    $s = New-PSSession @p
    try {
        $state = Invoke-Command -Session $s -ArgumentList $remoteUclient, $lineRegex, $line -ScriptBlock {
            param($u, $rx, $line)
            $f = Join-Path $u 'main.htm'
            $t = if (Test-Path $f) { [IO.File]::ReadAllText($f) } else { '' }
            $m = [regex]::Match($t, $rx)
            [pscustomobject]@{
                MainExists   = Test-Path $f
                Installed    = $m.Success
                Current      = $m.Success -and $m.Value.Trim() -eq $line
                HasAnchor    = $t.Contains('<!-- css -->')
                ModernExists = Test-Path (Join-Path $u 'modern')
                HasConfig    = Test-Path (Join-Path $u 'modern\modern.config.js')
            }
        }
        $action = if ($state.Current) { 'leave main.htm (line is current)' } elseif ($state.Installed) { 'replace the older line in main.htm' } else { 'insert the line into main.htm' }
        $keepCfg = $state.HasConfig -and -not $OverwriteConfig
        "== $srv"
        "main.htm present  : $($state.MainExists)   line: $(if ($state.Current) { 'current' } elseif ($state.Installed) { 'older version' } else { 'none' })   anchor found: $($state.HasAnchor)"
        "modern\ present   : $($state.ModernExists)   settings file: $(if ($keepCfg) { 'kept (server copy)' } else { 'from this package' })"
        if (-not $state.MainExists) { throw "uclient\main.htm not found under $WebRoot on $srv" }
        if (-not $state.Installed -and -not $state.HasAnchor) { throw 'main.htm has no "<!-- css -->" line - this CRM build differs; add the line from INJECT.txt by hand (see README).' }
        if ($DryRun) { "DRY RUN - would back up main.htm (+ modern\), copy modern\, $action" + $(if ($RecycleAppPool) { ', recycle CRMAppPool' } else { '' }); continue }

        $stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
        $backup = Invoke-Command -Session $s -ArgumentList $remoteUclient, $BackupRoot, $stamp -ScriptBlock {
            param($u, $root, $stamp)
            $d = Join-Path $root $stamp
            New-Item -ItemType Directory -Force $d | Out-Null
            Copy-Item (Join-Path $u 'main.htm') $d
            if (Test-Path (Join-Path $u 'modern')) { Copy-Item (Join-Path $u 'modern') $d -Recurse }
            $d
        }
        "Backup            : $backup (on $srv)"

        $cfgPath = Join-Path $remoteUclient 'modern\modern.config.js'
        $savedCfg = if ($keepCfg) { Invoke-Command -Session $s -ArgumentList $cfgPath -ScriptBlock { param($f) [IO.File]::ReadAllBytes($f) } } else { $null }
        Copy-Item -ToSession $s -Path $localModern -Destination $remoteUclient -Recurse -Force
        # new file times: IIS builds the ETag from the file time, and copied files keep the package's dates
        Invoke-Command -Session $s -ArgumentList (Join-Path $remoteUclient 'modern') -ScriptBlock { param($d) $now = Get-Date; Get-ChildItem $d -Recurse -File | ForEach-Object { $_.LastWriteTime = $now } }
        if ($savedCfg) { Invoke-Command -Session $s -ArgumentList $cfgPath, $savedCfg -ScriptBlock { param($f, $b) [IO.File]::WriteAllBytes($f, [byte[]]$b) } }
        'Copied            : uclient\modern' + $(if ($savedCfg) { ' (your modern.config.js kept; compare it with the new one for new options)' } else { '' })

        if (-not $state.Current) {
            Invoke-Command -Session $s -ArgumentList $remoteUclient, $line, $lineRegex -ScriptBlock {
                param($u, $line, $rx)
                $f = Join-Path $u 'main.htm'
                $bytes = [IO.File]::ReadAllBytes($f)
                $bom = $bytes.Length -ge 3 -and $bytes[0] -eq 0xEF -and $bytes[1] -eq 0xBB -and $bytes[2] -eq 0xBF
                $text = [IO.File]::ReadAllText($f)
                $eol = if ($text.Contains("`r`n")) { "`r`n" } else { "`n" }
                if ([regex]::IsMatch($text, $rx)) { $text = ([regex]$rx).Replace($text, [Text.RegularExpressions.MatchEvaluator] { param($m) "`t" + $line }, 1) }
                else { $text = $text.Replace("`t<!-- css -->", "`t" + $line + $eol + $eol + "`t<!-- css -->") }
                [IO.File]::WriteAllText($f, $text, (New-Object Text.UTF8Encoding($bom)))
            }
            'Patched           : uclient\main.htm'
        }

        if ($RecycleAppPool) {
            Invoke-Command -Session $s -ScriptBlock { Import-Module WebAdministration; Restart-WebAppPool -Name 'CRMAppPool' }
            'Recycled          : CRMAppPool'
        } else {
            'Note              : if the new look does not appear after a browser refresh, recycle CRMAppPool (-RecycleAppPool).'
        }
    } finally { Remove-PSSession $s }
}
if (-not $DryRun) { 'Done. Open an app and press Ctrl+F5 once. Add #modernui=off to the end of the address to compare with the stock look (that tab only).' }
