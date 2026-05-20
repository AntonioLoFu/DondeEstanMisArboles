# Donde estan mis arboles

App movil para reportar y seguir el estado del arbolado urbano en Sevilla.

## Stack

- **React Native** + Expo Router (file-based routing)
- **Supabase** — auth, PostgreSQL, Storage, RLS
- **Zustand** — estado global de sesion
- **TanStack Query** — datos del servidor
- **react-native-maps** — mapa de incidencias

## Estructura

```
app/          # Codigo de la app (Expo Router)
mockups/      # Mockups HTML interactivos de referencia visual
Docs/         # Requisitos y documentacion
```

## Desarrollo local

```bash
cd app
npm install
npx expo start
```

Requiere variables de entorno en `app/.env`:

```
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_ANON_KEY=
EXPO_PUBLIC_SENTRY_DSN=   # opcional
```

## Roles

| Rol        | Permisos                                      |
|------------|-----------------------------------------------|
| citizen    | Crear, editar y eliminar sus propias incidencias (solo en estado pendiente) |
| moderator  | Validar y rechazar incidencias                |
| admin      | Todo lo anterior + gestionar usuarios y comentarios |

## Estados de incidencia

`pending` -> `validated` | `rejected` -> `resolved`

Las incidencias no son visibles publicamente hasta ser validadas.
