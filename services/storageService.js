const { bucket } = require('../config/firebase');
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
        const filePath = folder ? `${folder}/${fileName}` : fileName;
        const fileUpload = bucket.file(filePath);

        // Configurar metadatos
        const fileMetadata = {
            metadata: {
                ...metadata,
                contentType: metadata.contentType || 'application/octet-stream',
            }
        };

        // Subir el archivo
        const stream = fileUpload.createWriteStream({
            metadata: fileMetadata,
            resumable: false,
        });

        return new Promise((resolve, reject) => {
            stream.on('error', (error) => {
                reject(new Error(`Error al subir archivo: ${error.message}`));
            });

            stream.on('finish', async () => {
                try {
                    // Hacer el archivo público (opcional)
                    // await fileUpload.makePublic();
                    
                    // Obtener URL firmada (válida por 1 año)
                    const [url] = await fileUpload.getSignedUrl({
                        action: 'read',
                        expires: '03-01-2500', // Fecha muy lejana
                    });

                    // Obtener metadatos del archivo
                    const [fileMetadata] = await fileUpload.getMetadata();

                    resolve({
                        url,
                        fileName: filePath,
                        size: fileMetadata.size,
                        contentType: fileMetadata.contentType,
                        timeCreated: fileMetadata.timeCreated,
                    });
                } catch (error) {
                    reject(new Error(`Error al obtener URL del archivo: ${error.message}`));
                }
            });

            // Escribir el archivo
            if (Buffer.isBuffer(file)) {
                stream.end(file);
            } else {
                file.pipe(stream);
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

