const storageService = require('../services/storageService');
const multer = require('multer');

// Formatos permitidos
const ALLOWED_MIME_TYPES = [
    'application/pdf',
    'image/png',
    'image/jpeg',
    'image/jpg'
];

const ALLOWED_EXTENSIONS = ['.pdf', '.png', '.jpg', '.jpeg'];

// Configurar multer para manejar archivos en memoria
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024, // 10MB límite
    },
    fileFilter: (req, file, cb) => {
        // Validar tipo MIME
        if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error(`Formato de archivo no permitido. Formatos permitidos: ${ALLOWED_EXTENSIONS.join(', ')}`), false);
        }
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
 * Subir archivo relacionado con una gestión
 * POST /storage/gestion/:gestionId
 * Headers: Authorization: Bearer <token>
 * Form-data: file (archivo)
 */
exports.uploadFileForGestion = async (req, res) => {
    try {
        console.log('📥 uploadFileForGestion - Inicio');
        console.log('   req.file:', req.file ? {
            originalname: req.file.originalname,
            mimetype: req.file.mimetype,
            size: req.file.size,
            bufferLength: req.file.buffer ? req.file.buffer.length : 'no buffer'
        } : 'NO HAY ARCHIVO');
        console.log('   req.body:', req.body);
        console.log('   req.params:', req.params);
        console.log('   req.user:', req.user ? {
            uid: req.user.uid,
            documentNumber: req.user.documentNumber
        } : 'NO HAY USUARIO');

        if (!req.file) {
            console.error('❌ No se proporcionó ningún archivo');
            return res.status(400).json({ 
                error: 'No se proporcionó ningún archivo' 
            });
        }

        const { gestionId } = req.params;
        // Usar documentNumber si está disponible, sino usar uid
        const userId = req.user.documentNumber || req.user.uid;

        console.log('📋 Parámetros de la solicitud:', {
            gestionId,
            userId,
            userUid: req.user.uid,
            userDocumentNumber: req.user.documentNumber,
            fileName: req.file.originalname,
            fileSize: req.file.size,
            mimetype: req.file.mimetype
        });

        if (!gestionId) {
            console.error('❌ ID de gestión requerido');
            return res.status(400).json({ 
                error: 'ID de gestión requerido' 
            });
        }

        if (!req.file.buffer || req.file.buffer.length === 0) {
            console.error('❌ El archivo está vacío o no tiene buffer');
            return res.status(400).json({ 
                error: 'El archivo está vacío' 
            });
        }

        console.log('📤 Iniciando subida a Firebase Storage...');
        const result = await storageService.uploadFileForGestion(
            req.file.buffer,
            gestionId,
            userId,
            req.file.originalname,
            req.file.mimetype
        );

        console.log('✅ Archivo subido exitosamente:', {
            documentId: result.id,
            gestionId: result.gestionId,
            userId: userId,
            fileName: result.fileName,
            url: result.url ? result.url.substring(0, 50) + '...' : 'no url'
        });

        res.status(201).json({
            message: 'Archivo subido exitosamente para la gestión',
            file: result
        });
    } catch (error) {
        console.error('❌ Error subiendo archivo para gestión:', error);
        console.error('   Mensaje:', error.message);
        console.error('   Stack trace:', error.stack);
        res.status(500).json({ 
            error: 'Error al subir archivo',
            message: error.message 
        });
    }
};

/**
 * Convierte un Timestamp de Firestore a milisegundos (número)
 */
function timestampToMillis(timestamp) {
    if (!timestamp) return null;
    if (timestamp.toDate) {
        return timestamp.toDate().getTime();
    }
    // Si ya es un objeto con _seconds, convertirlo
    if (timestamp._seconds !== undefined) {
        return timestamp._seconds * 1000 + (timestamp._nanoseconds || 0) / 1000000;
    }
    return timestamp;
}

/**
 * Convierte todos los Timestamps en un documento a milisegundos
 */
function convertDocumentTimestamps(doc) {
    if (!doc) return doc;
    
    const converted = { ...doc };
    
    // Convertir uploadedAt a milisegundos (el modelo Android espera Long)
    if (converted.uploadedAt) {
        converted.uploadedAt = timestampToMillis(converted.uploadedAt);
    }
    
    // Convertir createdAt si existe
    if (converted.createdAt) {
        converted.createdAt = timestampToMillis(converted.createdAt);
    }
    
    return converted;
}

/**
 * Listar documentos del usuario (últimos 3 meses)
 * GET /storage/documents?gestionId=xxx&limit=20
 * Headers: Authorization: Bearer <token>
 */
exports.listUserDocuments = async (req, res) => {
    try {
        // Usar documentNumber si está disponible, sino usar uid
        const userId = req.user.documentNumber || req.user.uid;
        const { gestionId, limit } = req.query;
        const limitNumber = limit ? parseInt(limit, 10) : 50;

        console.log('listUserDocuments:', {
            userId,
            userUid: req.user.uid,
            userDocumentNumber: req.user.documentNumber,
            gestionId: gestionId || null,
            limit: limitNumber
        });

        const documents = await storageService.listUserDocuments(
            userId,
            gestionId || null,
            limitNumber
        );

        // Convertir Timestamps a milisegundos (el modelo Android espera Long)
        const documentsConverted = documents.map(doc => convertDocumentTimestamps(doc));

        res.json({
            message: 'Documentos obtenidos exitosamente',
            count: documentsConverted.length,
            documents: documentsConverted
        });
    } catch (error) {
        console.error('Error listando documentos:', error);
        res.status(500).json({ 
            error: 'Error al listar documentos',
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


