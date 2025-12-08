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
    firebaseConfig.storageBucket = process.env.FIREBASE_STORAGE_BUCKET;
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
    } catch (error) {
        console.warn('⚠️  Storage no disponible:', error.message);
    }
}

module.exports = {
    admin,
    db,
    auth,
    storage,
    bucket
};
