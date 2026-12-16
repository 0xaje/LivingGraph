# LivingGraph release helper for gnokey on Windows PowerShell 5.1 or later.
#
#   & .\scripts\release.ps1 check   -Network mainnet                  # read-only: chain, gas price, balance, realms
#   & .\scripts\release.ps1 upload  -Network mainnet -Realm dataset   # simulate, show the cost, ask, then broadcast
#   & .\scripts\release.ps1 demo    -Network mainnet                  # the 11 calls of the first, single-deployer demonstration
#   & .\scripts\release.ps1 story   -Network onyx -Author <key> -Challenger <key> [-Fund 10] [-From <step>]
#       # deploy the core realms under gno.land/r/<deployer> and run the BLS story of scripts/story.mjs:
#       # the deployer is the data steward; the author and challenger keys sign their own steps and own their
#       # contributor realms. Each deployment is checked to be served before the next step. -From resumes at a step.
#       # -Fund sends that many test GNOT from the deployer to a role below it (not on mainnet).
#
# -Network dev targets the local chain from scripts/dev-chain.mjs; -KeyHome points gnokey at another keybase.
#
# On mainnet each step asks before signing a simulation and again after displaying costs.
# The story saves each confirmed receipt before waiting for package activation.
param(
  [Parameter(Mandatory, Position = 0)][ValidateSet('check', 'upload', 'demo', 'story')][string]$Command,
  [Parameter(Mandatory)][ValidateSet('dev', 'onyx', 'mainnet')][string]$Network,
  [ValidateSet('dataset', 'model', 'compute')][string]$Realm,
  [string]$Address = 'g1ejfrgs5k3c6375jzz7laynqcajr3r495g9wmzj',
  [string]$Key = 'livinggraph-deployer',
  [string]$StageDir,
  [string]$Subpath = '',
  [int]$From = 1,
  [string]$Author,
  [string]$Challenger,
  [int]$Fund = 0,
  [string]$KeyHome,
  [string]$Journal,
  [string]$Gnokey = (Join-Path $HOME 'Documents\gno-tools\gnokey.exe')
)
$ErrorActionPreference = 'Continue'
$net = @{
  dev     = @{chain = 'dev';       rpc = 'http://127.0.0.1:26657';                 label = 'local development chain'}
  onyx    = @{chain = 'onyx-1';    rpc = 'https://rpc.onyx.testnets.gno.land:443'; label = 'Onyx testnet (test GNOT)'}
  mainnet = @{chain = 'gnoland-1'; rpc = 'https://rpc.gno.land:443';               label = 'MAINNET gnoland-1 (real GNOT)'}
}[$Network]
$ns = "gno.land/r/$Address"
if (-not $StageDir) { $StageDir = Join-Path $PSScriptRoot "..\.local\stage-$Network" }

function Invoke-Gnokey([string[]]$argv, [string]$stdin) {
  $psi = New-Object System.Diagnostics.ProcessStartInfo
  $psi.FileName = $Gnokey
  $psi.Arguments = ($argv | ForEach-Object { '"' + ($_ -replace '"', '\"') + '"' }) -join ' '
  $psi.UseShellExecute = $false
  $psi.RedirectStandardInput = $true; $psi.RedirectStandardOutput = $true; $psi.RedirectStandardError = $true
  $p = [System.Diagnostics.Process]::Start($psi)
  if ($stdin) { $p.StandardInput.Write($stdin) }
  $p.StandardInput.Close()
  $o = $p.StandardOutput.ReadToEndAsync(); $e = $p.StandardError.ReadToEndAsync(); $p.WaitForExit()
  $output = ($o.Result + $e.Result) -replace 'Enter password\.\s*', ''
  $code = $p.ExitCode
  $p.Dispose()
  if ($code -ne 0) { throw "gnokey exited ${code}: $output" }
  return $output
}
function Get-Field([string]$out, [string]$name) {
  $m = [regex]::Match($out, "(?m)^$name\s*:?\s*(-?\d+)"); if ($m.Success) { [int64]$m.Groups[1].Value } else { $null }
}
function Get-GasPrice {
  $out = Invoke-Gnokey @('query', 'auth/gasprice', '-remote', $net.rpc) ''
  $gas = [regex]::Match($out, '"gas":\s*"(\d+)"'); $price = [regex]::Match($out, '"price":\s*"(\d+)ugnot"')
  if (-not ($gas.Success -and $price.Success)) { throw "Could not read the gas price from $($net.rpc)" }
  return @{gas = [int64]$gas.Groups[1].Value; ugnot = [int64]$price.Groups[1].Value}
}
function Format-Gnot([int64]$ugnot) { '{0:N6} GNOT' -f ($ugnot / 1e6) }
function Get-Balance([string]$of = $Address) {
  $out = Invoke-Gnokey @('query', "bank/balances/$of", '-remote', $net.rpc) ''
  $m = [regex]::Match($out, '(\d+)ugnot'); if ($m.Success) { [int64]$m.Groups[1].Value } else { [int64]0 }
}

function Assert-Network {
  $status = (Invoke-RestMethod -Uri "$($net.rpc.TrimEnd('/'))/status" -TimeoutSec 20 -ErrorAction Stop).result
  if ($status.node_info.network -cne $net.chain -or $status.sync_info.catching_up -ne $false) {
    throw "Expected a synced $($net.chain) RPC at $($net.rpc)."
  }
  return $status
}

function Get-PackageState([string]$path) {
  $out = Invoke-Gnokey @('query', 'vm/qpkgmeta_json', '-data', $path, '-remote', $net.rpc) ''
  $line = $out -split '\r?\n' | Where-Object { $_ -match '^\s*(?:data:\s*)?\{"path":' } | Select-Object -Last 1
  if (-not $line) { throw "Could not determine the package state for $path." }
  $state = ($line -replace '^\s*data:\s*', '') | ConvertFrom-Json -ErrorAction Stop
  if ($state.path -cne $path -or $state.status -cnotin @('absent', 'inert', 'live')) { throw "Unexpected package state for $path." }
  return $state
}

function Save-Journal($state, [string]$file) {
  $temp = "$file.$([Guid]::NewGuid()).tmp"
  [IO.File]::WriteAllText($temp, ($state | ConvertTo-Json -Depth 8))
  if ([IO.File]::Exists($file)) { [IO.File]::Replace($temp, $file, "$file.previous") }
  else { [IO.File]::Move($temp, $file) }
}

function Wait-Package([string]$path) {
  for ($i = 0; $i -lt 60; $i++) {
    $meta = Get-PackageState $path
    if ($meta.status -ceq 'live') { Write-Host "  live: $path"; return }
    if ($meta.status -cne 'inert') { throw "$path has status '$($meta.status)'. Check GPAS before resuming." }
    if ($i -eq 0) { Write-Host "  waiting for package approval: $path" }
    Start-Sleep -Seconds 5
  }
  throw "$path is still pending. The upload is already journaled. Resume once GPAS shows it is live."
}

# BeforeBroadcast durably records the attempt after approval and before sending it.
function Send-Tx([string]$label, [string[]]$txArgs, [string]$password, [string]$signer = $Key, [scriptblock]$BeforeBroadcast) {
  $common = @('-chainid', $net.chain, '-remote', $net.rpc, '-insecure-password-stdin')
  if ($KeyHome) { $common += @('-home', $KeyHome) }
  $common += $signer
  if ($Network -eq 'mainnet') {
    Write-Host "  $label on $($net.chain) as $signer"
    if ((Read-Host 'Type SIMULATE to sign a dry run') -cne 'SIMULATE') { throw 'Stopped before signing this step.' }
  }
  $price = Get-GasPrice
  $sim = Invoke-Gnokey (@('maketx') + $txArgs + @('-gas-fee', '1000000ugnot', '-gas-wanted', '50000000', '-max-deposit', '10000000ugnot', '-broadcast', '-simulate', 'only') + $common) "$password`n"
  $used = Get-Field $sim 'GAS USED'
  if ($null -eq $used -or $used -le 0) { throw "Missing gas measurement for $label." }
  $storage = 0; $sf = [regex]::Match($sim, 'STORAGE FEE:\s*(\d+)ugnot'); if ($sf.Success) { $storage = [int64]$sf.Groups[1].Value }
  $wanted = [int64][math]::Ceiling($used * 1.25)
  $fee = [int64][math]::Ceiling($wanted * $price.ugnot / $price.gas * 1.1) + 1
  # The deposit is a ceiling: the chain charges only the storage actually used. Some nodes (Onyx) do not report the
  # storage fee in a simulation, and a deploy sent with too small a ceiling was accepted without storing the package.
  $floor = if ($txArgs[0] -eq 'addpkg') { 10000000 } else { 3000000 }
  $deposit = [int64][math]::Max($floor, [math]::Ceiling($storage * 1.2))
  $storageLabel = if ($sf.Success) { Format-Gnot $storage } else { 'no storage fee reported' }
  Write-Host ("  simulated: gas {0:N0}, fee {1}, storage {2}, deposit ceiling {3}" -f $used, (Format-Gnot $fee), $storageLabel, (Format-Gnot $deposit))
  if ($Network -eq 'mainnet') {
    if ((Get-Balance (Get-KeyAddress $signer)) -lt ($fee + $deposit)) { throw "Balance below the fee plus deposit ceiling for $signer." }
    if ((Read-Host 'Type YES to sign and broadcast this transaction') -cne 'YES') { throw 'Stopped before broadcasting this step.' }
  }
  if ($BeforeBroadcast) { & $BeforeBroadcast }
  $out = Invoke-Gnokey (@('maketx') + $txArgs + @('-gas-fee', "${fee}ugnot", '-gas-wanted', "$wanted", '-max-deposit', "${deposit}ugnot", '-broadcast', '-simulate', 'skip') + $common) "$password`n"
  $out -split "`n" | Where-Object { $_ -match '^(HEIGHT|TX HASH|GAS USED|TOTAL TX COST)' } | ForEach-Object { Write-Host "  $($_.Trim())" }
  $h = [regex]::Match($out, '(?m)^HEIGHT:\s*(\d+)'); $t = [regex]::Match($out, '(?m)^TX HASH:\s*(\S+)')
  if ($out -notmatch '(?m)^OK!\s*$' -or -not $h.Success -or [int64]$h.Groups[1].Value -lt 1 -or
      -not $t.Success -or $t.Groups[1].Value -cnotmatch '^(?:[A-Za-z0-9+/]{43}=|[a-fA-F0-9]{64})$') {
    throw "Broadcast outcome for $label needs reconciliation: $out"
  }
  return @{height = [int64]$h.Groups[1].Value; hash = $t.Groups[1].Value}
}
function Get-KeyAddress([string]$name) {
  $argv = @('list'); if ($KeyHome) { $argv += @('-home', $KeyHome) }
  $m = [regex]::Match((Invoke-Gnokey $argv ''), "(?m)^\d+\.\s+$([regex]::Escape($name))\s.*?addr:\s*(g1[0-9a-z]{38})")
  if (-not $m.Success) { throw "No gnokey key named $name. Create one with: gnokey add $name" }
  return $m.Groups[1].Value
}
function Read-KeyPassword([string]$name) {
  $secure = Read-Host "gnokey password for $name" -AsSecureString
  $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try { return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr); $secure.Dispose() }
}
function Confirm-Network([string]$what) {
  Write-Host "`n$what on $($net.label) from $Address"
  Write-Host ("Balance now: {0}" -f (Format-Gnot (Get-Balance)))
  if ($Network -ne 'mainnet' -and (Read-Host 'Type YES to run on this network') -cne 'YES') { throw 'Nothing was sent.' }
}

function Get-StoryAccounts {
  if ($Network -eq 'mainnet' -and (-not $Author -or -not $Challenger)) { throw 'Pass all three Onyx key names.' }
  $keys = [ordered]@{steward = $Key; author = $(if ($Author) { $Author } else { $Key }); challenger = $(if ($Challenger) { $Challenger } else { $Key })}
  $who = [ordered]@{}
  foreach ($role in $keys.Keys) { $who[$role] = Get-KeyAddress $keys[$role] }
  if ($who.steward -cne $Address) { throw "The key $Key is $($who.steward), not the deployer $Address." }
  if ($Network -eq 'mainnet') {
    $manifest = Get-Content -LiteralPath (Join-Path $PSScriptRoot '../evidence/deployment.json') -Raw | ConvertFrom-Json
    foreach ($role in $keys.Keys) {
      if ($who[$role] -cne $manifest.onyxV2.roles.$role) { throw "The $role key does not match the submitted Onyx story." }
    }
    if ($Subpath) { throw 'The mainnet story uses the same flat realm paths as Onyx.' }
  }
  return @{keys = $keys; addresses = $who}
}

function Get-StoryPlan($who) {
  $stage = Join-Path $PSScriptRoot ("../.local/story-$Network-" + [Guid]::NewGuid())
  New-Item -ItemType Directory -Path (Split-Path $stage) -Force -ErrorAction Stop | Out-Null
  $core = if ($Subpath) { "$Address/$Subpath" } else { $Address }
  $json = & node (Join-Path $PSScriptRoot 'story.mjs') --plan $core $who.steward $who.author $who.challenger $stage
  if ($LASTEXITCODE -ne 0) { throw 'Could not stage the story.' }
  return ($json -join "`n" | ConvertFrom-Json -ErrorAction Stop)
}

function Get-PlanDigest($plan) {
  $steps = foreach ($s in $plan.steps) {
    $files = @()
    if ($s.kind -eq 'addpkg') {
      $files = @(Get-ChildItem -LiteralPath $s.pkgdir -File | Sort-Object Name | ForEach-Object {
        "$($_.Name)=$((Get-FileHash -LiteralPath $_.FullName).Hash)"
      })
    }
    [ordered]@{role = $s.signer; kind = $s.kind; path = $s.pkgpath; func = $s.func; args = @($s.args); files = $files}
  }
  $sha = [Security.Cryptography.SHA256]::Create()
  try { return [BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes(($steps | ConvertTo-Json -Depth 6 -Compress)))).Replace('-', '') }
  finally { $sha.Dispose() }
}

function Test-StoryCheckpoint($state, $plan, [string]$digest) {
  if ($state.schema -cne 'livinggraph/story-journal/1' -or $state.chain -cne $net.chain -or $state.planDigest -cne $digest) {
    throw 'The journal belongs to a different release plan or network.'
  }
  if ($state.pendingStep) { throw "Step $($state.pendingStep) may have been broadcast. Reconcile its on-chain outcome before resuming." }
  if ($state.lastCompleted -lt 0 -or $state.lastCompleted -gt $plan.steps.Count -or @($state.transactions).Count -ne $state.lastCompleted) {
    throw 'Invalid release checkpoint.'
  }
  for ($i = 0; $i -lt $state.lastCompleted; $i++) {
    if ($state.transactions[$i].step -ne ($i + 1) -or $state.transactions[$i].height -lt 1 -or -not $state.transactions[$i].hash) {
      throw 'Invalid confirmed receipt in the release journal.'
    }
  }
}

# Dot-sourcing loads the functions above without running a command (used to test the signing path).
if ($MyInvocation.InvocationName -eq '.') { return }

# Without this, .NET prefixes redirected stdin with a UTF-8 byte-order mark and the password never matches.
$previousInput = [Console]::InputEncoding
[Console]::InputEncoding = New-Object System.Text.UTF8Encoding $false
$password = $null
$journalLock = $null
try {
  $status = Assert-Network
  switch ($Command) {
    'check' {
      $price = Get-GasPrice
      Write-Host "Network:   $($status.node_info.network) at height $($status.sync_info.latest_block_height), node $($status.build_version), via $($net.rpc)"
      Write-Host "Gas price: $($price.ugnot)ugnot per $($price.gas) gas"
      if ($Author -or $Challenger) {
        $accounts = Get-StoryAccounts
        $plan = Get-StoryPlan $accounts.addresses
        foreach ($role in $accounts.keys.Keys) {
          $addr = $accounts.addresses[$role]
          $n = @($plan.steps | Where-Object { $_.signer -eq $role }).Count
          Write-Host ("  {0} {1} {2}  {3} planned transactions  balance {4}" -f $role, $accounts.keys[$role], $addr, $n, (Format-Gnot (Get-Balance $addr)))
        }
        foreach ($p in $plan.realms.PSObject.Properties) {
          $meta = Get-PackageState $p.Value
          Write-Host "  $($p.Value)  $($meta.status)"
        }
        Write-Host "Staged plan SHA-256: $(Get-PlanDigest $plan)"
        break
      }
      Write-Host ("Address:   {0}  balance {1}" -f $Address, (Format-Gnot (Get-Balance)))
      foreach ($r in 'dataset', 'model', 'compute') {
        $meta = Get-PackageState "$ns/$r"
        Write-Host ("Realm:     {0,-62} {1}" -f "$ns/$r", $meta.status)
      }
      $staged = if (Test-Path $StageDir) { (Resolve-Path $StageDir).Path } else { 'missing' }
      Write-Host "Staged:    $staged"
    }
    'upload' {
      if ((Get-KeyAddress $Key) -cne $Address) { throw 'The signer must match the deployer address.' }
      if (-not $Realm) { throw 'Pass -Realm dataset, model or compute.' }
      $dir = Join-Path $StageDir $Realm
      if (-not (Test-Path (Join-Path $dir "$Realm.gno"))) { throw "No staged source at $dir. Run: node scripts/stage-realms.mjs $Address <new-directory>" }
      Confirm-Network "Upload $ns/$Realm"
      if ((Get-PackageState "$ns/$Realm").status -cne 'absent') { throw 'The target package path is already in use.' }
      $password = Read-KeyPassword $Key
      $ok = Send-Tx "upload $Realm" @('addpkg', '-pkgpath', "$ns/$Realm", '-pkgdir', (Resolve-Path $dir).Path) $password
      if (-not $ok) { exit 1 }
    }
    'demo' {
      if ((Get-KeyAddress $Key) -cne $Address) { throw 'The signer must match the deployer address.' }
      $steps = @(
        @('Publish rainfall v1',           'dataset', 'PublishDocumented', @('rainfall', '0', '12,18,30', 'mm', 'https://example.invalid/rainfall', 'CC-BY-4.0')),
        @('Create rainfall-mean',          'model',   'Create',            @('rainfall-mean', 'rainfall', 'mean')),
        @('Record rainfall-mean on v1',    'model',   'Record',            @('rainfall-mean', '0')),
        @('Publish corrected rainfall v2', 'dataset', 'PublishDocumented', @('rainfall', '1', '24,36,48', 'mm', 'https://example.invalid/rainfall', 'CC-BY-4.0')),
        @('Record rainfall-mean on v2',    'model',   'Record',            @('rainfall-mean', '0')),
        @('Publish initial-mean (v1)',     'compute', 'Publish',           @('initial-mean', 'rainfall', '1', 'mean')),
        @('Compose change-in-mean (v2)',   'compute', 'Publish',           @('change-in-mean', 'rainfall', '2', 'mean,@initial-mean,-')),
        @('Record change-in-mean',         'compute', 'Record',            @('change-in-mean')),
        @('Publish temperature-c v1',      'dataset', 'PublishDocumented', @('temperature-c', '0', '5,10,-3,8', 'Cel', 'https://example.invalid/temperature', 'CC0-1.0')),
        @('Create temperature-mean',       'model',   'Create',            @('temperature-mean', 'temperature-c', 'mean')),
        @('Record temperature-mean on v1', 'model',   'Record',            @('temperature-mean', '1'))
      )
      Confirm-Network "$($steps.Count) demo transactions"
      $password = Read-KeyPassword $Key
      $n = 0
      foreach ($s in $steps) {
        $n++
        Write-Host "`n[$n/$($steps.Count)] $($s[0])"
        $txArgs = @('call', '-pkgpath', "$ns/$($s[1])", '-func', $s[2])
        foreach ($a in $s[3]) { $txArgs += @('-args', $a) }
        if (-not (Send-Tx $s[0] $txArgs $password)) { Write-Host "Stopped: step $n failed. Nothing after it was sent."; exit 1 }
      }
      Write-Host "`nAll $($steps.Count) transactions confirmed."
    }
    'story' {
      $accounts = Get-StoryAccounts
      $keys = $accounts.keys; $who = $accounts.addresses
      $plan = Get-StoryPlan $who
      $digest = Get-PlanDigest $plan
      if (-not $Journal) { $Journal = Join-Path $PSScriptRoot "../.local/story-$Network.json" }
      $Journal = [IO.Path]::GetFullPath($ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Journal))
      $journalLock = [IO.File]::Open("$Journal.lock", 'OpenOrCreate', 'Write', 'None')
      if ([IO.File]::Exists($Journal)) {
        $state = Get-Content -LiteralPath $Journal -Raw | ConvertFrom-Json -ErrorAction Stop
        Test-StoryCheckpoint $state $plan $digest
      } else {
        $state = [pscustomobject][ordered]@{schema = 'livinggraph/story-journal/1'; chain = $net.chain; planDigest = $digest; realms = $plan.realms;
          startHeight = $null; lastCompleted = 0; pendingStep = $null; transactions = @()}
      }
      $next = $state.lastCompleted + 1
      if ($PSBoundParameters.ContainsKey('From') -and $From -ne $next) { throw "The journal requires the next step to be $next." }
      if ($next -gt $plan.steps.Count) { Write-Host "The story is already complete. See $Journal."; break }
      $From = $next
      for ($i = 0; $i -lt $state.lastCompleted; $i++) {
        if ($plan.steps[$i].kind -eq 'addpkg') { Wait-Package $plan.steps[$i].pkgpath }
      }
      Write-Host "`nThe BLS story: $($plan.steps.Count) transactions on $($net.label)$(if ($From -gt 1) { ", starting at step $From" })"
      foreach ($role in 'steward', 'author', 'challenger') {
        $n = @($plan.steps | Where-Object { $_.signer -eq $role }).Count
        Write-Host ("  {0,-10} {1,-24} {2}  {3,2} transactions  balance {4}" -f $role, $keys[$role], $who[$role], $n, (Format-Gnot (Get-Balance $who[$role])))
      }
      foreach ($p in $plan.realms.PSObject.Properties) { Write-Host ("  realm {0,-8} {1}" -f $p.Name, $p.Value) }
      $funding = @()
      if ($Fund -gt 0) {
        if ($Network -eq 'mainnet') { throw '-Fund moves test GNOT only; it is refused on mainnet.' }
        if ($From -gt 1) { throw 'Omit -Fund when resuming a story.' }
        foreach ($role in 'author', 'challenger') {
          if ($who[$role] -ne $who.steward -and (Get-Balance $who[$role]) -lt ([int64]$Fund * 1000000) -and $funding -notcontains $who[$role]) { $funding += $who[$role] }
        }
        foreach ($a in $funding) { Write-Host ("  then send {0} test GNOT from the deployer to {1}" -f $Fund, $a) }
      }
      if ($Network -ne 'mainnet' -and (Read-Host 'Type YES to run the story on this network') -cne 'YES') { throw 'Nothing was sent.' }
      $passwords = @{}
      foreach ($a in $funding) {
        Write-Host "`nFund $a with $Fund test GNOT"
        if (-not $passwords.ContainsKey($Key)) { $passwords[$Key] = Read-KeyPassword $Key }
        $r = Send-Tx "fund $a" @('send', '-to', $a, '-send', "$($Fund * 1000000)ugnot") $passwords[$Key] $Key
        if (-not $r) { Write-Host 'Stopped: funding failed. Nothing after it was sent.'; exit 1 }
      }
      $n = 0
      foreach ($s in $plan.steps) {
        $n++
        if ($n -lt $From) { continue }
        Write-Host "`n[$n/$($plan.steps.Count)] $($s.label)  ($($s.signer))"
        $signer = $keys[$s.signer]
        if ($s.kind -eq 'addpkg') {
          if ((Get-PackageState $s.pkgpath).status -cne 'absent') { throw "Package path already in use: $($s.pkgpath). Check receipts before resuming." }
          $txArgs = @('addpkg', '-pkgpath', $s.pkgpath, '-pkgdir', $s.pkgdir)
        }
        else { $txArgs = @('call', '-pkgpath', $s.pkgpath, '-func', $s.func); foreach ($a in $s.args) { $txArgs += @('-args', [string]$a) } }
        if (-not $passwords.ContainsKey($signer)) { $passwords[$signer] = Read-KeyPassword $signer }
        $r = Send-Tx $s.label $txArgs $passwords[$signer] $signer {
          $state.pendingStep = $n
          Save-Journal $state $Journal
        }
        $state.transactions = @($state.transactions) + [ordered]@{step = $n; label = $s.label; role = $s.signer; signer = $who[$s.signer]; height = $r.height; hash = $r.hash}
        if ($n -eq 1) { $state.startHeight = $r.height }
        $state.lastCompleted = $n
        $state.pendingStep = $null
        Save-Journal $state $Journal
        if ($s.kind -eq 'addpkg') { Wait-Package $s.pkgpath }
      }
      Write-Host "`nAll $($plan.steps.Count) transactions confirmed. Heights and hashes: $Journal"
    }
  }
} finally {
  if ($journalLock) { $journalLock.Dispose() }
  $password = $null; $passwords = $null
  [Console]::InputEncoding = $previousInput
}
