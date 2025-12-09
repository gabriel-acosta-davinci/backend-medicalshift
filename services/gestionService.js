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
        // Intentar parsear como número (milisegundos como string)
        const numValue = Number(fecha);
        if (!isNaN(numValue)) {
            return admin.firestore.Timestamp.fromMillis(numValue);
        }
        // Si no es número, intentar como ISO string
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
    let query = db.collection('gestiones');

    // IMPORTANTE: userId es requerido para filtrar correctamente
    if (!userId) {
        throw new Error('userId es requerido para listar gestiones');
    }

    // Aplicar filtro por userId primero
    query = query.where('userId', '==', userId);

    // Luego aplicar filtro por estado si existe
    if (estado) {
        query = query.where('estado', '==', estado);
    }

    // Ordenar por fecha descendente
    query = query.orderBy('fecha', 'desc');

    // Aplicar límite
    query = query.limit(limit);

    const snapshot = await query.get();
    const results = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    
    console.log(`listGestiones: userId=${userId}, estado=${estado || 'todos'}, encontradas=${results.length}`);
    
    return results;
};


