param([switch]$CheckOnly)
$ErrorActionPreference='Stop'
$root=$PSScriptRoot
$plugin=Join-Path $root 'plugins\cities-skylines2-planner'
$manifest=Get-Content (Join-Path $plugin '.codex-plugin\plugin.json') -Raw -Encoding UTF8 | ConvertFrom-Json
if($manifest.name -ne 'cities-skylines2-planner'){throw 'Unexpected plugin package'}
$node=Get-Command node.exe -ErrorAction SilentlyContinue
if(-not $node){throw 'Node.js 18+ is required'}
$major=[int]((& $node.Source --version).TrimStart('v').Split('.')[0])
if($major -lt 18){throw 'Node.js 18+ is required'}
$cli=Get-Command codex.exe -ErrorAction SilentlyContinue
if($cli){$cliPath=$cli.Source}else{
 $bin=Join-Path $env:LOCALAPPDATA 'OpenAI\Codex\bin'
 $candidate=Get-ChildItem $bin -Filter codex.exe -Recurse -File | Sort-Object LastWriteTime -Descending | Select-Object -First 1
 if(-not $candidate){throw 'Codex CLI was not found'}
 $cliPath=$candidate.FullName
}
if($CheckOnly){[PSCustomObject]@{Plugin=$manifest.name;Version=$manifest.version;Root=$root;NodeMajor=$major;CLI=$cliPath;Ready=$true} | ConvertTo-Json;return}
$cfg=Join-Path $env:USERPROFILE '.codex\config.toml'
$backup=Join-Path (Split-Path $root) ('config-backup-'+(Get-Date -Format yyyyMMdd-HHmmss)+'.toml')
if(Test-Path -LiteralPath $cfg){Copy-Item -LiteralPath $cfg -Destination $backup}
$mcpPath=Join-Path $plugin '.mcp.json';$mcp=Get-Content $mcpPath -Raw -Encoding UTF8 | ConvertFrom-Json
$mcp.mcpServers.cities2.command=$node.Source
$mcp.mcpServers.cities2.args=@((Join-Path $plugin 'mcp\dist\index.js'))
$mcp.mcpServers.cities2.env.CS2_PLANNER_DATA=Join-Path $plugin data
$mcp.mcpServers.cities2.env.CS2_EXTENSION_DATA=if($env:CS2_EXTENSION_DATA){$env:CS2_EXTENSION_DATA}else{Join-Path $plugin 'journal'}
$mcp.mcpServers.cities2.env.CS2_BRIDGE_INSTALL_REPORT=Join-Path $plugin 'bridge-installation.json'
$mcp | ConvertTo-Json -Depth 10 | Set-Content -LiteralPath $mcpPath -Encoding UTF8
Push-Location (Join-Path $plugin mcp)
try{
 if(-not(Test-Path node_modules)){& npm.cmd ci --ignore-scripts --no-audit --no-fund;if($LASTEXITCODE -ne 0){throw 'Dependency install failed'}}
 & npm.cmd run build;if($LASTEXITCODE -ne 0){throw 'MCP build failed'}
}finally{Pop-Location}
& $cliPath plugin marketplace add $root --json
if($LASTEXITCODE -ne 0){throw 'Marketplace registration failed'}
& $cliPath plugin add cities-skylines2-planner@cities2-local --json
if($LASTEXITCODE -ne 0){throw 'Plugin installation failed'}
Write-Output 'Installed. Existing chats may need a new session or a desktop-app reload to discover the plugin.'
Write-Output 'Keep CS2_EXTENSION_DATA at the existing operation journal.'
Write-Output 'If a legacy global cs2 MCP server is also enabled, disable that duplicate entry after saving its previous settings.'
