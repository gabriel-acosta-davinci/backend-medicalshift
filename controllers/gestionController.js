const gestionService = require('../services/gestionService');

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

        res.status(201).json({
            message: 'Gestión creada correctamente',
            gestion: data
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

        const data = await gestionService.listGestiones({
            userId: userId || (req.user && req.user.uid),
            estado,
            limit: limit ? Number(limit) : undefined
        });

        res.json(data);
    } catch (error) {
        console.error('Error listando gestiones:', error);
        res.status(400).json({ error: error.message });
    }
};

