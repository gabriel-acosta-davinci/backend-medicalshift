# Configuración de Google Maps

## Requisitos

Para que los mapas funcionen correctamente, necesitas:

1. **Obtener una API Key de Google Maps**
   - Ve a [Google Cloud Console](https://console.cloud.google.com/)
   - Crea un proyecto o selecciona uno existente
   - Habilita la **Maps Embed API**
   - Crea una API Key

2. **Configurar la API Key en el backend**

   Agrega la siguiente variable de entorno en tu archivo `.env` del backend:

   ```env
   GOOGLE_MAPS_API_KEY=tu_api_key_aqui
   ```

3. **Restricciones de la API Key (Recomendado)**

   Para mayor seguridad, configura restricciones en tu API Key:
   - **Restricciones de aplicación**: Restringe por dominio HTTP (ej: `localhost:5173`, `tu-dominio.com`)
   - **Restricciones de API**: Solo permite `Maps Embed API`

## Endpoints disponibles

### GET /maps/embed
Genera una URL de embed para una búsqueda genérica.

**Parámetros:**
- `q` (query string): Búsqueda (ej: "Mar del Plata", "Buenos Aires")
- `center` (opcional): Coordenadas en formato "lat,lng"
- `zoom` (opcional): Nivel de zoom (1-20, default: 15)

**Ejemplo:**
```
GET /maps/embed?q=Mar del Plata
```

### GET /maps/embed/place
Genera una URL de embed para una dirección específica.

**Parámetros:**
- `address` (query string): Dirección completa (ej: "Av. Independencia 1234, Mar del Plata")

**Ejemplo:**
```
GET /maps/embed/place?address=Av. Independencia 1234, Mar del Plata
```

## Notas

- La API Key se mantiene segura en el backend
- Los mapas se cargan como iframes embebidos
- No se requiere autenticación para acceder a los endpoints de mapas (son públicos)
- Los mapas son interactivos y permiten zoom, pan, etc.


