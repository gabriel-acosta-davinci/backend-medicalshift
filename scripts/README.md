# Scripts de Utilidad

## addPasswordsToUsers.js

Script para agregar contraseñas hasheadas a usuarios existentes en Firestore.

### Uso

1. **Edita el script** `scripts/addPasswordsToUsers.js` y configura el array `USERS_TO_UPDATE`:

```javascript
const USERS_TO_UPDATE = [
    {
        identifier: '30111222', // documentNumber o email
        password: 'Password123!', // Contraseña que quieres asignar
        identifierType: 'documentNumber' // 'documentNumber' o 'email'
    },
    {
        identifier: 'carlos.gomez@example.com',
        password: 'OtraPassword456!',
        identifierType: 'email'
    }
];
```

2. **Ejecuta el script**:

```bash
npm run add-passwords
```

O directamente:

```bash
node scripts/addPasswordsToUsers.js
```

### Características

- ✅ Busca usuarios por `documentNumber` o `email`
- ✅ Hashea contraseñas usando bcrypt (10 salt rounds)
- ✅ Actualiza el documento en Firestore con el campo `password` hasheado
- ✅ Agrega campo `passwordUpdatedAt` con la fecha de actualización
- ✅ Muestra resumen de usuarios actualizados y errores
- ✅ Verifica si el usuario ya tiene contraseña antes de actualizar

### Ejemplo de salida

```
🚀 Iniciando script para agregar contraseñas hasheadas...

📋 Procesando usuario: 30111222 (documentNumber)
   ✓ Usuario encontrado: Carlos Gómez
   ✓ Contraseña hasheada y guardada exitosamente
   📝 Hash: $2b$10$abcdefghijklm...

============================================================
📊 RESUMEN
============================================================
✅ Usuarios actualizados exitosamente: 1
   - Carlos Gómez (30111222)

✨ Script completado!
```

### Notas de Seguridad

- ⚠️ Las contraseñas se hashean con bcrypt antes de guardarse
- ⚠️ El script sobrescribe contraseñas existentes si las hay
- ⚠️ Asegúrate de tener las credenciales de Firebase configuradas en `.env`
- ⚠️ Este script es para desarrollo/testing. En producción, usa Firebase Authentication




