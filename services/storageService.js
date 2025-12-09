const { bucket, db } = require('../config/firebase');
const admin = require('firebase-admin');

/**
 * Subir un archivo a Firebase Storage
 * @param {Buffer|Stream} file - Archivo a subir
 * @param {string} fileName - Nombre del archivo
 * @param {string} folder - Carpeta donde se guardará (opcional)
 * @param {object} metadata - Metadatos adicionales (opcional)
 * @returns {Promise<object>} - URL pública del archivo y metadatos
 */
exports.uploadFile = async (file, fileName, folder = '', metadata = {}) => {
    try {
        if (!bucket) {
            throw new Error('Storage bucket no está configurado. Verifica FIREBASE_STORAGE_BUCKET en .env');
        }

        const filePath = folder ? `${folder}/${fileName}` : fileName;
        console.log(`📤 Subiendo archivo a Storage: ${filePath}`);
        console.log(`   Tamaño del archivo: ${file.length || file.byteLength || 'desconocido'} bytes`);
        console.log(`   Content-Type: ${metadata.contentType || 'application/octet-stream'}`);
        
        const fileUpload = bucket.file(filePath);

        // Configurar metadatos
        const fileMetadata = {
            metadata: {
                ...metadata,
                contentType: metadata.contentType || 'application/octet-stream',
            }
        };

        console.log(`   Metadatos configurados:`, fileMetadata);

        // Subir el archivo
        const stream = fileUpload.createWriteStream({
            metadata: fileMetadata,
            resumable: false,
        });

        return new Promise((resolve, reject) => {
            stream.on('error', (error) => {
                console.error(`❌ Error en stream de subida:`, error);
                reject(new Error(`Error al subir archivo: ${error.message}`));
            });

            stream.on('finish', async () => {
                try {
                    console.log(`✅ Archivo subido exitosamente a Storage: ${filePath}`);
                    
                    // Obtener URL firmada (válida por mucho tiempo)
                    const [url] = await fileUpload.getSignedUrl({
                        action: 'read',
                        expires: '03-01-2500', // Fecha muy lejana
                    });

                    console.log(`   URL generada: ${url.substring(0, 50)}...`);

                    // Obtener metadatos del archivo
                    const [fileMetadataResult] = await fileUpload.getMetadata();

                    console.log(`   Metadatos del archivo subido:`, {
                        size: fileMetadataResult.size,
                        contentType: fileMetadataResult.contentType,
                        timeCreated: fileMetadataResult.timeCreated
                    });

                    resolve({
                        url,
                        fileName: filePath,
                        size: fileMetadataResult.size,
                        contentType: fileMetadataResult.contentType,
                        timeCreated: fileMetadataResult.timeCreated,
                    });
                } catch (error) {
                    console.error(`❌ Error obteniendo URL o metadatos:`, error);
                    reject(new Error(`Error al obtener URL del archivo: ${error.message}`));
                }
            });

            // Escribir el archivo al stream
            console.log(`   Escribiendo archivo al stream...`);
            if (Buffer.isBuffer(file)) {
                console.log(`   Usando Buffer (tamaño: ${file.length} bytes)`);
                stream.end(file);
            } else if (file.pipe) {
                console.log(`   Usando pipe para stream`);
                file.pipe(stream);
            } else {
                console.error(`❌ Formato de archivo no soportado`);
                reject(new Error('Formato de archivo no soportado. Se espera Buffer o Stream.'));
            }
        });
    } catch (error) {
        throw new Error(`Error en uploadFile: ${error.message}`);
    }
};

/**
 * Eliminar un archivo de Firebase Storage
 * @param {string} fileName - Nombre del archivo (incluyendo carpeta si aplica)
 * @returns {Promise<void>}
 */
exports.deleteFile = async (fileName) => {
    try {
        await bucket.file(fileName).delete();
    } catch (error) {
        throw new Error(`Error al eliminar archivo: ${error.message}`);
    }
};

/**
 * Obtener URL pública de un archivo
 * @param {string} fileName - Nombre del archivo
 * @returns {Promise<string>} - URL del archivo
 */
exports.getFileUrl = async (fileName) => {
    try {
        const file = bucket.file(fileName);
        const [url] = await file.getSignedUrl({
            action: 'read',
            expires: '03-01-2500',
        });
        return url;
    } catch (error) {
        throw new Error(`Error al obtener URL: ${error.message}`);
    }
};

/**
 * Verificar si un archivo existe
 * @param {string} fileName - Nombre del archivo
 * @returns {Promise<boolean>}
 */
exports.fileExists = async (fileName) => {
    try {
        const [exists] = await bucket.file(fileName).exists();
        return exists;
    } catch (error) {
        throw new Error(`Error al verificar archivo: ${error.message}`);
    }
};

/**
 * Subir archivo relacionado con una gestión
 * @param {Buffer} file - Archivo a subir
 * @param {string} gestionId - ID de la gestión
 * @param {string} userId - ID del usuario
 * @param {string} originalName - Nombre original del archivo
 * @param {string} contentType - Tipo MIME del archivo
 * @returns {Promise<object>} - Información del archivo subido
 */
exports.uploadFileForGestion = async (file, gestionId, userId, originalName, contentType) => {
    try {
        // Generar nombre único para el archivo
        const timestamp = Date.now();
        const sanitizedName = originalName.replace(/[^a-zA-Z0-9.-]/g, '_');
        const fileName = `${timestamp}_${sanitizedName}`;
        const filePath = `gestiones/${gestionId}/${userId}/${fileName}`;

        // Subir archivo
        const uploadResult = await exports.uploadFile(file, fileName, `gestiones/${gestionId}/${userId}`, {
            contentType,
            gestionId,
            userId,
            originalName,
            uploadedAt: new Date().toISOString()
        });

        // Guardar metadatos en Firestore
        const documentData = {
            gestionId,
            userId,
            fileName: filePath,
            originalName,
            contentType,
            size: uploadResult.size,
            url: uploadResult.url,
            uploadedAt: admin.firestore.FieldValue.serverTimestamp(),
            createdAt: admin.firestore.FieldValue.serverTimestamp()
        };

        console.log('Guardando documento en Firestore:', {
            collection: 'documentos',
            data: {
                ...documentData,
                uploadedAt: '[serverTimestamp]',
                createdAt: '[serverTimestamp]'
            }
        });

        const docRef = await db.collection('documentos').add(documentData);
        
        console.log('Documento guardado en Firestore:', {
            documentId: docRef.id,
            userId: userId,
            gestionId: gestionId
        });

        return {
            id: docRef.id,
            ...uploadResult,
            gestionId,
            originalName
        };
    } catch (error) {
        throw new Error(`Error al subir archivo para gestión: ${error.message}`);
    }
};

/**
 * Listar documentos de un usuario (últimos 3 meses)
 * @param {string} userId - ID del usuario
 * @param {string} gestionId - ID de la gestión (opcional)
 * @param {number} limit - Límite de resultados (opcional, default 50)
 * @returns {Promise<Array>} - Lista de documentos
 */
exports.listUserDocuments = async (userId, gestionId = null, limit = 50) => {
    try {
        // Calcular fecha de hace 3 meses
        const threeMonthsAgo = new Date();
        threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

        // Construir query base SIN orderBy para evitar índices compuestos
        // Solo filtramos por userId (y opcionalmente gestionId)
        let query = db.collection('documentos')
            .where('userId', '==', userId);

        // Si hay gestionId, agregarlo
        if (gestionId) {
            query = query.where('gestionId', '==', gestionId);
        }

        // NO usar orderBy aquí para evitar índices compuestos
        // Traer más documentos de los necesarios para tener margen al filtrar
        query = query.limit(limit * 3); // Traer 3x más para tener margen

        const snapshot = await query.get();

        console.log(`listUserDocuments: userId=${userId}, gestionId=${gestionId || 'null'}, documentos obtenidos=${snapshot.size}`);

        // Procesar documentos: convertir fechas, filtrar y ordenar en memoria
        const documents = snapshot.docs
            .map(doc => {
                const data = doc.data();
                const uploadedAt = data.uploadedAt;
                
                // Convertir Timestamp a Date si es necesario
                let uploadedAtDate = null;
                if (uploadedAt) {
                    if (uploadedAt.toDate) {
                        uploadedAtDate = uploadedAt.toDate();
                    } else if (uploadedAt._seconds !== undefined) {
                        uploadedAtDate = new Date(uploadedAt._seconds * 1000);
                    } else if (uploadedAt instanceof Date) {
                        uploadedAtDate = uploadedAt;
                    } else if (typeof uploadedAt === 'string') {
                        uploadedAtDate = new Date(uploadedAt);
                    } else if (typeof uploadedAt === 'number') {
                        uploadedAtDate = new Date(uploadedAt);
                    }
                }
                
                return {
                    id: doc.id,
                    ...data,
                    uploadedAt: uploadedAtDate || uploadedAt
                };
            })
            .filter(doc => {
                // Filtrar por fecha de los últimos 3 meses
                if (!doc.uploadedAt) return false;
                
                const docDate = doc.uploadedAt instanceof Date 
                    ? doc.uploadedAt 
                    : new Date(doc.uploadedAt);
                
                return docDate >= threeMonthsAgo;
            })
            .sort((a, b) => {
                // Ordenar por fecha descendente (más recientes primero)
                const dateA = a.uploadedAt instanceof Date ? a.uploadedAt : new Date(a.uploadedAt);
                const dateB = b.uploadedAt instanceof Date ? b.uploadedAt : new Date(b.uploadedAt);
                return dateB.getTime() - dateA.getTime();
            })
            .slice(0, limit); // Limitar a los primeros 'limit' resultados

        console.log(`listUserDocuments: documentos después de filtrar y ordenar=${documents.length}`);

        return documents;
    } catch (error) {
        console.error('Error en listUserDocuments:', error);
        throw new Error(`Error al listar documentos: ${error.message}`);
    }
};


