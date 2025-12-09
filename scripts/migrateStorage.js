require('dotenv').config();
const { admin } = require('../config/firebase');

/**
 * Script para migrar archivos de un bucket a otro
 * 
 * USO:
 * 1. Configura OLD_BUCKET y NEW_BUCKET en .env o como variables de entorno
 * 2. Ejecuta: OLD_BUCKET=old-bucket NEW_BUCKET=new-bucket node scripts/migrateStorage.js
 */

async function migrateStorage() {
    try {
        const oldBucketName = process.env.OLD_BUCKET || process.argv[2];
        const newBucketName = process.env.NEW_BUCKET || process.argv[3];

        if (!oldBucketName || !newBucketName) {
            console.error('❌ Debes especificar los buckets:');
            console.log('   OLD_BUCKET=old-bucket NEW_BUCKET=new-bucket node scripts/migrateStorage.js');
            console.log('   O: node scripts/migrateStorage.js old-bucket new-bucket');
            process.exit(1);
        }

        console.log('=== Migración de Storage ===\n');
        console.log(`Bucket origen: ${oldBucketName}`);
        console.log(`Bucket destino: ${newBucketName}\n`);

        const storage = admin.storage();
        const oldBucket = storage.bucket(oldBucketName);
        const newBucket = storage.bucket(newBucketName);

        // Verificar que ambos buckets existan
        try {
            await oldBucket.getMetadata();
            console.log('✅ Bucket origen verificado');
        } catch (error) {
            console.error('❌ Error accediendo al bucket origen:', error.message);
            process.exit(1);
        }

        try {
            await newBucket.getMetadata();
            console.log('✅ Bucket destino verificado');
        } catch (error) {
            console.error('❌ Error accediendo al bucket destino:', error.message);
            console.log('   Asegúrate de que el bucket destino exista en Firebase Console');
            process.exit(1);
        }

        // Listar todos los archivos del bucket origen
        console.log('\n📋 Listando archivos del bucket origen...');
        const [files] = await oldBucket.getFiles();
        console.log(`   Encontrados ${files.length} archivos\n`);

        if (files.length === 0) {
            console.log('✅ No hay archivos para migrar');
            process.exit(0);
        }

        // Migrar archivos
        let successCount = 0;
        let errorCount = 0;

        for (const file of files) {
            try {
                console.log(`Migrando: ${file.name}...`);
                
                // Copiar archivo al nuevo bucket
                await file.copy(newBucket.file(file.name));
                
                // Copiar metadatos si existen
                const [metadata] = await file.getMetadata();
                if (metadata.metadata) {
                    await newBucket.file(file.name).setMetadata({
                        metadata: metadata.metadata
                    });
                }
                
                successCount++;
                console.log(`   ✅ Migrado: ${file.name}`);
            } catch (error) {
                errorCount++;
                console.error(`   ❌ Error migrando ${file.name}:`, error.message);
            }
        }

        console.log('\n=== Migración completada ===');
        console.log(`✅ Archivos migrados: ${successCount}`);
        console.log(`❌ Errores: ${errorCount}`);

        if (successCount > 0) {
            console.log('\n💡 Próximos pasos:');
            console.log('   1. Verifica los archivos en el nuevo bucket');
            console.log('   2. Actualiza FIREBASE_STORAGE_BUCKET en .env');
            console.log('   3. Reinicia el servidor backend');
            console.log('   4. (Opcional) Elimina el bucket antiguo desde Firebase Console');
        }

    } catch (error) {
        console.error('Error en migración:', error);
        process.exit(1);
    }
}

migrateStorage()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error('Error:', error);
        process.exit(1);
    });


