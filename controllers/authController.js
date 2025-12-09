const authService = require('../services/authService');
const { auth } = require('../config/firebase');

/**
 * Registrar un nuevo usuario
 * POST /auth/signup
 * Body: { email, password, nombre, ... }
 */
exports.signup = async (req, res) => {
    try {
        const { email, password, ...userData } = req.body;

        // Validaciones básicas
        if (!email || !password) {
            return res.status(400).json({ 
                error: 'Email y contraseña son requeridos' 
            });
        }

        if (password.length < 6) {
            return res.status(400).json({ 
                error: 'La contraseña debe tener al menos 6 caracteres' 
            });
        }

        // Crear usuario
        const user = await authService.createUser(email, password, userData);

        res.status(201).json({
            message: 'Usuario creado exitosamente',
            user: {
                uid: user.uid,
                email: user.email,
                ...userData
            }
        });
    } catch (error) {
        console.error('Error en signup:', error);
        
        // Manejar errores específicos de Firebase
        if (error.message.includes('already exists')) {
            return res.status(409).json({ 
                error: 'El email ya está registrado' 
            });
        }

        res.status(500).json({ 
            error: 'Error al crear usuario',
            message: error.message 
        });
    }
};

/**
 * Login personalizado con email/documentNumber y contraseña
 * POST /auth/login
 * Body: { identifier, password, identifierType }
 */
exports.login = async (req, res) => {
    try {
        const { identifier, password, identifierType = 'email' } = req.body;

        if (!identifier || !password) {
            return res.status(400).json({ 
                error: 'Email/documentNumber y contraseña son requeridos' 
            });
        }

        const result = await authService.loginWithPassword(identifier, password, identifierType);

        res.json({
            message: 'Login exitoso',
            token: result.token,
            user: result.user
        });
    } catch (error) {
        console.error('Error en login:', error);
        
        // No revelar detalles específicos por seguridad
        const errorMessage = error.message.includes('inválidas') || 
                            error.message.includes('no tiene contraseña') 
                            ? error.message 
                            : 'Error al iniciar sesión';

        res.status(401).json({ 
            error: errorMessage
        });
    }
};

/**
 * Verificar token de autenticación (login)
 * POST /auth/verify
 * Body: { idToken }
 * 
 * Nota: El login real se hace desde el cliente con Firebase SDK
 * Este endpoint solo verifica el token que el cliente obtiene
 */
exports.verifyToken = async (req, res) => {
    try {
        const { idToken } = req.body;

        if (!idToken) {
            return res.status(400).json({ 
                error: 'Token requerido' 
            });
        }

        const decodedToken = await authService.verifyToken(idToken);
        
        // Obtener datos adicionales del usuario desde Firestore
        const { db } = require('../config/firebase');
        const userDoc = await db.collection('users').doc(decodedToken.uid).get();
        const userData = userDoc.exists ? userDoc.data() : {};

        res.json({
            message: 'Token válido',
            user: {
                uid: decodedToken.uid,
                email: decodedToken.email,
                emailVerified: decodedToken.email_verified,
                ...userData
            }
        });
    } catch (error) {
        console.error('Error verificando token:', error);
        res.status(401).json({ 
            error: 'Token inválido',
            message: error.message 
        });
    }
};

/**
 * Obtener información del usuario autenticado
 * GET /auth/me
 * Headers: Authorization: Bearer <token>
 */
exports.getCurrentUser = async (req, res) => {
    try {
        // req.user se establece en el middleware verifyToken
        const { db } = require('../config/firebase');
        
        let userDoc;
        
        // Si el token es personalizado y tenemos documentNumber, buscar por documentNumber
        if (req.user.tokenType === 'custom' && req.user.documentNumber) {
            const snapshot = await db.collection('users')
                .where('documentNumber', '==', req.user.documentNumber)
                .limit(1)
                .get();
            
            if (snapshot.empty) {
                return res.status(404).json({ 
                    error: 'Usuario no encontrado en Firestore' 
                });
            }
            userDoc = snapshot.docs[0];
        } else {
            // Intentar obtener por uid (ID del documento)
            userDoc = await db.collection('users').doc(req.user.uid).get();
            
            if (!userDoc.exists) {
                return res.status(404).json({ 
                    error: 'Usuario no encontrado en Firestore' 
                });
            }
        }

        res.json({
            uid: userDoc.id,
            email: req.user.email || userDoc.data().email,
            emailVerified: req.user.emailVerified || false,
            ...userDoc.data()
        });
    } catch (error) {
        console.error('Error obteniendo usuario:', error);
        res.status(500).json({ 
            error: 'Error al obtener información del usuario',
            message: error.message 
        });
    }
};

/**
 * Solicitar recuperación de contraseña
 * POST /auth/recovery
 * Body: { email }
 */
exports.recovery = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({ 
                error: 'Email requerido' 
            });
        }

        const result = await authService.sendPasswordResetEmail(email);

        res.json({
            message: 'Instrucciones de recuperación enviadas',
            // Nota: En producción, el email se envía automáticamente
            // desde Firebase. Este endpoint solo confirma que el proceso inició.
            ...result
        });
    } catch (error) {
        console.error('Error en recovery:', error);
        
        // No revelar si el email existe o no por seguridad
        res.status(200).json({
            message: 'Si el email existe, se enviarán instrucciones de recuperación'
        });
    }
};

/**
 * Actualizar contraseña (requiere autenticación)
 * PUT /auth/password
 * Headers: Authorization: Bearer <token>
 * Body: { newPassword }
 */
exports.updatePassword = async (req, res) => {
    try {
        const { newPassword } = req.body;

        if (!newPassword || newPassword.length < 6) {
            return res.status(400).json({ 
                error: 'La nueva contraseña debe tener al menos 6 caracteres' 
            });
        }

        await authService.updatePassword(req.user.uid, newPassword);

        res.json({
            message: 'Contraseña actualizada exitosamente'
        });
    } catch (error) {
        console.error('Error actualizando contraseña:', error);
        res.status(500).json({ 
            error: 'Error al actualizar contraseña',
            message: error.message 
        });
    }
};

/**
 * Restablecer contraseña (flujo de recovery desde frontend)
 * POST /auth/reset-password
 * Body: { identifier, identifierType, newPassword }
 */
exports.resetPassword = async (req, res) => {
    try {
        const { identifier, identifierType = 'email', newPassword } = req.body;

        if (!identifier || !newPassword) {
            return res.status(400).json({
                error: 'identifier y newPassword son requeridos'
            });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({
                error: 'La nueva contraseña debe tener al menos 6 caracteres'
            });
        }

        await authService.resetPasswordWithHash(identifier, newPassword, identifierType);

        res.json({
            message: 'Contraseña restablecida exitosamente'
        });
    } catch (error) {
        console.error('Error en resetPassword:', error);
        res.status(400).json({
            error: 'No se pudo restablecer la contraseña',
            message: error.message
        });
    }
};

