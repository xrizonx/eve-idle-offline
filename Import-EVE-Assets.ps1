# Windows native control panel. Each operation runs in an independent console.
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$node = (Get-Command node.exe -ErrorAction Stop).Source
$form = New-Object Windows.Forms.Form
$form.Text = 'EvE-Offline-IDLEL3S - EVE Reference Data Manager'
$form.Size = New-Object Drawing.Size(630,440)
$form.StartPosition = 'CenterScreen'
$panel = New-Object Windows.Forms.FlowLayoutPanel
$panel.Dock = 'Fill'; $panel.FlowDirection = 'TopDown'; $panel.WrapContents = $false; $panel.AutoScroll = $true
$form.Controls.Add($panel)
$label = New-Object Windows.Forms.Label
$label.Text = 'Reference-only SDE imports. Game catalogs and saves are never overwritten. Use Import-All-Art.cmd for artwork.'
$label.AutoSize = $true; $label.MaximumSize = New-Object Drawing.Size(580,0); $panel.Controls.Add($label)
function Add-Action([string]$caption,[string[]]$arguments) {
  $button = New-Object Windows.Forms.Button
  $button.Text = $caption; $button.Width = 560; $button.Height = 32
  $runArgs = @('"' + (Join-Path $PSScriptRoot 'Import-EVE-Assets.js') + '"') + $arguments
  $button.Add_Click({ Start-Process -FilePath $node -ArgumentList $runArgs -WorkingDirectory $PSScriptRoot -Wait }.GetNewClosure())
  $panel.Controls.Add($button)
}
Add-Action 'Download official SDE (reference only)' @('sde')
$compare = New-Object Windows.Forms.Button; $compare.Text='Compare downloaded SDE with game catalog'; $compare.Width=560; $compare.Height=32
$compare.Add_Click({$dialog=New-Object Windows.Forms.FolderBrowserDialog;$dialog.Description='Select a complete release folder inside reference-data';if($dialog.ShowDialog() -eq 'OK'){Start-Process -FilePath $node -ArgumentList @('"'+(Join-Path $PSScriptRoot 'Import-EVE-Assets.js')+'"','compare','"'+$dialog.SelectedPath+'"','sde-comparison.json') -WorkingDirectory $PSScriptRoot -Wait}});$panel.Controls.Add($compare)
$local = New-Object Windows.Forms.Button; $local.Text='Import a downloaded JSONL SDE ZIP (reference only)'; $local.Width=560; $local.Height=32
$local.Add_Click({$dialog=New-Object Windows.Forms.OpenFileDialog;$dialog.Filter='JSONL ZIP (*.zip)|*.zip';if($dialog.ShowDialog() -eq 'OK'){Start-Process -FilePath $node -ArgumentList @('"'+(Join-Path $PSScriptRoot 'Import-EVE-Assets.js')+'"','local-sde','"'+$dialog.FileName+'"') -WorkingDirectory $PSScriptRoot -Wait}});$panel.Controls.Add($local)
[void]$form.ShowDialog()
