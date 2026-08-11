const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');

// Routes MySQL pour le catalogue
router.get('/', productController.getProducts);
router.get('/:id', productController.getProductDetails);

module.exports = router;