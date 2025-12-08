# Guía de Pruebas de Autenticación

Esta guía te muestra cómo probar los endpoints de autenticación usando Postman o cualquier cliente HTTP.

## Requisitos Previos

1. Servidor corriendo: `node app.js` o `npm start`
2. Usuarios con contraseñas hasheadas en Firestore (usar el script `addPasswordsToUsers.js`)
3. Postman o cualquier cliente HTTP (curl, Thunder Client, etc.)

## Variables de Entorno Necesarias

Asegúrate de tener en tu `.env`:

```env
JWT_SECRET=tu-clave-secreta-super-segura-cambiar-en-produccion
JWT_EXPIRES_IN=7d
```

## Endpoints Disponibles

### 1. Login (POST /auth/login)

**Endpoint:** `POST http://localhost:3000/auth/login`

**Body (JSON):**
```json
{
  "identifier": "carlos.gomez@example.com",
  "password": "Password123!",
  "identifierType": "email"
}
```

O usando documentNumber:

```json
{
  "identifier": "30111222",
  "password": "Password123!",
  "identifierType": "documentNumber"
}
```

**Respuesta Exitosa (200):**
```json
{
  "message": "Login exitoso",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "30111222",
    "fullName": "Carlos Gómez",
    "email": "carlos.gomez@example.com",
    "documentNumber": "30111222",
    "phoneNumber": "+54 351 555-0103",
    "plan": "Plan Plata",
    ...
  }
}
```

**Respuesta de Error (401):**
```json
{
  "error": "Credenciales inválidas"
}
```

### 2. Obtener Usuario Actual (GET /auth/me)

**Endpoint:** `GET http://localhost:3000/auth/me`

**Headers:**
```
Authorization: Bearer <token-obtenido-del-login>
```

**Respuesta Exitosa (200):**
```json
{
  "uid": "30111222",
  "email": "carlos.gomez@example.com",
  "fullName": "Carlos Gómez",
  "documentNumber": "30111222",
  ...
}
```

### 3. Verificar Token (POST /auth/verify)

**Endpoint:** `POST http://localhost:3000/auth/verify`

**Body (JSON):**
```json
{
  "idToken": "<token-de-firebase-o-jwt>"
}
```

## Ejemplos de Uso con Postman

### Restablecer contraseña (POST /auth/reset-password)
- Método: `POST`
- URL: `{{base_url}}/auth/reset-password`
- Body (JSON):
```json
{
  "identifier": "carlos.gomez@example.com",
  "identifierType": "email",          // o "documentNumber"
  "newPassword": "NuevaPass123!"
}
```
- Respuesta esperada (200):
```json
{
  "message": "Contraseña restablecida exitosamente"
}
```

> Este endpoint asume que ya validaste el link de recuperación en el frontend y solo necesitas guardar la nueva contraseña hasheada en Firestore.

### Paso 1: Crear una Collection

1. Abre Postman
2. Crea una nueva Collection llamada "Medical Shift API"
3. Crea una variable de entorno `base_url` = `http://localhost:3000`

### Paso 2: Login

1. Crea una nueva request: `POST {{base_url}}/auth/login`
2. Ve a la pestaña **Body** → selecciona **raw** → **JSON**
3. Ingresa el body:
```json
{
  "identifier": "carlos.gomez@example.com",
  "password": "Password123!",
  "identifierType": "email"
}
```
4. Click en **Send**
5. Copia el `token` de la respuesta

### Paso 3: Guardar el Token

1. En la respuesta del login, selecciona el campo `token`
2. Click derecho → **Set as variable** → `auth_token`
3. O manualmente: Ve a **Environments** → agrega variable `auth_token` con el valor del token

### Paso 4: Usar el Token en Requests Protegidas

1. Crea una nueva request: `GET {{base_url}}/auth/me`
2. Ve a la pestaña **Authorization**
3. Selecciona **Bearer Token**
4. En el campo Token, escribe: `{{auth_token}}`
5. Click en **Send**

## Ejemplos con cURL

### Login
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "identifier": "carlos.gomez@example.com",
    "password": "Password123!",
    "identifierType": "email"
  }'
```

### Obtener Usuario Actual
```bash
curl -X GET http://localhost:3000/auth/me \
  -H "Authorization: Bearer <tu-token-aqui>"
```

## Flujo Completo de Prueba

1. **Ejecutar script para agregar contraseñas:**
   ```bash
   npm run add-passwords
   ```

2. **Iniciar servidor:**
   ```bash
   node app.js
   ```

3. **Hacer login:**
   - POST `/auth/login` con credenciales
   - Guardar el token recibido

4. **Probar endpoints protegidos:**
   - GET `/auth/me` con el token en el header Authorization
   - Cualquier otra ruta que requiera autenticación

## Errores Comunes

### Error: "Credenciales inválidas"
- Verifica que el usuario exista en Firestore
- Verifica que el usuario tenga contraseña hasheada
- Verifica que la contraseña sea correcta
- Verifica que `identifierType` sea correcto ('email' o 'documentNumber')

### Error: "Token inválido o expirado"
- Verifica que el token esté en el header: `Authorization: Bearer <token>`
- Verifica que el token no haya expirado
- Verifica que `JWT_SECRET` esté configurado en `.env`

### Error: "Usuario no tiene contraseña configurada"
- Ejecuta el script `addPasswordsToUsers.js` para agregar contraseñas

## Notas Importantes

- ⚠️ Los tokens JWT expiran según `JWT_EXPIRES_IN` (por defecto 7 días)
- ⚠️ Cambia `JWT_SECRET` en producción por una clave segura
- ⚠️ Las contraseñas se comparan usando bcrypt
- ⚠️ El middleware acepta tanto tokens de Firebase como tokens JWT personalizados

