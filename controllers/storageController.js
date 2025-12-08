const storageService = require('../services/storageService');
const multer = require('multer');

// Configurar multer para manejar archivos en memoria
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024, // 10MB límite
    },
    fileFilter: (req, file, cb) => {
        // Aceptar cualquier tipo de archivo (puedes personalizar esto)
        cb(null, true);
    }
});

/**
 * Subir un archivo
 * POST /storage/upload
 * Headers: Authorization: Bearer <token>
 * Form-data: file (archivo), folder (opcional)
 */
exports.uploadFile = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ 
                error: 'No se proporcionó ningún archivo' 
            });
        }

        const folder = req.body.folder || 'uploads';
        const fileName = req.body.fileName || `${Date.now()}_${req.file.originalname}`;
        
        const metadata = {
            contentType: req.file.mimetype,
            uploadedBy: req.user.uid, // Del middleware de autenticación
            uploadedAt: new Date().toISOString(),
        };

        const result = await storageService.uploadFile(
            req.file.buffer,
            fileName,
            folder,
            metadata
        );

        res.status(201).json({
            message: 'Archivo subido exitosamente',
            file: result
        });
    } catch (error) {
        console.error('Error subiendo archivo:', error);
        res.status(500).json({ 
            error: 'Error al subir archivo',
            message: error.message 
        });
    }
};

/**
 * Eliminar un archivo
 * DELETE /storage/:fileName
 * Headers: Authorization: Bearer <token>
 */
exports.deleteFile = async (req, res) => {
    try {
        const { fileName } = req.params;
        
        // Opcional: Verificar que el usuario tenga permisos para eliminar este archivo
        // Por ahora, cualquier usuario autenticado puede eliminar cualquier archivo
        
        await storageService.deleteFile(fileName);

        res.json({
            message: 'Archivo eliminado exitosamente'
        });
    } catch (error) {
        console.error('Error eliminando archivo:', error);
        res.status(500).json({ 
            error: 'Error al eliminar archivo',
            message: error.message 
        });
    }
};

/**
 * Obtener URL de un archivo
 * GET /storage/url/:fileName
 * Headers: Authorization: Bearer <token>
 */
exports.getFileUrl = async (req, res) => {
    try {
        const { fileName } = req.params;
        const url = await storageService.getFileUrl(fileName);

        res.json({
            url,
            fileName
        });
    } catch (error) {
        console.error('Error obteniendo URL:', error);
        res.status(500).json({ 
            error: 'Error al obtener URL del archivo',
            message: error.message 
        });
    }
};

// Exportar multer middleware para usar en las rutas
exports.upload = upload;

