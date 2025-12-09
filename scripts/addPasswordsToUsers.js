require('dotenv').config();
const { db } = require('../config/firebase');
const bcrypt = require('bcrypt');

/**
 * Script para agregar contraseñas hasheadas a usuarios existentes en Firestore
 * 
 * Uso:
 * node scripts/addPasswordsToUsers.js
 * 
 * O modifica el array USERS_TO_UPDATE con los usuarios que quieres actualizar
 */

// Configuración: Define aquí los usuarios que quieres actualizar
// Puedes usar documentNumber (id del documento) o email
const USERS_TO_UPDATE = [
    {
        identifier: '35123456', // documentNumber del usuario
        password: 'Password123!', // Contraseña que quieres asignar
        identifierType: 'documentNumber' // 'documentNumber' o 'email'
    },
    {
        identifier: '40987654', // documentNumber del usuario
        password: 'Password456!', // Contraseña que quieres asignar
        identifierType: 'documentNumber' // 'documentNumber' o 'email'
    },
    // Ejemplo para agregar más usuarios:
    // {
    //     identifier: 'carlos.gomez@example.com', // o usar otro documentNumber
    //     password: 'OtraPassword456!',
    //     identifierType: 'email' // o 'documentNumber'
    // }
    // 
    // IMPORTANTE: Edita este array con los usuarios que quieres actualizar
    // y las contraseñas que quieres asignarles
];

// Número de rondas de hashing (10 es un buen balance entre seguridad y velocidad)
const SALT_ROUNDS = 10;

/**
 * Buscar usuario por documentNumber o email
 */
async function findUser(identifier, identifierType) {
    try {
        let query = db.collection('users');
        
        if (identifierType === 'documentNumber') {
            query = query.where('documentNumber', '==', identifier);
        } else if (identifierType === 'email') {
            query = query.where('email', '==', identifier);
        } else {
            throw new Error('identifierType debe ser "documentNumber" o "email"');
        }

        const snapshot = await query.get();
        
        if (snapshot.empty) {
            return null;
        }

        if (snapshot.size > 1) {
            console.warn(`⚠️  Se encontraron múltiples usuarios con ${identifierType}: ${identifier}`);
        }

        return snapshot.docs[0];
    } catch (error) {
        console.error(`Error buscando usuario: ${error.message}`);
        return null;
    }
}

/**
 * Hash de una contraseña
 */
async function hashPassword(password) {
    try {
        const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
        return hashedPassword;
    } catch (error) {
        throw new Error(`Error hasheando contraseña: ${error.message}`);
    }
}

/**
 * Actualizar usuario con contraseña hasheada
 */
async function updateUserWithPassword(userDoc, password) {
    try {
        const hashedPassword = await hashPassword(password);
        
        await userDoc.ref.update({
            password: hashedPassword,
            passwordUpdatedAt: new Date().toISOString()
        });

        return hashedPassword;
    } catch (error) {
        throw new Error(`Error actualizando usuario: ${error.message}`);
    }
}

/**
 * Función principal
 */
async function main() {
    console.log('🚀 Iniciando script para agregar contraseñas hasheadas...\n');

    if (USERS_TO_UPDATE.length === 0) {
        console.log('❌ No hay usuarios configurados para actualizar.');
        console.log('   Edita el array USERS_TO_UPDATE en el script.\n');
        process.exit(1);
    }

    const results = {
        success: [],
        failed: []
    };

    for (const userConfig of USERS_TO_UPDATE) {
        const { identifier, password, identifierType } = userConfig;

        try {
            console.log(`\n📋 Procesando usuario: ${identifier} (${identifierType})`);

            // Buscar usuario
            const userDoc = await findUser(identifier, identifierType);

            if (!userDoc) {
                console.log(`❌ Usuario no encontrado: ${identifier}`);
                results.failed.push({
                    identifier,
                    reason: 'Usuario no encontrado'
                });
                continue;
            }

            const userData = userDoc.data();
            console.log(`   ✓ Usuario encontrado: ${userData.fullName || userData.email}`);

            // Verificar si ya tiene contraseña
            if (userData.password) {
                console.log(`   ⚠️  El usuario ya tiene una contraseña. ¿Deseas sobrescribirla?`);
                console.log(`   (El script continuará y la sobrescribirá)`);
            }

            // Actualizar con contraseña hasheada
            const hashedPassword = await updateUserWithPassword(userDoc, password);
            console.log(`   ✓ Contraseña hasheada y guardada exitosamente`);
            console.log(`   📝 Hash: ${hashedPassword.substring(0, 20)}...`);

            results.success.push({
                identifier,
                documentId: userDoc.id,
                fullName: userData.fullName,
                email: userData.email
            });

        } catch (error) {
            console.error(`   ❌ Error procesando usuario ${identifier}:`, error.message);
            results.failed.push({
                identifier,
                reason: error.message
            });
        }
    }

    // Resumen
    console.log('\n' + '='.repeat(60));
    console.log('📊 RESUMEN');
    console.log('='.repeat(60));
    console.log(`✅ Usuarios actualizados exitosamente: ${results.success.length}`);
    results.success.forEach(user => {
        console.log(`   - ${user.fullName || user.email} (${user.identifier})`);
    });

    if (results.failed.length > 0) {
        console.log(`\n❌ Usuarios con errores: ${results.failed.length}`);
        results.failed.forEach(user => {
            console.log(`   - ${user.identifier}: ${user.reason}`);
        });
    }

    console.log('\n✨ Script completado!\n');
}

// Ejecutar script
main()
    .then(() => {
        process.exit(0);
    })
    .catch((error) => {
        console.error('\n💥 Error fatal:', error);
        process.exit(1);
    });

