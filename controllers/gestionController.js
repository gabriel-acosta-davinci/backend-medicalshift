const gestionService = require('../services/gestionService');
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
    
    // Convertir fecha si existe
    if (converted.fecha) {
        converted.fecha = timestampToString(converted.fecha);
    }
    
    // Convertir createdAt si existe
    if (converted.createdAt) {
        converted.createdAt = timestampToString(converted.createdAt);
    }
    
    return converted;
}

/**
 * Crear gestión
 */
exports.create = async (req, res) => {
    try {
        const { estado, fecha, nombre, userId } = req.body;

        const data = await gestionService.createGestion({
            estado,
            fecha,
            nombre,
            userId: userId || (req.user && req.user.uid)
        });

        // Convertir Timestamps a strings ISO antes de enviar
        const gestionConverted = convertTimestampsToISO(data);

        res.status(201).json({
            message: 'Gestión creada correctamente',
            gestion: gestionConverted
        });
    } catch (error) {
        console.error('Error creando gestión:', error);
        res.status(400).json({ error: error.message });
    }
};

/**
 * Listar gestiones
 */
exports.list = async (req, res) => {
    try {
        const { userId, estado, limit } = req.query;

        // Priorizar userId del query string (viene desde Android como documentNumber)
        // Si no viene, usar el documentNumber del usuario autenticado
        let finalUserId = userId;
        if (!finalUserId && req.user) {
            // Si el usuario tiene documentNumber, usarlo; si no, usar uid
            finalUserId = req.user.documentNumber || req.user.uid;
        }

        console.log('Listando gestiones con filtros:', {
            userIdFromQuery: userId,
            finalUserId: finalUserId,
            estado: estado,
            limit: limit,
            userUid: req.user?.uid,
            userDocumentNumber: req.user?.documentNumber
        });

        const data = await gestionService.listGestiones({
            userId: finalUserId,
            estado,
            limit: limit ? Number(limit) : undefined
        });

        console.log(`Gestiones encontradas: ${data.length}`);

        // Convertir Timestamps a strings ISO en cada gestión
        const dataConverted = data.map(gestion => convertTimestampsToISO(gestion));

        // Devolver en formato que espera el modelo Android GestionResponse
        res.json({
            message: 'Gestiones obtenidas correctamente',
            count: dataConverted.length,
            gestiones: dataConverted
        });
    } catch (error) {
        console.error('Error listando gestiones:', error);
        res.status(400).json({ error: error.message });
    }
};



