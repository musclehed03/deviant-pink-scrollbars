# Deviant Pink Scrollbars - Windows system windows (classic Win32 bars)
# Windows does not let anyone recolor system scrollbars, but their SIZE is
# a real setting. This makes them finger-sized (default 50px) everywhere
# Windows still draws classic scrollbars. Browsers get the pink bars from
# the extension. Run in PowerShell; sign out/in to see it everywhere.
param([int]$WidthPx = 50)

$key = "HKCU:\Control Panel\Desktop\WindowMetrics"
$backup = Join-Path $env:USERPROFILE "deviant-scrollbars-backup.json"

if (-not (Test-Path $backup)) {
  $cur = Get-ItemProperty -Path $key
  @{ ScrollWidth = $cur.ScrollWidth; ScrollHeight = $cur.ScrollHeight } |
    ConvertTo-Json | Set-Content $backup
  Write-Host "Backed up your current sizes to $backup"
}

# Windows stores these in twips: value = -15 x pixels.
$value = -15 * $WidthPx
Set-ItemProperty -Path $key -Name ScrollWidth  -Value $value
Set-ItemProperty -Path $key -Name ScrollHeight -Value $value
Write-Host "Classic scrollbars set to ${WidthPx}px. Sign out and back in to apply everywhere."
Write-Host "Undo: .\Restore-DeviantScrollbars.ps1"
