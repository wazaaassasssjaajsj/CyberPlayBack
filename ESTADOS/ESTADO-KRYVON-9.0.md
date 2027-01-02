<!-- Agregar a la sección 9 de ESTADO-KRYVON.md -->
### Etapa 9.0: base y seguridad
- **Fecha:** 2 de enero de 2027
- **Archivos modificados:** versionMeta.ts, install.service.ts, launch.service.ts, msAuth.service.ts, core/gameLog.ts (nuevo), SkinFace.tsx, electron.vite.config.ts, tests (playManager, gameLog, log4shell), README.md
- **Cambios:** mitigación Log4Shell, CSP en la build, skins http→https, natives `${arch}`, test sin archivos externos
- **Comandos:** npm run typecheck, npm test, electron-vite build
- **Pruebas (Linux):** typecheck correcto, 84/84 tests, build correcta; la app abre en Electron y el CSP bloquea scripts inline
- **Sin probar:** Windows, Minecraft real, skin de una cuenta real
- **Problemas conocidos:** dependencias vulnerables (9.1); grises antiguos en la interfaz (9.3)
- **Plan vigente:** 9.0 base, 9.1 dependencias, 9.2 Microsoft, 9.3 diseño, 9.4 1.8.8, 9.5 Account, 9.6 rendimiento, 9.7 en juego, 9.8 Friends, 9.9 cierre (reemplaza el orden de la sección 7)
- **Siguiente paso:** registro en Azure y aprobación de Mojang (usuario); etapa 9.1
