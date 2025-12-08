const express = require('express');
require('dotenv').config();
const db = require('./config/firebase');

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());

// Ruta de prueba para leer usuarios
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

app.listen(port, () => {
    console.log(`Servidor iniciado en: http://localhost:${port}`);
});

const userRoutes = require('./routes/userRoutes');
app.use('/users', userRoutes);

app.get('/', (req, res) => {
    res.send('Servidor funcionando correctamente 🚀');
});
