const poolMySQL = require('../config/db_mysql');

// Récupérer le catalogue de produits (depuis la Vue MySQL)
exports.getProducts = async (req, res) => {
    try {
        const [rows] = await poolMySQL.query('SELECT * FROM vw_catalogue_disponible');
        res.status(200).json({
            success: true,
            count: rows.length,
            data: rows
        });
    } catch (error) {
        console.error('Erreur MySQL (getProducts) :', error.message);
        res.status(500).json({ success: false, error: 'Erreur lors de la récupération du catalogue.' });
    }
};

// Récupérer les détails et déclinaisons d'un produit
exports.getProductDetails = async (req, res) => {
    const { id } = req.params;
    try {
        const [produit] = await poolMySQL.query('SELECT * FROM produits WHERE produit_id = ?', [id]);
        if (produit.length === 0) {
            return res.status(404).json({ success: false, error: 'Produit introuvable.' });
        }

        const [variations] = await poolMySQL.query('SELECT * FROM variations_produit WHERE produit_id = ?', [id]);

        res.status(200).json({
            success: true,
            data: {
                ...produit[0],
                variations
            }
        });
    } catch (error) {
        console.error('Erreur MySQL (getProductDetails) :', error.message);
        res.status(500).json({ success: false, error: 'Erreur serveur.' });
    }
};