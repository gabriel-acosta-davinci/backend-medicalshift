const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { verifyToken } = require('../middlewares/authMiddlaware');

// Rutas públicas
router.post('/signup', authController.signup);
router.post('/login', authController.login); // Login personalizado con contraseñas de Firestore
router.post('/verify', authController.verifyToken);
router.post('/recovery', authController.recovery);
router.post('/reset-password', authController.resetPassword); // Restablecer contraseña desde link de recovery

// Rutas protegidas (requieren autenticación)
router.get('/me', verifyToken, authController.getCurrentUser);
router.put('/password', verifyToken, authController.updatePassword);

module.exports = router;

