param(
  [string]$Source = "release\OMEGA-PROTOCOL-Web-Play-v1.0.0.zip",
  [int]$PartSizeMB = 45
)

$sourcePath = (Resolve-Path $Source).Path
$outputDir = Split-Path $sourcePath -Parent
$baseName = [System.IO.Path]::GetFileName($sourcePath)
$partSize = $PartSizeMB * 1MB
Get-ChildItem -Path $outputDir -Filter "$baseName.part*" -File -ErrorAction SilentlyContinue | Remove-Item -Force

$sourceStream = [System.IO.File]::OpenRead($sourcePath)
$buffer = New-Object byte[] (1MB)
$partNumber = 0
$manifest = @()
try {
  while ($sourceStream.Position -lt $sourceStream.Length) {
    $partNumber++
    $partName = "$baseName.part$($partNumber.ToString('000'))"
    $partPath = Join-Path $outputDir $partName
    $partStream = [System.IO.File]::Create($partPath)
    $remaining = $partSize
    try {
      while ($remaining -gt 0 -and $sourceStream.Position -lt $sourceStream.Length) {
        $readSize = [Math]::Min($buffer.Length, $remaining)
        $read = $sourceStream.Read($buffer, 0, $readSize)
        if ($read -le 0) { break }
        $partStream.Write($buffer, 0, $read)
        $remaining -= $read
      }
    } finally {
      $partStream.Dispose()
    }
    $manifest += [PSCustomObject]@{
      File = $partName
      Bytes = (Get-Item $partPath).Length
      SHA256 = (Get-FileHash $partPath -Algorithm SHA256).Hash
    }
  }
} finally {
  $sourceStream.Dispose()
}

$manifest | ConvertTo-Json | Set-Content (Join-Path $outputDir 'OMEGA-PROTOCOL-Web-Play-v1.0.0-parts.json') -Encoding UTF8
$manifest | Format-Table -AutoSize
