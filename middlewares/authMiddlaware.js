const { auth, db } = require('../config/firebase');
const authService = require('../services/authService');

/**
 * Middleware para verificar el token de autenticación
 * Soporta tanto tokens de Firebase como tokens JWT personalizados
 * Extrae el token del header Authorization: Bearer <token>
 */
exports.verifyToken = async (req, res, next) => {
    try {
        // Obtener el token del header
        const authHeader = req.headers.authorization;
        
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ 
                error: 'No se proporcionó token de autenticación' 
            });
        }

        const token = authHeader.split('Bearer ')[1];

        try {
            // Intentar verificar como token de Firebase primero
            const decodedToken = await auth.verifyIdToken(token);
            
            // Agregar información del usuario al request
            req.user = {
                uid: decodedToken.uid,
                email: decodedToken.email,
                emailVerified: decodedToken.email_verified,
                tokenType: 'firebase'
            };

            next();
        } catch (firebaseError) {
            // Si falla, intentar como token JWT personalizado
            try {
                const decodedToken = await authService.verifyCustomToken(token);
                
                // Intentar obtener usuario por ID del documento primero
                let userDoc = await db.collection('users').doc(decodedToken.uid).get();
                
                // Si no existe, buscar por documentNumber
                if (!userDoc.exists && decodedToken.documentNumber) {
                    const snapshot = await db.collection('users')
                        .where('documentNumber', '==', decodedToken.documentNumber)
                        .limit(1)
                        .get();
                    
                    if (!snapshot.empty) {
                        userDoc = snapshot.docs[0];
                    }
                }
                
                if (!userDoc.exists) {
                    console.error('Usuario no encontrado en Firestore para token custom');
                    console.error('decodedToken.uid:', decodedToken.uid);
                    console.error('decodedToken.documentNumber:', decodedToken.documentNumber);
                    return res.status(401).json({ 
                        error: 'Usuario no encontrado' 
                    });
                }

                const userData = userDoc.data();
                
                // Agregar información del usuario al request
                req.user = {
                    uid: userDoc.id, // Usar el ID real del documento encontrado
                    email: decodedToken.email || userData.email,
                    documentNumber: decodedToken.documentNumber || userData.documentNumber,
                    tokenType: 'custom'
                };

                console.log('Usuario autenticado (custom token):', {
                    uid: req.user.uid,
                    documentNumber: req.user.documentNumber,
                    email: req.user.email
                });

                next();
            } catch (jwtError) {
                // Ambos métodos fallaron
                console.error('Error verificando token:', jwtError);
                return res.status(401).json({ 
                    error: 'Token inválido o expirado',
                    message: 'El token proporcionado no es válido'
                });
            }
        }
    } catch (error) {
        console.error('Error en middleware de autenticación:', error);
        return res.status(401).json({ 
            error: 'Error de autenticación',
            message: error.message 
        });
    }
};

/**
 * Middleware opcional para verificar que el usuario esté verificado por email
 */
exports.requireEmailVerification = (req, res, next) => {
    if (!req.user || !req.user.emailVerified) {
        return res.status(403).json({ 
            error: 'Email no verificado' 
        });
    }
    next();
};

