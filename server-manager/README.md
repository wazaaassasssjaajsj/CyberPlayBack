# Kryvon Server Manager — fase inicial

Panel local + agente para administrar **tu propio servidor Minecraft Java Paper 1.20.1** desde Windows 11. No es un servicio de hosting ni ofrece servidores a terceros.

## Estado actual

Esta rama contiene una primera base funcional:
- Panel web servido por el agente local.
- Inicio/detención graceful del proceso Paper configurado.
- Consola en memoria y envío de comandos al proceso Minecraft.
- Tarjetas de información y enlaces a repositorios públicos de GitHub.
- Autenticación local mediante token.
- El agente escucha exclusivamente en `127.0.0.1`.

Todavía NO incluye métricas reales de CPU/RAM, gestión de archivos, backups, OAuth de GitHub, acceso remoto ni instalador Windows. No se debe publicar el puerto del agente ni conectarlo a un túnel público en esta fase.

## Requisitos

- Windows 11
- Node.js 20 o superior
- Java compatible con Paper 1.20.1
- Tu servidor Paper 1.20.1 ya descargado y configurado

## Configuración PowerShell

Desde esta carpeta:

```powershell
$env:KRYVON_AGENT_TOKEN = [Convert]::ToBase64String((1..48 | ForEach-Object { Get-Random -Maximum 256 }))
$env:MINECRAFT_SERVER_DIR = "C:\Minecraft\KryvonServer"
$env:PAPER_JAR = "paper-1.20.1.jar"
npm start
```

Cambiá la ruta por la carpeta real de tu servidor y el nombre exacto de tu archivo JAR. El token se genera para esta sesión de PowerShell; guardalo en un gestor seguro si necesitás reutilizarlo. No lo subas al repositorio ni lo pegues en chats.

Abrí `http://127.0.0.1:47821` en la misma PC e ingresá el token.

## Seguridad

- No uses port forwarding para el puerto 47821.
- No configures Cloudflare Tunnel ni otro proxy hacia el agente todavía.
- No compartas el token.
- La API solo ejecuta el proceso Java del JAR configurado; no ejecuta comandos del sistema operativo.
- El control remoto requiere una fase adicional con autenticación de acceso fuerte, TLS, autorización y protección contra CSRF antes de exponerse fuera de tu PC.

## Próximas fases

1. Probar inicio, consola y apagado con el servidor Paper real.
2. Añadir métricas y consulta de jugadores.
3. Añadir backups con confirmación y restauración segura.
4. Integración GitHub OAuth para repositorios privados y operaciones permitidas.
5. Acceso remoto seguro y subdominio en Hostinger/DNS.
6. Empaquetado e instalador para Windows 11.
