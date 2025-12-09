require('dotenv').config();
const { bucket } = require('../config/firebase');

console.log('🔍 Verificando configuración de Firebase Storage...\n');

// Verificar variables de entorno
console.log('1. Variables de entorno:');
console.log(`   FIREBASE_STORAGE_BUCKET: ${process.env.FIREBASE_STORAGE_BUCKET || '❌ NO CONFIGURADO'}`);
console.log(`   FIREBASE_PROJECT_ID: ${process.env.FIREBASE_PROJECT_ID || '❌ NO CONFIGURADO'}`);
console.log(`   FIREBASE_CLIENT_EMAIL: ${process.env.FIREBASE_CLIENT_EMAIL ? '✅ Configurado' : '❌ NO CONFIGURADO'}`);
console.log(`   FIREBASE_PRIVATE_KEY: ${process.env.FIREBASE_PRIVATE_KEY ? '✅ Configurado' : '❌ NO CONFIGURADO'}\n`);

// Verificar bucket
if (bucket) {
    console.log('2. Verificando bucket de Storage...');
    bucket.getMetadata()
        .then(([metadata]) => {
            console.log('   ✅ Bucket accesible:');
            console.log(`      Nombre: ${metadata.name}`);
            console.log(`      Ubicación: ${metadata.location || 'No especificada'}`);
            console.log(`      Clase de almacenamiento: ${metadata.storageClass || 'No especificada'}`);
            console.log('\n✅ Configuración de Storage correcta');
        })
        .catch((error) => {
            console.error('   ❌ Error accediendo al bucket:');
            console.error(`      ${error.message}`);
            console.error('\n⚠️  Verifica:');
            console.error('   1. Que FIREBASE_STORAGE_BUCKET esté correctamente configurado en .env');
            console.error('   2. Que las credenciales de Firebase tengan permisos de Storage');
            console.error('   3. Que el bucket exista en Firebase Console');
        });
} else {
    console.error('❌ Bucket no está disponible');
    console.error('\n⚠️  Asegúrate de tener FIREBASE_STORAGE_BUCKET en tu .env');
    console.error('   Ejemplo: FIREBASE_STORAGE_BUCKET=tu-proyecto-us-central1.appspot.com');
}
