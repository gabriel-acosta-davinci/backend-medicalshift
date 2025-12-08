const { db, admin } = require('../config/firebase');

/**
 * Normaliza la fecha a Timestamp de Firestore.
 * Acepta: string (ISO), number (ms), Date, Timestamp
 */
function toTimestamp(fecha) {
    if (!fecha) return null;
    if (fecha.toDate) return fecha; // ya es Timestamp
    if (fecha instanceof Date) return admin.firestore.Timestamp.fromDate(fecha);
    if (typeof fecha === 'number') return admin.firestore.Timestamp.fromMillis(fecha);
    if (typeof fecha === 'string') {
        const parsed = new Date(fecha);
        if (!isNaN(parsed.getTime())) {
            return admin.firestore.Timestamp.fromDate(parsed);
        }
    }
    throw new Error('Fecha inválida. Usa ISO string o milisegundos.');
}

/**
 * Crear gestión
 */
exports.createGestion = async ({ estado, fecha, nombre, userId }) => {
    if (!estado || !nombre || !userId) {
        throw new Error('estado, nombre y userId son requeridos');
    }

    const tsFecha = fecha ? toTimestamp(fecha) : admin.firestore.Timestamp.now();

    const data = {
        estado,
        fecha: tsFecha,
        nombre,
        userId,
        createdAt: admin.firestore.Timestamp.now()
    };

    const docRef = await db.collection('gestiones').add(data);
    return { id: docRef.id, ...data };
};

/**
 * Listar gestiones con filtros simples
 */
exports.listGestiones = async ({ userId, estado, limit = 50 }) => {
    let query = db.collection('gestiones').orderBy('fecha', 'desc');

    if (userId) {
        query = query.where('userId', '==', userId);
    }

    if (estado) {
        query = query.where('estado', '==', estado);
    }

    query = query.limit(limit);

    const snapshot = await query.get();
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

