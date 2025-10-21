const express = require('express');

const app = express();
const port = 3000;

//Middleware de Express que se encarga de analizar los cuerpos de las peticiones con formato JSON.
app.use(express.json());

//Iniciamos el servidor.
app.listen(port, () => {
    console.log(`Servidor iniciado en: http://localhost:${port}`);
});

//Página inicial: http://localhost:8888
app.get('/', (req, res) => {
    res.send('Hola mundo!');
});
//Página de prueba: http://localhost:8888/test
app.get('/test', (req, res) => {
    res.send('Soy una página de test');
});
