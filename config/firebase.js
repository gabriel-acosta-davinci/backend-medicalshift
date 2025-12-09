const admin = require('firebase-admin');

const serviceAccount = {
    project_id: process.env.FIREBASE_PROJECT_ID,
    client_email: process.env.FIREBASE_CLIENT_EMAIL,
    private_key: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
};

// Configuración de inicialización
const firebaseConfig = {
    credential: admin.credential.cert(serviceAccount),
};

// Agregar storageBucket solo si está configurado
if (process.env.FIREBASE_STORAGE_BUCKET) {
    // Remover el prefijo gs:// si está presente (Firebase Admin lo maneja internamente)
    let bucketName = process.env.FIREBASE_STORAGE_BUCKET;
    if (bucketName.startsWith('gs://')) {
        bucketName = bucketName.replace('gs://', '');
    }
    firebaseConfig.storageBucket = bucketName;
    console.log(`✅ Storage bucket configurado: ${bucketName}`);
}

// Inicializar Firebase Admin SDK
if (!admin.apps.length) {
    admin.initializeApp(firebaseConfig);
}

// Exportar servicios de Firebase
const db = admin.firestore();
const auth = admin.auth();

// Storage es opcional - solo se exporta si está configurado
let storage = null;
let bucket = null;

if (process.env.FIREBASE_STORAGE_BUCKET) {
    try {
        storage = admin.storage();
        bucket = storage.bucket();
        
        // Verificar que el bucket sea accesible
        bucket.getMetadata()
            .then(([metadata]) => {
                console.log(`✅ Storage bucket verificado: ${metadata.name}`);
                console.log(`   Ubicación: ${metadata.location || 'No especificada'}`);
            })
            .catch((error) => {
                console.warn('⚠️  No se pudo verificar el bucket de Storage:', error.message);
            });
    } catch (error) {
        console.warn('⚠️  Storage no disponible:', error.message);
    }
} else {
    console.warn('⚠️  FIREBASE_STORAGE_BUCKET no está configurado en .env');
}

module.exports = {
    admin,
    db,
    auth,
    storage,
    bucket
};
