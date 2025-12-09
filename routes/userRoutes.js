const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { verifyToken } = require('../middlewares/authMiddlaware');

// Ruta protegida para actualizar usuario autenticado (DEBE estar ANTES de /:id)
router.put('/me', verifyToken, userController.updateCurrentUser);

// CRUD básico
router.get('/', userController.getAllUsers);
router.get('/:id', userController.getUserById);
router.post('/', userController.createUser);
router.put('/:id', userController.updateUser);
router.delete('/:id', userController.deleteUser);

module.exports = router;