const express = require('express');
const router = express.Router();
const facturaController = require('../controllers/facturaController');
const { verifyToken } = require('../middlewares/authMiddlaware');

// Listar facturas (auth requerida)
// Query: ?estado=Pendiente&limit=20
router.get('/', verifyToken, facturaController.list);

module.exports = router;




