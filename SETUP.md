# Nostalgie Radio Show

Una app de radio retro con reproducción en background construida con Ionic, React y Capacitor.

## Características

✨ **Reproductor Retro**: Interfaz vintage con visualización de audio
🎵 **Streaming en Vivo**: Reproduce el stream de [Nostalgie Radio](https://nostalgie.radioca.st/stream)
📱 **Reproducción en Background**: La radio continúa sonando cuando la app está minimizada
🔔 **Controles en Notificaciones**: Pausa/reproduce desde la barra de notificaciones de Android
🎨 **Diseño Responsivo**: Se adapta a diferentes tamaños de pantalla

## Instalación

### Prerequisites
- Node.js 18+
- npm o yarn
- Android SDK (para compilar para Android)
- JDK 11+

### Setup

```bash
# Instalar dependencias
npm install

# Para desarrollo web
npm run dev

# Para compilar la versión de producción
npm run build
```

## Compilar y Ejecutar en Android

```bash
# Build la aplicación
npm run build

# Sincronizar con Capacitor
npx ionic cap sync android

# Ejecutar en emulador
npx ionic cap run android
```

## Arquitectura

### Frontend (React + Ionic)
- **src/components/RadioPlayer.tsx**: Componente principal del reproductor
- **src/components/RadioPlayer.css**: Estilos retro
- **src/pages/Home.tsx**: Página principal

### Backend (Android Service)
- **android/app/src/main/java/io/ionic/starter/AudioService.java**: Servicio de reproducción en background
- **android/app/src/main/AndroidManifest.xml**: Configuración de permisos y servicios

## Funcionamiento

1. **Reproducción Local**: La app usa HTML5 `<audio>` tag para reproducir el stream
2. **Media Session API**: Integración con los controles de medios del sistema
3. **Background Playback**: 
   - Android mantiene el audio en background automáticamente
   - El AudioService maneja las notificaciones
   - Los controles de notificación se sincronizan con la Media Session API

## Permisos Requeridos

- `INTERNET`: Acceder al stream de radio
- `FOREGROUND_SERVICE`: Reproducción en background
- `FOREGROUND_SERVICE_MEDIA_PLAYBACK`: Notificaciones de reproducción

## Troubleshooting

### Problema: La radio no se reproduce
- Verifica que tienes conexión a internet
- Comprueba que el stream está disponible en: https://nostalgie.radioca.st/stream
- Revisa la consola para errores CORS

### Problema: El audio se detiene cuando la app se minimiza
- En algunos dispositivos, Android puede detener la reproducción
- Intenta fijar la app en memoria reciente
- Verifica que los permisos de FOREGROUND_SERVICE están activos

### Problema: Las notificaciones no aparecen
- Comprueba que las notificaciones están habilitadas para la app
- En Android 13+, la app debe solicitar permiso POST_NOTIFICATIONS
- Verifica que el NotificationChannel está correctamente configurado

## API del Stream

El stream utiliza:
- URL: `https://nostalgie.radioca.st/stream`
- Formato: MP3 o compatible con HTML5 Audio
- Bitrate: Variable

## Desarrollo

### Hot Reload
```bash
npm run dev -- --host
```

### Tests
```bash
npm run test.unit
npm run test.e2e
```

### Lint
```bash
npm run lint
```

## Licencia

Ver archivo LICENSE

---

**Nota**: Para cambiar la URL del stream, modifica `STREAM_URL` en [RadioPlayer.tsx](src/components/RadioPlayer.tsx#L6).
