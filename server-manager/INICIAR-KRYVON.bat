@echo off
setlocal EnableExtensions
title Kryvon Server Manager - Installer

echo.
echo  KRYVON SERVER MANAGER
echo  Paper 1.20.1 - Windows 11
echo  --------------------------------------------
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] No se encontro Node.js.
  echo Instala Node.js 20 o superior desde https://nodejs.org/
  pause
  exit /b 1
)

where java >nul 2>nul
if errorlevel 1 (
  echo [ERROR] No se encontro Java en PATH.
  echo Instala Java compatible con Paper 1.20.1 y vuelve a abrir esta ventana.
  pause
  exit /b 1
)

echo Escribe la ruta COMPLETA de la carpeta de tu servidor Paper.
echo Ejemplo: C:\Minecraft\KryvonServer
set "SERVER_DIR="
set /p "SERVER_DIR=Carpeta del servidor: "
if not defined SERVER_DIR (
  echo [ERROR] No ingresaste una carpeta.
  pause
  exit /b 1
)
if not exist "%SERVER_DIR%\" (
  echo [ERROR] La carpeta no existe: "%SERVER_DIR%"
  pause
  exit /b 1
)

echo.
echo Nombre del archivo .jar de Paper (normalmente paper-1.20.1.jar).
set "PAPER_JAR=paper-1.20.1.jar"
set /p "PAPER_JAR=Archivo JAR [%PAPER_JAR%]: "
if not defined PAPER_JAR set "PAPER_JAR=paper-1.20.1.jar"
if not exist "%SERVER_DIR%\%PAPER_JAR%" (
  echo [ERROR] No se encontro "%PAPER_JAR%" dentro de "%SERVER_DIR%".
  pause
  exit /b 1
)

set "KRYVON_AGENT_TOKEN="
for /f %%T in ('powershell -NoProfile -Command "[guid]::NewGuid().ToString()"') do set "KRYVON_AGENT_TOKEN=%%T"
if not defined KRYVON_AGENT_TOKEN (
  echo [ERROR] No se pudo generar el token local.
  pause
  exit /b 1
)

set "MINECRAFT_SERVER_DIR=%SERVER_DIR%"
set "PAPER_JAR=%PAPER_JAR%"
set "KRYVON_PORT=47821"

cd /d "%~dp0"
if not exist "agent.js" (
  echo [ERROR] No se encontro agent.js. Ejecuta este BAT desde la carpeta server-manager.
  pause
  exit /b 1
)

echo.
echo  Configuracion completada.
echo  Panel local: http://127.0.0.1:47821
echo.
echo  TOKEN DE ESTA SESION:
echo  %KRYVON_AGENT_TOKEN%
echo.
echo  Copia el token en el panel. No lo compartas ni lo publiques.
echo  El agente escucha solo en tu PC; no abras puertos del router.
echo.

start "" powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 2; Start-Process 'http://127.0.0.1:47821'"
echo Iniciando agente... deja esta ventana abierta.
echo Para detener el agente, presiona Ctrl+C.
echo.
node agent.js
echo.
echo El agente se detuvo.
pause
