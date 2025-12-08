const facturaService = require('../services/facturaService');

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

        res.json(data);
    } catch (error) {
        console.error('Error listando facturas:', error);
        res.status(400).json({ error: error.message });
    }
};

