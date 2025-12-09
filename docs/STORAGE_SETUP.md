# Configuración de Firebase Storage

## Problema: Región sin tier gratuito

Si elegiste la región Sudamérica para Storage, esta **NO tiene tier gratuito** y puede causar problemas.

## Solución: Crear nuevo bucket en US-CENTRAL1

### Paso 1: Crear nuevo bucket desde Firebase Console

1. Ve a [Firebase Console](https://console.firebase.google.com/)
2. Selecciona tu proyecto
3. Ve a **Storage** en el menú lateral
4. Si ya tienes un bucket, ve a la pestaña **Settings** (Configuración)
5. Haz clic en **Add another bucket** (Agregar otro bucket)
6. Configura:
   - **Nombre del bucket**: `tu-proyecto.appspot.com-2` o `tu-proyecto-us-central1`
   - **Ubicación**: Selecciona **us-central1** (Iowa)
   - ✅ Esta región tiene tier gratuito

### Paso 2: Actualizar variables de entorno

Actualiza tu archivo `.env`:

```env
FIREBASE_STORAGE_BUCKET=tu-proyecto-us-central1.appspot.com
```

O si usas el formato completo:

```env
FIREBASE_STORAGE_BUCKET=gs://tu-proyecto-us-central1.appspot.com
```

### Paso 3: Configurar reglas de Storage en modo prueba

1. En Firebase Console, ve a **Storage** → **Rules**
2. Reemplaza las reglas con esto (modo prueba hasta 2026):

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      // Modo prueba: permite lectura/escritura hasta 2026
      allow read, write: if request.time < timestamp.date(2026, 12, 31);
    }
  }
}
```

3. Haz clic en **Publish**

### Paso 4: Verificar configuración

Ejecuta el script de verificación:

```bash
npm run check-storage
```

### Paso 5: Migrar datos (opcional)

Si tienes archivos en el bucket antiguo, puedes migrarlos:

1. Desde Firebase Console, descarga los archivos del bucket antiguo
2. Sube los archivos al nuevo bucket
3. O usa el script de migración (ver abajo)

## Regiones con tier gratuito

- ✅ **us-central1** (Iowa) - Recomendado
- ✅ **us-east1** (South Carolina)
- ✅ **europe-west1** (Belgium)
- ❌ **southamerica-east1** (São Paulo) - NO tiene tier gratuito

## Scripts disponibles

- `npm run check-storage` - Verificar configuración actual
- `npm run migrate-storage` - Migrar archivos entre buckets (si es necesario)

## Notas importantes

⚠️ **No se puede cambiar la región de un bucket existente**. Debes crear uno nuevo.

⚠️ **El bucket antiguo seguirá existiendo** pero puedes eliminarlo después de migrar.

⚠️ **Actualiza todas las referencias** al bucket en tu código después de cambiar.


