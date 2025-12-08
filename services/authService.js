const { auth, db } = require('../config/firebase');
const admin = require('firebase-admin');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

/**
 * Crear un nuevo usuario en Firebase Authentication
 * @param {string} email - Email del usuario
 * @param {string} password - Contraseña del usuario
 * @param {object} userData - Datos adicionales del usuario (nombre, etc.)
 * @returns {Promise<object>} - Usuario creado
 */
exports.createUser = async (email, password, userData = {}) => {
    try {
        // Crear usuario en Firebase Authentication
        const userRecord = await auth.createUser({
            email,
            password,
            emailVerified: false,
            disabled: false,
        });

        // Guardar datos adicionales en Firestore
        const userDoc = {
            uid: userRecord.uid,
            email: userRecord.email,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            ...userData
        };

        await db.collection('users').doc(userRecord.uid).set(userDoc);

        return {
            uid: userRecord.uid,
            email: userRecord.email,
            ...userData
        };
    } catch (error) {
        throw new Error(`Error al crear usuario: ${error.message}`);
    }
};

/**
 * Verificar token de autenticación y obtener información del usuario
 * @param {string} idToken - Token de Firebase Authentication
 * @returns {Promise<object>} - Información del usuario autenticado
 */
exports.verifyToken = async (idToken) => {
    try {
        const decodedToken = await auth.verifyIdToken(idToken);
        return decodedToken;
    } catch (error) {
        throw new Error(`Token inválido: ${error.message}`);
    }
};

/**
 * Obtener información de un usuario por UID
 * @param {string} uid - UID del usuario
 * @returns {Promise<object>} - Información del usuario
 */
exports.getUser = async (uid) => {
    try {
        const userRecord = await auth.getUser(uid);
        return userRecord;
    } catch (error) {
        throw new Error(`Error al obtener usuario: ${error.message}`);
    }
};

/**
 * Enviar email de recuperación de contraseña
 * @param {string} email - Email del usuario
 * @returns {Promise<string>} - Link de recuperación
 */
exports.sendPasswordResetEmail = async (email) => {
    try {
        // Firebase Admin SDK no tiene método directo para enviar emails
        // Esto debe hacerse desde el cliente o usando Firebase Auth REST API
        // Por ahora, generamos un link de recuperación
        const userRecord = await auth.getUserByEmail(email);
        
        // Generar link de recuperación (requiere configuración adicional)
        // Nota: Para producción, deberías usar Firebase Auth REST API o
        // permitir que el cliente maneje esto directamente
        const actionCodeSettings = {
            url: process.env.FRONTEND_URL || 'http://localhost:3000',
            handleCodeInApp: false,
        };

        // Retornamos el UID para que el cliente pueda generar el link
        return {
            uid: userRecord.uid,
            email: userRecord.email,
            message: 'Para recuperar la contraseña, usa el SDK de Firebase en el cliente o la REST API'
        };
    } catch (error) {
        throw new Error(`Error al enviar email de recuperación: ${error.message}`);
    }
};

/**
 * Actualizar contraseña de un usuario
 * @param {string} uid - UID del usuario
 * @param {string} newPassword - Nueva contraseña
 * @returns {Promise<void>}
 */
exports.updatePassword = async (uid, newPassword) => {
    try {
        await auth.updateUser(uid, {
            password: newPassword
        });
    } catch (error) {
        throw new Error(`Error al actualizar contraseña: ${error.message}`);
    }
};

/**
 * Eliminar un usuario
 * @param {string} uid - UID del usuario
 * @returns {Promise<void>}
 */
exports.deleteUser = async (uid) => {
    try {
        await auth.deleteUser(uid);
        // También eliminar de Firestore si es necesario
        await db.collection('users').doc(uid).delete();
    } catch (error) {
        throw new Error(`Error al eliminar usuario: ${error.message}`);
    }
};

/**
 * Restablecer contraseña (hash en Firestore) para flujos de recovery del frontend
 * @param {string} identifier - Email o documentNumber del usuario
 * @param {string} newPassword - Nueva contraseña en texto plano
 * @param {string} identifierType - 'email' o 'documentNumber'
 * @returns {Promise<void>}
 */
exports.resetPasswordWithHash = async (identifier, newPassword, identifierType = 'email') => {
    try {
        // Validaciones básicas
        if (!newPassword || newPassword.length < 6) {
            throw new Error('La contraseña debe tener al menos 6 caracteres');
        }

        // Buscar usuario en Firestore
        let query = db.collection('users');
        if (identifierType === 'documentNumber') {
            query = query.where('documentNumber', '==', identifier);
        } else {
            query = query.where('email', '==', identifier);
        }

        const snapshot = await query.get();
        if (snapshot.empty) {
            throw new Error('Usuario no encontrado');
        }

        const userDoc = snapshot.docs[0];
        const hashedPassword = await bcrypt.hash(newPassword, 10);

        await userDoc.ref.update({
            password: hashedPassword,
            passwordUpdatedAt: new Date().toISOString()
        });
    } catch (error) {
        throw new Error(`Error al restablecer contraseña: ${error.message}`);
    }
};

/**
 * Login personalizado usando contraseñas hasheadas en Firestore
 * @param {string} identifier - Email o documentNumber del usuario
 * @param {string} password - Contraseña en texto plano
 * @param {string} identifierType - 'email' o 'documentNumber'
 * @returns {Promise<object>} - Token JWT y datos del usuario
 */
exports.loginWithPassword = async (identifier, password, identifierType = 'email') => {
    try {
        // Buscar usuario en Firestore
        let query = db.collection('users');
        
        if (identifierType === 'documentNumber') {
            query = query.where('documentNumber', '==', identifier);
        } else {
            query = query.where('email', '==', identifier);
        }

        const snapshot = await query.get();

        if (snapshot.empty) {
            throw new Error('Credenciales inválidas');
        }

        const userDoc = snapshot.docs[0];
        const userData = userDoc.data();

        // Verificar que el usuario tenga contraseña
        if (!userData.password) {
            throw new Error('Usuario no tiene contraseña configurada');
        }

        // Verificar contraseña con bcrypt
        const isPasswordValid = await bcrypt.compare(password, userData.password);

        if (!isPasswordValid) {
            throw new Error('Credenciales inválidas');
        }

        // Generar token JWT
        const tokenPayload = {
            uid: userDoc.id,
            email: userData.email,
            documentNumber: userData.documentNumber,
            type: 'custom' // Para diferenciar de tokens de Firebase
        };

        const token = jwt.sign(
            tokenPayload,
            process.env.JWT_SECRET || 'your-secret-key-change-in-production',
            { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
        );

        // Retornar token y datos del usuario (sin la contraseña)
        const { password: _, passwordUpdatedAt: __, ...userWithoutPassword } = userData;

        return {
            token,
            user: {
                id: userDoc.id,
                ...userWithoutPassword
            }
        };
    } catch (error) {
        throw new Error(`Error en login: ${error.message}`);
    }
};

/**
 * Verificar token JWT personalizado
 * @param {string} token - Token JWT
 * @returns {Promise<object>} - Datos decodificados del token
 */
exports.verifyCustomToken = async (token) => {
    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET || 'your-secret-key-change-in-production'
        );
        return decoded;
    } catch (error) {
        throw new Error(`Token inválido: ${error.message}`);
    }
};

