$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'release.ps1') check -Network mainnet
$ErrorActionPreference = 'Stop'

function Assert-True($condition, [string]$message) {
  if (-not $condition) { throw $message }
}

$testDir = Join-Path ([IO.Path]::GetTempPath()) "livinggraph-release-test-$([Guid]::NewGuid())"
New-Item -ItemType Directory -Path $testDir | Out-Null
$testJournal = Join-Path $testDir 'story.json'
$hash = [Convert]::ToBase64String([byte[]](1..32))
$calls = [Collections.Generic.List[string]]::new()
$answers = [Collections.Generic.Queue[string]]::new()
$state = [pscustomobject]@{schema = 'livinggraph/story-journal/1'; chain = 'gnoland-1'; planDigest = 'test';
  lastCompleted = 0; pendingStep = $null; transactions = @()}

function Read-Host { return $answers.Dequeue() }
function Get-GasPrice { return @{gas = 1000; ugnot = 1} }
function Get-KeyAddress { return 'public-test-address' }
function Get-Balance { return 50000000 }
function Invoke-Gnokey([string[]]$argv, [string]$stdin) {
  $mode = $argv[([Array]::IndexOf($argv, '-simulate') + 1)]
  $calls.Add($mode)
  if ($mode -eq 'only') { return "OK!`nGAS USED: 22254143`nSTORAGE FEE: 400000ugnot" }
  $pending = Get-Content -LiteralPath $testJournal -Raw | ConvertFrom-Json
  Assert-True ($pending.pendingStep -eq 1) 'The pending step must be saved before any broadcast.'
  Assert-True ($argv -contains '30601ugnot') 'The quoted gas fee must be used in the broadcast.'
  return "OK!`nHEIGHT: 42`nTX HASH: $hash"
}

try {
  $before = { $state.pendingStep = 1; Save-Journal $state $testJournal }
  $answers.Enqueue('NO')
  try { Send-Tx 'test' @('addpkg') '' 'test' $before; throw 'Expected signing to stop.' }
  catch { Assert-True ($_.Exception.Message -eq 'Stopped before signing this step.') $_.Exception.Message }
  Assert-True ($calls.Count -eq 0) 'A declined simulation used gnokey.'

  $answers.Enqueue('SIMULATE')
  $answers.Enqueue('NO')
  try { Send-Tx 'test' @('addpkg') '' 'test' $before; throw 'Expected broadcasting to stop.' }
  catch { Assert-True ($_.Exception.Message -eq 'Stopped before broadcasting this step.') $_.Exception.Message }
  Assert-True (($calls -join ',') -eq 'only') 'A declined broadcast sent a transaction.'
  Assert-True (-not (Test-Path -LiteralPath $testJournal)) 'A declined broadcast created a checkpoint.'

  $answers.Enqueue('SIMULATE')
  $answers.Enqueue('YES')
  $receipt = Send-Tx 'test' @('addpkg') '' 'test' $before
  Assert-True ($receipt.height -eq 42 -and $receipt.hash -ceq $hash) 'Receipt did not preserve height and hash.'
  $plan = @{steps = @(@{kind = 'addpkg'})}
  try { Test-StoryCheckpoint $state $plan 'test'; throw 'Expected a pending checkpoint to refuse a retry.' }
  catch { Assert-True ($_.Exception.Message -match 'may have been broadcast') $_.Exception.Message }
  $state.pendingStep = $null
  $state.lastCompleted = 1
  $state.transactions = @(@{step = 1; height = $receipt.height; hash = $receipt.hash})
  Save-Journal $state $testJournal
  Test-StoryCheckpoint (Get-Content -LiteralPath $testJournal -Raw | ConvertFrom-Json) $plan 'test'
  Write-Host 'Release confirmations, receipt handling and resume guards passed.'
} finally {
  foreach ($file in @($testJournal, "$testJournal.previous")) {
    if (Test-Path -LiteralPath $file) { Remove-Item -LiteralPath $file }
  }
  Remove-Item -LiteralPath $testDir
}
