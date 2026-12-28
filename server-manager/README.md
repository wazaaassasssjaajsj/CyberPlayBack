# Kryvon Server Manager

Panel local para administrar **tu propio servidor Minecraft Java con Paper 1.20.1** desde Windows. Esta versión inicial no ofrece hosting a terceros y no publica el panel en Internet.

## Requisitos

- Windows 10/11.
- Node.js 20 o superior.
- Java instalado y disponible como comando `java`.
- Una carpeta existente que contenga tu archivo JAR de Paper 1.20.1.

## Instalación

1. Descargá y extraé el ZIP de la rama `feature/kryvon-server-manager`.
2. Entrá en la carpeta `server-manager`. Deben estar `agent.js`, `package.json`, `INICIAR-KRYVON.bat` y la carpeta `public`.
3. Ejecutá `INICIAR-KRYVON.bat`.
4. Cuando lo solicite, pegá la ruta completa de la carpeta de tu servidor Paper.
5. Escribí el nombre exacto del JAR, o presioná Enter para usar `paper-1.20.1.jar`.
6. El BAT genera un token de sesión. Copialo en el panel local que abre el navegador.
7. Dejá abierta la ventana de consola mientras uses el panel.

No se necesitan dependencias npm externas.

## Dirección local

El panel escucha únicamente en:

`http://127.0.0.1:47821`

El agente requiere un token de al menos 32 caracteres y valida las rutas antes de iniciar el JAR. Los comandos enviados desde el panel se escriben en la consola de Paper; no se ejecutan en CMD o PowerShell.

## Seguridad importante

- No compartas el token de sesión.
- No cambies el agente a `0.0.0.0`.
- No abras ni reenvíes el puerto 47821 en el router.
- No configures todavía un túnel público ni DNS para este panel.
- El panel no incluye todavía autenticación remota, HTTPS, protección CSRF ni acceso multiusuario.

## Alcance de esta versión

Incluye estado básico, inicio y apagado de Paper, consola y comandos. No incluye todavía copias de seguridad, explorador de archivos, métricas avanzadas, actualizaciones automáticas ni panel remoto.
