const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');

// Routes SQL Server pour les commandes et statistiques
router.post('/', orderController.createOrder);
router.get('/rapport-paiements', orderController.getPaymentReport);

module.exports = router;