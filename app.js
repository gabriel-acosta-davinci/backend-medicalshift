const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { db } = require('./config/firebase');

const app = express();
const port = process.env.PORT || 3000;

// Middlewares
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Importar rutas
const userRoutes = require('./routes/userRoutes');
const authRoutes = require('./routes/authRoutes');
const storageRoutes = require('./routes/storageRoutes');
const gestionRoutes = require('./routes/gestionRoutes');
const facturaRoutes = require('./routes/facturaRoutes');
const mapsRoutes = require('./routes/mapsRoutes');

// Rutas
app.get('/', (req, res) => {
    res.send('Servidor funcionando correctamente 🚀');
});

// Rutas de autenticación
app.use('/auth', authRoutes);

// Rutas de usuarios
app.use('/users', userRoutes);

// Rutas de storage
app.use('/storage', storageRoutes);

// Rutas de gestiones
app.use('/gestiones', gestionRoutes);

// Rutas de facturas
app.use('/facturas', facturaRoutes);

// Rutas de mapas
app.use('/maps', mapsRoutes);

// Ruta de prueba para leer usuarios (puedes eliminarla en producción)
app.get('/test-firestore', async (req, res) => {
    try {
        const snapshot = await db.collection('users').get();
        const users = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        res.json(users);
    } catch (error) {
        console.error(error);
        res.status(500).send('Error conectando a Firestore');
    }
});

// Manejo de errores
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ 
        error: 'Error interno del servidor',
        message: err.message 
    });
});

app.listen(port, '0.0.0.0', () => {
    console.log(`Servidor iniciado en: http://localhost:${port}`);
    console.log(`Servidor accesible desde red local en: http://0.0.0.0:${port}`);
});
