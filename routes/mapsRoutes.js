const express = require('express');
const router = express.Router();
const mapsController = require('../controllers/mapsController');
const { verifyToken } = require('../middlewares/authMiddlaware');

// Rutas públicas (no requieren autenticación para mapas embebidos)
router.get('/embed', mapsController.getEmbedUrl);
router.get('/embed/place', mapsController.getPlaceEmbedUrl);

module.exports = router;


