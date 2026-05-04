const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const { register, login, getMe, getCourts } = require('../controllers/authController');

// Public routes
router.get('/courts', getCourts);
router.post('/register', register);
router.post('/login', login);

// Protected routes
router.get('/me', auth, getMe);

module.exports = router;
