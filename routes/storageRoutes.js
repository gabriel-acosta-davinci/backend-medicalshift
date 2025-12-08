const express = require('express');
const router = express.Router();
const storageController = require('../controllers/storageController');
const { verifyToken } = require('../middlewares/authMiddlaware');

// Todas las rutas de storage requieren autenticación
router.post('/upload', verifyToken, storageController.upload.single('file'), storageController.uploadFile);
router.delete('/:fileName', verifyToken, storageController.deleteFile);
router.get('/url/:fileName', verifyToken, storageController.getFileUrl);

module.exports = router;

