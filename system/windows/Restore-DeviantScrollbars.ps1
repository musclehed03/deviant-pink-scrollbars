# Undo Set-DeviantScrollbars.ps1 from its backup file.
$key = "HKCU:\Control Panel\Desktop\WindowMetrics"
$backup = Join-Path $env:USERPROFILE "deviant-scrollbars-backup.json"
if (Test-Path $backup) {
  $old = Get-Content $backup | ConvertFrom-Json
  Set-ItemProperty -Path $key -Name ScrollWidth  -Value $old.ScrollWidth
  Set-ItemProperty -Path $key -Name ScrollHeight -Value $old.ScrollHeight
  Write-Host "Restored your original scrollbar sizes. Sign out and back in to apply."
} else {
  # Windows default is -255 (17px).
  Set-ItemProperty -Path $key -Name ScrollWidth  -Value -255
  Set-ItemProperty -Path $key -Name ScrollHeight -Value -255
  Write-Host "No backup found; restored Windows default (17px). Sign out and back in."
}
