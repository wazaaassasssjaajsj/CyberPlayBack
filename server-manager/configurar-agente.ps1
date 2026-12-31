Add-Type -AssemblyName System.Windows.Forms
$configPath = Join-Path $PSScriptRoot "kryvon-config.json"
$config = $null

if (Test-Path $configPath) {
    try { $config = Get-Content -Raw -LiteralPath $configPath | ConvertFrom-Json } catch { $config = $null }
}
if ($config -and (Test-Path -LiteralPath $config.ServerDir -PathType Container)) {
    Write-Host ""
    Write-Host "Configuracion guardada:" -ForegroundColor Cyan
    Write-Host $config.ServerDir
    Write-Host ("Paper JAR: " + $config.PaperJar)
    $reuse = Read-Host "Usar esta configuracion? [S/n]"
    if ($reuse -notmatch '^(n|no)$') {
        if (Test-Path -LiteralPath (Join-Path $config.ServerDir $config.PaperJar) -PathType Leaf) { exit 0 }
    }
}

$dialog = New-Object System.Windows.Forms.FolderBrowserDialog
$dialog.Description = "Selecciona la carpeta principal de tu servidor Minecraft Paper"
$dialog.ShowNewFolderButton = $false
$dialog.SelectedPath = [Environment]::GetFolderPath("Desktop")
if ($dialog.ShowDialog() -ne [System.Windows.Forms.DialogResult]::OK) {
    Write-Host "No seleccionaste una carpeta." -ForegroundColor Yellow
    exit 2
}
$serverDir = $dialog.SelectedPath
$jars = @(Get-ChildItem -LiteralPath $serverDir -File -Filter "*.jar" | Sort-Object @{Expression={ if ($_.Name -match '^paper') {0} else {1} }}, Name)
if ($jars.Count -eq 0) {
    Write-Host "No se encontraron archivos .jar en la carpeta seleccionada." -ForegroundColor Red
    Write-Host "Elegí la carpeta donde está el JAR principal de Paper."
    exit 3
}
if ($jars.Count -eq 1) {
    $selectedJar = $jars[0].Name
} else {
    Write-Host ""
    Write-Host "Se encontraron varios archivos JAR. Elegí el de Paper:" -ForegroundColor Cyan
    for ($i = 0; $i -lt $jars.Count; $i++) { Write-Host ("[{0}] {1}" -f ($i + 1), $jars[$i].Name) }
    do {
        $choice = Read-Host ("Número [1-" + $jars.Count + "]")
        $number = 0
        $valid = [int]::TryParse($choice, [ref]$number) -and $number -ge 1 -and $number -le $jars.Count
        if (-not $valid) { Write-Host "Opción no válida." -ForegroundColor Yellow }
    } until ($valid)
    $selectedJar = $jars[$number - 1].Name
}
$config = [pscustomobject]@{ ServerDir = $serverDir; PaperJar = $selectedJar }
$config | ConvertTo-Json | Set-Content -LiteralPath $configPath -Encoding UTF8
Write-Host ""
Write-Host "Configuracion guardada correctamente." -ForegroundColor Green
Write-Host ("Carpeta: " + $serverDir)
Write-Host ("Paper: " + $selectedJar)
