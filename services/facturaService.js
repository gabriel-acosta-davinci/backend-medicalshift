const { db } = require('../config/firebase');

/**
 * Listar facturas con filtros simples.
 * Filtros: userId (default: req.user.uid), estado (Pagada|Pendiente), limit.
 * Orden: periodo desc (string, ej. "2025-03").
 */
exports.listFacturas = async ({ userId, estado, limit = 50 }) => {
    if (!userId) {
        throw new Error('userId es requerido para listar facturas');
    }

    let query = db.collection('facturas')
        .where('userId', '==', userId)
        .orderBy('periodo', 'desc');

    if (estado) {
        query = query.where('estado', '==', estado);
    }

    query = query.limit(limit);

    const snapshot = await query.get();
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};




