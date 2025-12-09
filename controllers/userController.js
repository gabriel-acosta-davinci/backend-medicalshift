const { db } = require('../config/firebase');

// Obtener todos los usuarios
exports.getAllUsers = async (req, res) => {
    try {
        const snapshot = await db.collection('users').get();
        const users = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        res.json(users);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Obtener un usuario por ID
exports.getUserById = async (req, res) => {
    try {
        const doc = await db.collection('users').doc(req.params.id).get();
        if (!doc.exists) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }
        res.json({ id: doc.id, ...doc.data() });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Crear usuario
exports.createUser = async (req, res) => {
    try {
        const data = req.body;
        const docRef = await db.collection('users').add(data);
        res.status(201).json({ id: docRef.id, ...data });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Actualizar usuario
exports.updateUser = async (req, res) => {
    try {
        await db.collection('users').doc(req.params.id).update(req.body);
        res.json({ message: 'Usuario actualizado correctamente' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Actualizar usuario autenticado (usando token)
exports.updateCurrentUser = async (req, res) => {
    try {
        console.log('=== Update Current User ===');
        console.log('Request body:', JSON.stringify(req.body, null, 2));
        console.log('User from token:', req.user);
        
        const { db } = require('../config/firebase');
        
        // req.user.uid ya está establecido por el middleware verifyToken
        // y contiene el ID real del documento en Firestore
        if (!req.user || !req.user.uid) {
            console.error('req.user o req.user.uid no está definido');
            console.error('req.user:', req.user);
            return res.status(401).json({ 
                error: 'Usuario no autenticado' 
            });
        }

        console.log('Buscando usuario con uid:', req.user.uid);
        console.log('Tipo de uid:', typeof req.user.uid);

        // Obtener el documento del usuario usando el uid establecido por el middleware
        const userDoc = await db.collection('users').doc(req.user.uid).get();
        
        console.log('Documento encontrado:', userDoc.exists);
        console.log('ID del documento:', userDoc.id);
        
        if (!userDoc.exists) {
            console.error('Usuario no encontrado con uid:', req.user.uid);
            console.error('req.user completo:', JSON.stringify(req.user, null, 2));
            
            // Intentar buscar por documentNumber como fallback
            if (req.user.documentNumber) {
                console.log('Intentando buscar por documentNumber:', req.user.documentNumber);
                const snapshot = await db.collection('users')
                    .where('documentNumber', '==', req.user.documentNumber)
                    .limit(1)
                    .get();
                
                if (!snapshot.empty) {
                    const foundDoc = snapshot.docs[0];
                    console.log('Usuario encontrado por documentNumber, ID real:', foundDoc.id);
                    // Usar el documento encontrado
                    const userDocRef = foundDoc.ref;
                    const updateData = buildUpdateData(req.body, foundDoc.data());
                    await userDocRef.update(updateData);
                    
                    return res.json({ 
                        message: 'Usuario actualizado correctamente',
                        user: {
                            id: foundDoc.id,
                            ...foundDoc.data(),
                            ...updateData
                        }
                    });
                }
            }
            
            return res.status(404).json({ 
                error: 'Usuario no encontrado en Firestore',
                uid: req.user.uid,
                documentNumber: req.user.documentNumber
            });
        }

        // Preparar datos para actualizar
        const updateData = buildUpdateData(req.body, userDoc.data());

        // Actualizar con timestamp
        updateData.updatedAt = require('firebase-admin').firestore.FieldValue.serverTimestamp();

        console.log('Datos a actualizar:', JSON.stringify(updateData, null, 2));
        await userDoc.ref.update(updateData);

        res.json({ 
            message: 'Usuario actualizado correctamente',
            user: {
                id: userDoc.id,
                ...userDoc.data(),
                ...updateData
            }
        });
    } catch (error) {
        console.error('Error actualizando usuario:', error);
        console.error('Stack trace:', error.stack);
        res.status(500).json({ 
            error: 'Error al actualizar usuario',
            message: error.message 
        });
    }
};

// Función auxiliar para construir los datos de actualización
function buildUpdateData(reqBody, currentUserData) {
    const updateData = {};
    
    // Campos que se pueden actualizar
    if (reqBody.phoneNumber !== undefined && reqBody.phoneNumber !== null) {
        updateData.phoneNumber = reqBody.phoneNumber;
    }
    if (reqBody.email !== undefined && reqBody.email !== null) {
        updateData.email = reqBody.email;
    }
    if (reqBody.maritalStatus !== undefined && reqBody.maritalStatus !== null) {
        updateData.maritalStatus = reqBody.maritalStatus;
    }
    if (reqBody.cbu !== undefined && reqBody.cbu !== null) {
        updateData.cbu = reqBody.cbu;
    }
    
    // Actualizar dirección si se proporciona
    if (reqBody.address !== undefined) {
        updateData.address = reqBody.address;
    } else {
        // Si se envían campos individuales de dirección, construir el objeto
        const currentAddress = currentUserData.address || {};
        const newAddress = {};
        
        // Solo actualizar campos que se envían explícitamente
        if (reqBody.street !== undefined) {
            newAddress.street = reqBody.street || currentAddress.street || '';
        } else {
            newAddress.street = currentAddress.street || '';
        }
        
        if (reqBody.number !== undefined) {
            newAddress.number = reqBody.number !== null ? reqBody.number : (currentAddress.number || 0);
        } else {
            newAddress.number = currentAddress.number || 0;
        }
        
        if (reqBody.floor !== undefined) {
            newAddress.floor = reqBody.floor || currentAddress.floor || '';
        } else {
            newAddress.floor = currentAddress.floor || '';
        }
        
        if (reqBody.apartment !== undefined) {
            newAddress.apartment = reqBody.apartment || currentAddress.apartment || '';
        } else {
            newAddress.apartment = currentAddress.apartment || '';
        }
        
        if (reqBody.city !== undefined) {
            newAddress.city = reqBody.city || currentAddress.city || '';
        } else {
            newAddress.city = currentAddress.city || '';
        }
        
        if (reqBody.province !== undefined) {
            newAddress.province = reqBody.province || currentAddress.province || '';
        } else {
            newAddress.province = currentAddress.province || '';
        }
        
        updateData.address = newAddress;
    }
    
    return updateData;
}

// Eliminar usuario
exports.deleteUser = async (req, res) => {
    try {
        await db.collection('users').doc(req.params.id).delete();
        res.json({ message: 'Usuario eliminado correctamente' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
