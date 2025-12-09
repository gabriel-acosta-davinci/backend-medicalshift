const facturaService = require('../services/facturaService');
const { admin } = require('../config/firebase');

/**
 * Convierte un Timestamp de Firestore a string ISO
 */
function timestampToString(timestamp) {
    if (!timestamp) return null;
    if (timestamp.toDate) {
        return timestamp.toDate().toISOString();
    }
    // Si ya es un objeto con _seconds, convertirlo
    if (timestamp._seconds !== undefined) {
        return new Date(timestamp._seconds * 1000).toISOString();
    }
    return timestamp;
}

/**
 * Convierte todos los Timestamps en un objeto a strings
 */
function convertTimestampsToISO(obj) {
    if (!obj) return obj;
    
    const converted = { ...obj };
    
    // Convertir cualquier campo de fecha si existe
    Object.keys(converted).forEach(key => {
        const value = converted[key];
        if (value && (value.toDate || (value._seconds !== undefined))) {
            converted[key] = timestampToString(value);
        }
    });
    
    return converted;
}

/**
 * Listar facturas
 * Filtros: estado (Pagada|Pendiente), limit
 * userId se toma del token si no se envía en query
 */
exports.list = async (req, res) => {
    try {
        const { estado, limit, userId } = req.query;

        const data = await facturaService.listFacturas({
            userId: userId || (req.user && req.user.uid),
            estado,
            limit: limit ? Number(limit) : undefined
        });

        // Convertir Timestamps a strings ISO en cada factura
        const dataConverted = data.map(factura => convertTimestampsToISO(factura));

        // Devolver en formato que espera el modelo Android FacturaResponse
        res.json({
            message: 'Facturas obtenidas correctamente',
            count: dataConverted.length,
            facturas: dataConverted
        });
    } catch (error) {
        console.error('Error listando facturas:', error);
        res.status(400).json({ error: error.message });
    }
};



