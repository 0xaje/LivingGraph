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
# The gnokey password is typed once (masked), held only in this process's memory and written to gnokey's
# stdin. Every transaction is simulated first; its gas limit and fee come from that simulation and the
# chain's current gas price, and nothing is broadcast until you type YES. The script stops at the first failure.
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
  return ($o.Result + $e.Result) -replace 'Enter password\.\s*', ''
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

# Simulate, size the gas and fee from the result, then broadcast. Returns $true on success.
function Send-Tx([string]$label, [string[]]$txArgs, [string]$password, [string]$signer = $Key) {
  $common = @('-chainid', $net.chain, '-remote', $net.rpc, '-insecure-password-stdin')
  if ($KeyHome) { $common += @('-home', $KeyHome) }
  $common += $signer
  $price = Get-GasPrice
  $sim = Invoke-Gnokey (@('maketx') + $txArgs + @('-gas-fee', '1000000ugnot', '-gas-wanted', '50000000', '-max-deposit', '50000000ugnot', '-broadcast', '-simulate', 'only') + $common) "$password`n"
  $used = Get-Field $sim 'GAS USED'
  if (-not $used) { Write-Host "  Simulation failed:`n$sim"; return $false }
  $storage = 0; $sf = [regex]::Match($sim, 'STORAGE FEE:\s*(\d+)ugnot'); if ($sf.Success) { $storage = [int64]$sf.Groups[1].Value }
  $wanted = [int64][math]::Ceiling($used * 1.25)
  $fee = [int64][math]::Ceiling($wanted * $price.ugnot / $price.gas * 1.1) + 1
  # The deposit is a ceiling: the chain charges only the storage actually used. Some nodes (Onyx) do not report the
  # storage fee in a simulation, and a deploy sent with too small a ceiling was accepted without storing the package.
  $floor = if ($txArgs[0] -eq 'addpkg') { 10000000 } else { 3000000 }
  $deposit = [int64][math]::Max($floor, [math]::Ceiling($storage * 1.2))
  Write-Host ("  simulated: gas {0:N0}, fee {1}, storage deposit {2}, deposit ceiling {3}" -f $used, (Format-Gnot $fee), (Format-Gnot $storage), (Format-Gnot $deposit))
  $out = Invoke-Gnokey (@('maketx') + $txArgs + @('-gas-fee', "${fee}ugnot", '-gas-wanted', "$wanted", '-max-deposit', "${deposit}ugnot", '-broadcast', '-simulate', 'skip') + $common) "$password`n"
  if ($out -notmatch 'OK!') { Write-Host "  Broadcast failed:`n$out"; return $false }
  $out -split "`n" | Where-Object { $_ -match '^(HEIGHT|TX HASH|GAS USED|TOTAL TX COST)' } | ForEach-Object { Write-Host "  $($_.Trim())" }
  $h = [regex]::Match($out, '(?m)^HEIGHT:\s*(\d+)'); $t = [regex]::Match($out, '(?m)^TX HASH:\s*(\S+)')
  return @{height = if ($h.Success) { [int64]$h.Groups[1].Value } else { $null }; hash = if ($t.Success) { $t.Groups[1].Value } else { $null }}
}
function Get-KeyAddress([string]$name) {
  $argv = @('list'); if ($KeyHome) { $argv += @('-home', $KeyHome) }
  $m = [regex]::Match((Invoke-Gnokey $argv ''), "(?m)^\d+\.\s+$([regex]::Escape($name))\s.*?addr:\s*(g1[0-9a-z]{38})")
  if (-not $m.Success) { throw "No gnokey key named $name. Create one with: gnokey add $name" }
  return $m.Groups[1].Value
}
function Read-KeyPassword([string]$name) {
  $secure = Read-Host "gnokey password for $name" -AsSecureString
  return [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))
}

function Read-Password {
  $secure = Read-Host "gnokey password for $Key" -AsSecureString
  return [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))
}
function Confirm-Network([string]$what) {
  Write-Host "`n$what on $($net.label) from $Address"
  Write-Host ("Balance now: {0}" -f (Format-Gnot (Get-Balance)))
  if ((Read-Host 'Type YES to sign and broadcast') -cne 'YES') { Write-Host 'Nothing was sent.'; exit 1 }
}

# Dot-sourcing loads the functions above without running a command (used to test the signing path).
if ($MyInvocation.InvocationName -eq '.') { return }

# Without this, .NET prefixes redirected stdin with a UTF-8 byte-order mark and the password never matches.
$previousInput = [Console]::InputEncoding
[Console]::InputEncoding = New-Object System.Text.UTF8Encoding $false
$password = $null
try {
  switch ($Command) {
    'check' {
      $price = Get-GasPrice
      Write-Host "Network:   $($net.label) via $($net.rpc)"
      Write-Host "Gas price: $($price.ugnot)ugnot per $($price.gas) gas"
      Write-Host ("Address:   {0}  balance {1}" -f $Address, (Format-Gnot (Get-Balance)))
      foreach ($r in 'dataset', 'model', 'compute') {
        $q = Invoke-Gnokey @('query', 'vm/qfile', '-data', "$ns/$r", '-remote', $net.rpc) ''
        $state = if ($q -match "$r\.gno") { 'deployed' } else { 'not deployed' }
        Write-Host ("Realm:     {0,-62} {1}" -f "$ns/$r", $state)
      }
      $staged = if (Test-Path $StageDir) { (Resolve-Path $StageDir).Path } else { 'missing' }
      Write-Host "Staged:    $staged"
    }
    'upload' {
      if (-not $Realm) { throw 'Pass -Realm dataset, model or compute.' }
      $dir = Join-Path $StageDir $Realm
      if (-not (Test-Path (Join-Path $dir "$Realm.gno"))) { throw "No staged source at $dir. Run: node scripts/stage-realms.mjs $Address <new-directory>" }
      Confirm-Network "Upload $ns/$Realm"
      $password = Read-Password
      $ok = Send-Tx "upload $Realm" @('addpkg', '-pkgpath', "$ns/$Realm", '-pkgdir', (Resolve-Path $dir).Path) $password
      if (-not $ok) { exit 1 }
    }
    'demo' {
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
      $password = Read-Password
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
      $keys = @{steward = $Key; author = $(if ($Author) { $Author } else { $Key }); challenger = $(if ($Challenger) { $Challenger } else { $Key })}
      $who = @{}; foreach ($role in 'steward', 'author', 'challenger') { $who[$role] = Get-KeyAddress $keys[$role] }
      if ($who.steward -ne $Address) { throw "The key $Key is $($who.steward), not the deployer $Address." }
      $stage = Join-Path $PSScriptRoot "..\.local\story-$Network-$(Get-Date -Format yyyyMMddHHmmss)"
      $core = if ($Subpath) { "$Address/$Subpath" } else { $Address }
      $json = & node (Join-Path $PSScriptRoot 'story.mjs') --plan $core $who.steward $who.author $who.challenger $stage
      if ($LASTEXITCODE -ne 0) { throw 'Could not stage the story.' }
      $plan = ($json -join "`n") | ConvertFrom-Json
      Write-Host "`nThe BLS story: $($plan.steps.Count) transactions on $($net.label)$(if ($From -gt 1) { ", starting at step $From" })"
      foreach ($role in 'steward', 'author', 'challenger') {
        $n = @($plan.steps | Where-Object { $_.signer -eq $role }).Count
        Write-Host ("  {0,-10} {1,-24} {2}  {3,2} transactions  balance {4}" -f $role, $keys[$role], $who[$role], $n, (Format-Gnot (Get-Balance $who[$role])))
      }
      foreach ($p in $plan.realms.PSObject.Properties) { Write-Host ("  realm {0,-8} {1}" -f $p.Name, $p.Value) }
      $funding = @()
      if ($Fund -gt 0) {
        if ($Network -eq 'mainnet') { throw '-Fund moves test GNOT only; it is refused on mainnet.' }
        foreach ($role in 'author', 'challenger') {
          if ($who[$role] -ne $who.steward -and (Get-Balance $who[$role]) -lt ([int64]$Fund * 1000000) -and $funding -notcontains $who[$role]) { $funding += $who[$role] }
        }
        foreach ($a in $funding) { Write-Host ("  then send {0} test GNOT from the deployer to {1}" -f $Fund, $a) }
      }
      if ((Read-Host 'Type YES to sign and broadcast all of it') -cne 'YES') { Write-Host 'Nothing was sent.'; exit 1 }
      $passwords = @{}
      foreach ($k in ($keys.Values | Sort-Object -Unique)) { $passwords[$k] = Read-KeyPassword $k }
      $log = @()
      foreach ($a in $funding) {
        Write-Host "`nFund $a with $Fund test GNOT"
        $r = Send-Tx "fund $a" @('send', '-to', $a, '-send', "$($Fund * 1000000)ugnot") $passwords[$Key] $Key
        if (-not $r) { Write-Host 'Stopped: funding failed. Nothing after it was sent.'; exit 1 }
      }
      $n = 0
      foreach ($s in $plan.steps) {
        $n++
        if ($n -lt $From) { continue }
        Write-Host "`n[$n/$($plan.steps.Count)] $($s.label)  ($($s.signer))"
        $signer = $keys[$s.signer]
        if ($s.kind -eq 'addpkg') { $txArgs = @('addpkg', '-pkgpath', $s.pkgpath, '-pkgdir', $s.pkgdir) }
        else { $txArgs = @('call', '-pkgpath', $s.pkgpath, '-func', $s.func); foreach ($a in $s.args) { $txArgs += @('-args', [string]$a) } }
        $r = Send-Tx $s.label $txArgs $passwords[$signer] $signer
        if (-not $r) { Write-Host "Stopped: step $n failed. Nothing after it was sent. Resume with -From $n."; exit 1 }
        if ($s.kind -eq 'addpkg') {
          # Chains with the inert code-submission policy park a new package until an approver (the gpao oracle)
          # type-checks and enables it. Wait for it to go live, up to five minutes.
          $status = ''; $reason = ''
          for ($i = 0; $i -lt 60; $i++) {
            $meta = Invoke-Gnokey @('query', 'vm/qpkgmeta_json', '-data', $s.pkgpath, '-remote', $net.rpc) ''
            $status = [regex]::Match($meta, '"status":"([a-z]+)"').Groups[1].Value
            $reason = [regex]::Match($meta, '"reason":"([^"]*)"').Groups[1].Value
            if ($status -eq 'live') { break }
            if (-not $status -and ((Invoke-Gnokey @('query', 'vm/qfile', '-data', $s.pkgpath, '-remote', $net.rpc) '') -match '\.gno')) { $status = 'live'; break }
            if ($i -eq 0) { Write-Host "  waiting for the chain to approve and enable it ($reason)" }
            Start-Sleep -Seconds 5
          }
          if ($status -ne 'live') { Write-Host "Stopped: $($s.pkgpath) is $status after five minutes ($reason). Nothing after it was sent. When it is live, resume with -From $($n + 1)."; exit 1 }
          Write-Host '  live on the chain'
        }
        $log += [ordered]@{step = $n; label = $s.label; role = $s.signer; signer = $who[$s.signer]; height = $r.height; hash = $r.hash}
      }
      $out = Join-Path $PSScriptRoot "..\.local\story-$Network.json"
      [ordered]@{chain = $net.chain; realms = $plan.realms; startHeight = $log[0].height; transactions = $log} | ConvertTo-Json -Depth 5 | Set-Content -Encoding utf8 $out
      Write-Host "`nAll $($plan.steps.Count) transactions confirmed. Heights and hashes: $((Resolve-Path $out).Path)"
    }
  }
} finally {
  $password = $null; $passwords = $null
  [Console]::InputEncoding = $previousInput
}
