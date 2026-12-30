param(
    [string]$OutputPath = ""
)

$ErrorActionPreference = "Stop"
$projectRoot = Split-Path -Parent $PSScriptRoot
$androidRoot = $PSScriptRoot
$appMain = Join-Path $androidRoot "app\src\main"
$buildDir = Join-Path $androidRoot "build"
$assetsDir = Join-Path $appMain "assets"
$resDir = Join-Path $appMain "res"
$manifest = Join-Path $appMain "AndroidManifest.xml"
$javaSource = Join-Path $appMain "java\ru\shadowrun5\sheet\MainActivity.java"
$keystore = Join-Path $androidRoot "debug.keystore"

if (-not $OutputPath) {
    $OutputPath = Join-Path (Split-Path -Parent $projectRoot) "Шадоуран Жить пожить.apk"
}

$sdk = $env:ANDROID_SDK_ROOT
if (-not $sdk) { $sdk = $env:ANDROID_HOME }
if (-not $sdk) { $sdk = Join-Path $env:LOCALAPPDATA "Android\Sdk" }
if (-not (Test-Path -LiteralPath $sdk)) { throw "Android SDK не найден. Установите Android SDK (platform 34, build-tools 34.0.0)." }

$buildTools = Join-Path $sdk "build-tools\36.1.0"
$androidJar = Join-Path $sdk "platforms\android-34\android.jar"
foreach ($required in @(
    (Join-Path $buildTools "aapt2.exe"),
    (Join-Path $buildTools "d8.bat"),
    (Join-Path $buildTools "zipalign.exe"),
    (Join-Path $buildTools "apksigner.bat"),
    $androidJar
)) {
    if (-not (Test-Path -LiteralPath $required)) { throw "Нет файла Android SDK: $required" }
}

$java = (Get-Command java.exe -ErrorAction Stop).Source
$javac = (Get-Command javac.exe -ErrorAction Stop).Source
$keytool = (Get-Command keytool.exe -ErrorAction Stop).Source
$jdkHome = Split-Path -Parent (Split-Path -Parent $java)
$env:JAVA_HOME = $jdkHome
$env:PATH = (Join-Path $jdkHome "bin") + ";" + $env:PATH

function Invoke-Native {
    param([string]$FilePath, [string[]]$Arguments)
    & $FilePath @Arguments
    if ($LASTEXITCODE -ne 0) { throw "Команда завершилась с кодом $LASTEXITCODE`: $FilePath" }
}

# Всегда пересобираем assets из актуального веб-листа, чтобы APK не отставал.
Copy-Item -LiteralPath (Join-Path $projectRoot "index.html") -Destination (Join-Path $assetsDir "index.html") -Force
Copy-Item -LiteralPath (Join-Path $projectRoot "styles.css") -Destination (Join-Path $assetsDir "styles.css") -Force
Copy-Item -LiteralPath (Join-Path $projectRoot "app.js") -Destination (Join-Path $assetsDir "app.js") -Force
# aapt2/AssetManager надёжно открывает вложенные asset-файлы не на всех
# версиях Android, поэтому каталог кладём в корень assets и отдаём по пути
# data/catalog.js через перехват запросов в MainActivity.
$legacyDataDir = Join-Path $assetsDir "data"
if (Test-Path -LiteralPath $legacyDataDir) { Remove-Item -LiteralPath $legacyDataDir -Recurse -Force }
Copy-Item -LiteralPath (Join-Path $projectRoot "data\catalog.js") -Destination (Join-Path $assetsDir "catalog.js") -Force
Copy-Item -LiteralPath (Join-Path $projectRoot "data\life-modules.js") -Destination (Join-Path $assetsDir "life-modules.js") -Force
Copy-Item -LiteralPath (Join-Path $projectRoot "data\auto-bonuses.js") -Destination (Join-Path $assetsDir "auto-bonuses.js") -Force
Copy-Item -LiteralPath (Join-Path $projectRoot "data\gear-accessories.js") -Destination (Join-Path $assetsDir "gear-accessories.js") -Force
Copy-Item -LiteralPath (Join-Path $projectRoot "data\reference.js") -Destination (Join-Path $assetsDir "reference.js") -Force

if (Test-Path -LiteralPath $buildDir) { Remove-Item -LiteralPath $buildDir -Recurse -Force }
New-Item -ItemType Directory -Force -Path $buildDir, (Join-Path $buildDir "classes"), (Join-Path $buildDir "dex"), (Join-Path $buildDir "gen") | Out-Null

$aapt2 = Join-Path $buildTools "aapt2.exe"
$resZip = Join-Path $buildDir "res.zip"
$baseApk = Join-Path $buildDir "base.apk"
Invoke-Native $aapt2 @("compile", "--dir", $resDir, "-o", $resZip)
Invoke-Native $aapt2 @("link", "--manifest", $manifest, "-I", $androidJar, "-A", $assetsDir,
    "-o", $baseApk, "--java", (Join-Path $buildDir "gen"), $resZip)

$rJava = Join-Path $buildDir "gen\ru\shadowrun5\sheet\R.java"
$classesDir = Join-Path $buildDir "classes"
Invoke-Native $javac @("--release", "8", "-encoding", "UTF-8", "-classpath", $androidJar,
    "-d", $classesDir, $javaSource, $rJava)

$classFiles = Get-ChildItem -LiteralPath $classesDir -Recurse -Filter "*.class" | ForEach-Object { $_.FullName }
if (-not $classFiles) { throw "javac не создал class-файлы" }
$dexDir = Join-Path $buildDir "dex"
$d8Args = @("--lib", $androidJar, "--min-api", "24", "--output", $dexDir) + $classFiles
Invoke-Native (Join-Path $buildTools "d8.bat") $d8Args
$dexFile = Join-Path $dexDir "classes.dex"
if (-not (Test-Path -LiteralPath $dexFile)) { throw "d8 не создал classes.dex" }

Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive = [System.IO.Compression.ZipFile]::Open($baseApk, "Update")
try {
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
        $archive, $dexFile, "classes.dex", [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
} finally {
    $archive.Dispose()
}

$alignedApk = Join-Path $buildDir "aligned.apk"
Invoke-Native (Join-Path $buildTools "zipalign.exe") @("-f", "4", $baseApk, $alignedApk)

if (-not (Test-Path -LiteralPath $keystore)) {
    Invoke-Native $keytool @("-genkeypair", "-v", "-keystore", $keystore, "-storepass", "android",
        "-alias", "shadowrun", "-keypass", "android", "-keyalg", "RSA", "-keysize", "2048",
        "-validity", "10000", "-dname", "CN=Shadowrun Sheet, OU=Local, O=Shadowrun, C=RU", "-noprompt")
}

$signedApk = Join-Path $buildDir "signed.apk"
Invoke-Native (Join-Path $buildTools "apksigner.bat") @("sign", "--ks", $keystore,
    "--ks-key-alias", "shadowrun", "--ks-pass", "pass:android", "--key-pass", "pass:android",
    "--out", $signedApk, $alignedApk)
Invoke-Native (Join-Path $buildTools "apksigner.bat") @("verify", "--verbose", "--print-certs", $signedApk)

$outputDir = Split-Path -Parent $OutputPath
if ($outputDir -and -not (Test-Path -LiteralPath $outputDir)) {
    New-Item -ItemType Directory -Force -Path $outputDir | Out-Null
}
Copy-Item -LiteralPath $signedApk -Destination $OutputPath -Force

Write-Host ""
Write-Host ("APK: " + $OutputPath)
Write-Host ("Размер: " + (Get-Item -LiteralPath $OutputPath).Length + " байт")
