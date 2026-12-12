param([switch]$ServeOnly)
$ErrorActionPreference='Stop'
$url='http://127.0.0.1:8767'
$ok=$false
try {$r=Invoke-RestMethod "$url/health" -TimeoutSec 2; if($r.plugin -ne 'cities-skylines2-planner'){throw 'Port belongs to another service'}; $ok=$true} catch {if($_.Exception.Message -eq 'Port belongs to another service'){throw}}
if(-not $ok){
 $script=Join-Path $PSScriptRoot 'serve-board.mjs'
 $proc=Start-Process -FilePath 'node.exe' -ArgumentList ('"'+$script+'"') -WindowStyle Hidden -PassThru
 $proc | Select-Object Id,StartTime | ConvertTo-Json | Set-Content (Join-Path (Split-Path $PSScriptRoot) 'board-server.json') -Encoding UTF8
 for($i=0;$i -lt 20;$i++){Start-Sleep -Milliseconds 250;try{$r=Invoke-RestMethod "$url/health" -TimeoutSec 1;if($r.plugin -eq 'cities-skylines2-planner'){$ok=$true;break}}catch{}}
}
if(-not $ok){throw 'Planning board did not start; check port 8767'}
if(-not $ServeOnly){Start-Process $url}
Write-Output $url
