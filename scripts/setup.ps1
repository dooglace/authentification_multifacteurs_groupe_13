# Installation de nFactors pour un equipier qui vient de cloner le depot.
# Installe les dependances, cree le .env, cree la base MySQL, lance les migrations.

$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

function Step($t) { Write-Host ""; Write-Host "==> $t" -ForegroundColor Magenta }
function Ok($t)   { Write-Host "    OK  $t" -ForegroundColor Green }
function Fail($t) { Write-Host ""; Write-Host "ERREUR : $t" -ForegroundColor Red; exit 1 }
function Need($cmd, $hint) {
    if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) { Fail "$cmd est introuvable. $hint" }
}

Step "Verification des prerequis"
Need php      "Ajoutez C:\xampp\php a la variable PATH puis ouvrez un NOUVEAU terminal."
Need composer "Installez Composer : https://getcomposer.org/download"
Need node     "Installez Node.js (LTS) : https://nodejs.org"
if (-not (Test-Path "backend\artisan")) { Fail "backend\artisan est introuvable. Lancez setup.bat depuis la racine du projet clone." }

$phpId = [int](& php -r "echo PHP_VERSION_ID;" 2>$null | Select-Object -Last 1)
if ($phpId -lt 80200) { Fail "PHP 8.2 ou plus est requis. Mettez XAMPP a jour." }
$modules = (& php -m 2>$null) -join "`n"
$missing = @('curl','fileinfo','mbstring','openssl','pdo_mysql','zip','tokenizer','xml','ctype') | Where-Object { $modules -notmatch "(?im)^$_$" }
if ($missing) { Fail ("Extensions PHP manquantes : " + ($missing -join ', ') + ". Activez-les dans C:\xampp\php\php.ini (retirez le ';' devant extension=<nom>).") }
Ok "PHP, Composer, Node"

Step "Installation des dependances PHP (backend)"
Push-Location backend
& composer install --no-interaction
if ($LASTEXITCODE -ne 0) { Pop-Location; Fail "composer install a echoue. Si le message parle de 'dotenv' ou d'espaces, verifiez backend\.env." }

if (-not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
    Ok ".env cree depuis .env.example"
} else {
    Ok ".env existant conserve"
}
if ((Get-Content ".env" -Raw) -notmatch "APP_KEY=base64:") {
    & php artisan key:generate --force --no-interaction
}

Step "Creation de la base MySQL"
$mysql = (Get-Command mysql -ErrorAction SilentlyContinue).Source
if (-not $mysql -and (Test-Path "C:\xampp\mysql\bin\mysql.exe")) { $mysql = "C:\xampp\mysql\bin\mysql.exe" }
if ($mysql) {
    & $mysql -u root -e "CREATE DATABASE IF NOT EXISTS nfactors CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
    if ($LASTEXITCODE -ne 0) { Pop-Location; Fail "Connexion MySQL impossible. Demarrez MySQL dans le panneau XAMPP, puis relancez setup.bat." }
    Ok "Base nfactors prete"
} else {
    Write-Host "    mysql.exe introuvable : creez la base 'nfactors' dans phpMyAdmin (utf8mb4_unicode_ci)." -ForegroundColor Yellow
}

Step "Creation des tables"
& php artisan config:clear --no-interaction | Out-Null
& php artisan migrate --force --no-interaction
if ($LASTEXITCODE -ne 0) { Pop-Location; Fail "Les migrations ont echoue. Lancez 'php artisan migrate' dans backend pour voir le detail." }
Ok "Tables creees"
Pop-Location

Step "Installation des dependances npm"
& npm install
if ($LASTEXITCODE -ne 0) { Fail "npm install (racine) a echoue." }
& npm --prefix frontend install
if ($LASTEXITCODE -ne 0) { Fail "npm install (frontend) a echoue." }

Write-Host ""
Write-Host "Installation terminee." -ForegroundColor Green
Write-Host "1. Renseignez MAIL_USERNAME / MAIL_PASSWORD / MAIL_FROM_ADDRESS dans backend\.env (voir README)."
Write-Host "2. Lancez le projet : start.bat"
Write-Host "3. Ouvrez http://localhost:5173"
