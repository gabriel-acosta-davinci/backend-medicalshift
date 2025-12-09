const express = require('express');
const router = express.Router();
const gestionController = require('../controllers/gestionController');
const { verifyToken } = require('../middlewares/authMiddlaware');

// Crear gestión (auth requerida)
router.post('/', verifyToken, gestionController.create);

// Listar gestiones (auth requerida)
// Admite filtros: ?userId=...&estado=...&limit=20
router.get('/', verifyToken, gestionController.list);

module.exports = router;




