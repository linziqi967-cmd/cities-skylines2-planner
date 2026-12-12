param([switch]$CheckOnly,[string]$RestoreBackup)
$ErrorActionPreference='Stop'
$bridgeRoot=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\bridge-candidate'))
$modDir=[IO.Path]::GetFullPath((Join-Path ($env:LOCALAPPDATA+'Low') 'Colossal Order\Cities Skylines II\Mods\CS2MCP'))
$backupRoot=(Join-Path (Split-Path $PSScriptRoot) 'backups')
$reportPath=(Join-Path (Split-Path $PSScriptRoot) 'bridge-installation.json')
$allowed=@('CS2MCP.dll','CS2MCP.pdb','UIBridge.js')
function Target([string]$name){
 if($name -notin $allowed){throw 'Unexpected bridge filename'}
 $path=[IO.Path]::GetFullPath((Join-Path $modDir $name))
 if((Split-Path $path -Parent) -ne $modDir){throw 'Bridge target escaped its intended directory'}
 return $path
}
function GameRunning {return [bool](Get-Process -Name Cities2 -ErrorAction SilentlyContinue)}
function Hash([string]$path){return (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant()}
if(GameRunning){[PSCustomObject]@{status='deferred_game_running';gameFilesChanged=$false;runtimeVerified=$false;reason='Close normally when convenient; do not force-stop the game'} | ConvertTo-Json;return}
if($RestoreBackup){
 $restore=[IO.Path]::GetFullPath($RestoreBackup)
 $base=[IO.Path]::GetFullPath($backupRoot).TrimEnd('\')+'\'
 if(-not $restore.StartsWith($base,[StringComparison]::OrdinalIgnoreCase)){throw 'Restore source must stay inside the bridge backup directory'}
 $manifest=Get-Content -LiteralPath (Join-Path $restore manifest.json) -Raw -Encoding UTF8 | ConvertFrom-Json
 if($manifest.modDirectory -ne $modDir){throw 'Backup belongs to another mod directory'}
 foreach($row in $manifest.files){
  $dest=Target $row.name
  if(Test-Path -LiteralPath $dest){$current=Hash $dest;if($current -ne $row.installedHash -and $current -ne $row.originalHash){throw ('Bridge file was changed by another operation: '+$row.name)}}
  if($row.existed){$saved=Join-Path $restore $row.name;if((Hash $saved) -ne $row.originalHash){throw 'Backup hash mismatch'}}
 }
 if($CheckOnly){[PSCustomObject]@{status='restore_ready';backup=$restore;runtimeVerified=$false} | ConvertTo-Json;return}
 foreach($row in $manifest.files){
  if(GameRunning){throw 'Game started during recovery; no further files changed'}
  $dest=Target $row.name
  if($row.existed){Copy-Item -LiteralPath (Join-Path $restore $row.name) -Destination $dest -Force}
  elseif(Test-Path -LiteralPath $dest){if((Hash $dest) -ne $row.installedHash){throw 'Refusing to remove a modified bridge component'};Remove-Item -LiteralPath $dest}
 }
 $result=[PSCustomObject]@{status='restored_previous_files';deployedVersion=[Diagnostics.FileVersionInfo]::GetVersionInfo((Target 'CS2MCP.dll')).FileVersion;backup=$restore;runtimeVerified=$false;restoredAt=(Get-Date).ToUniversalTime().ToString('O')}
 $result | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $reportPath -Encoding UTF8
 $result | ConvertTo-Json -Depth 8
 return
}
$evidence=Get-Content -LiteralPath (Join-Path $bridgeRoot build-evidence.json) -Raw -Encoding UTF8 | ConvertFrom-Json
foreach($name in $allowed){$source=Join-Path $bridgeRoot $name;if(-not(Test-Path -LiteralPath $source)){throw ('Missing staged component '+$name)};if((Hash $source) -ne $evidence.files.$name){throw ('Staged hash mismatch: '+$name)}}
if(-not(Test-Path -LiteralPath (Target 'CS2MCP.dll'))){throw 'Existing CS2MCP bridge not found; this updater does not install a second bridge'}
if($CheckOnly){[PSCustomObject]@{status='ready';candidateVersion=$evidence.version;gameRunning=$false;modDirectory=$modDir;runtimeVerified=$false} | ConvertTo-Json;return}
$backup=Join-Path $backupRoot ('native-ui-'+(Get-Date -Format yyyyMMdd-HHmmss)+'-'+[guid]::NewGuid().ToString('N').Substring(0,6))
New-Item -ItemType Directory -Path $backup -Force | Out-Null
$rows=@()
foreach($name in $allowed){
 $dest=Target $name;$exists=Test-Path -LiteralPath $dest
 $oldHash=$null;if($exists){$oldHash=Hash $dest;Copy-Item -LiteralPath $dest -Destination (Join-Path $backup $name);if((Hash (Join-Path $backup $name)) -ne $oldHash){throw 'Backup verification failed'}}
 $rows += [PSCustomObject]@{name=$name;existed=$exists;originalHash=$oldHash;installedHash=$evidence.files.$name}
}
[PSCustomObject]@{modDirectory=$modDir;createdAt=(Get-Date).ToUniversalTime().ToString('O');files=$rows} | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $backup manifest.json) -Encoding UTF8
# Publish the script/debug symbols first and DLL last. Native protocol mismatch fails closed.
foreach($name in @('UIBridge.js','CS2MCP.pdb','CS2MCP.dll')){
 if(GameRunning){throw ('Game started during update; backup retained at '+$backup)}
 $dest=Target $name
 Copy-Item -LiteralPath (Join-Path $bridgeRoot $name) -Destination $dest -Force
 if((Hash $dest) -ne $evidence.files.$name){throw ('Installed component hash mismatch: '+$name)}
}
$result=[PSCustomObject]@{status='installed_awaiting_game_load';deployedVersion=$evidence.version;deployedAt=(Get-Date).ToUniversalTime().ToString('O');gameFilesChanged=$true;runtimeVerified=$false;lastProvenLoadedVersion='0.9.0';modDirectory=$modDir;backup=$backup;files=$rows;note='Same existing CS2MCP bridge; not a second mod. Game loading, Cohtml callbacks and UI behavior remain unverified.'}
$result | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $reportPath -Encoding UTF8
$result | ConvertTo-Json -Depth 8
