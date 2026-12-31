@echo off
setlocal EnableExtensions
title Kryvon Panel - Agente local

echo.
echo  KRYVON PANEL
echo  Configuracion del agente Minecraft
echo  --------------------------------------------
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] No se encontro Node.js 20 o superior.
  echo Instala Node.js desde https://nodejs.org/
  pause
  exit /b 1
)
where java >nul 2>nul
if errorlevel 1 (
  echo [ERROR] No se encontro Java en PATH.
  echo Instala Java compatible con Paper 1.20.1.
  pause
  exit /b 1
)

cd /d "%~dp0"
if not exist "agent.js" (
  echo [ERROR] No se encontro agent.js.
  pause
  exit /b 1
)
if not exist "configurar-agente.ps1" (
  echo [ERROR] Falta configurar-agente.ps1.
  pause
  exit /b 1
)

echo.
echo Selecciona o confirma la carpeta de tu servidor en la ventana que aparecera.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0configurar-agente.ps1"
if errorlevel 1 (
  echo.
  echo [ERROR] No se pudo configurar la carpeta del servidor o el archivo Paper.
  pause
  exit /b 1
)

for /f "usebackq delims=" %%I in (`powershell -NoProfile -Command "$c=Get-Content -Raw -LiteralPath '%~dp0kryvon-config.json' | ConvertFrom-Json; $c.ServerDir"`) do set "MINECRAFT_SERVER_DIR=%%I"
for /f "usebackq delims=" %%I in (`powershell -NoProfile -Command "$c=Get-Content -Raw -LiteralPath '%~dp0kryvon-config.json' | ConvertFrom-Json; $c.PaperJar"`) do set "PAPER_JAR=%%I"
if not defined MINECRAFT_SERVER_DIR (
  echo [ERROR] No se pudo leer la carpeta guardada.
  pause
  exit /b 1
)
if not defined PAPER_JAR (
  echo [ERROR] No se pudo leer el JAR de Paper.
  pause
  exit /b 1
)

echo.
echo Introduci el token de acceso que vas a usar en Kryvon Panel.
echo Debe tener al menos 32 caracteres. Se utiliza tanto aqui como en el panel web.
set "KRYVON_AGENT_TOKEN="
set /p "KRYVON_AGENT_TOKEN=Token de Kryvon Panel: "
if not defined KRYVON_AGENT_TOKEN (
  echo [ERROR] El token no puede estar vacio.
  pause
  exit /b 1
)
powershell -NoProfile -Command "if ($env:KRYVON_AGENT_TOKEN.Length -lt 32) { exit 1 }"
if errorlevel 1 (
  echo [ERROR] El token debe tener al menos 32 caracteres.
  pause
  exit /b 1
)

set "KRYVON_PORT=47821"
echo.
echo Carpeta: %MINECRAFT_SERVER_DIR%
echo Paper: %PAPER_JAR%
echo Panel local: http://127.0.0.1:47821
echo.
echo Pega el mismo token en el apartado Acceso seguro del panel.
echo No compartas el token ni abras el puerto 47821 en el router.
echo Deja esta ventana abierta mientras uses el agente.
echo.
start "" powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 2; Start-Process 'http://127.0.0.1:47821'"
node agent.js
echo.
echo El agente se detuvo.
pause
