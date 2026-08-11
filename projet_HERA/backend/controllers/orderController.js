const { sql, poolPromise } = require('../config/db_sqlserver');

// Créer une nouvelle commande de test via la Procédure Stockée SQL Server
exports.createOrder = async (req, res) => {
    const { clientID, modePaiement, produitID, quantite, prixUnitaire } = req.body;

    // Validation rapide des champs
    if (!clientID || !modePaiement || !produitID || !quantite || !prixUnitaire) {
        return res.status(400).json({
            success: false,
            error: 'Veuillez fournir tous les champs requis (clientID, modePaiement, produitID, quantite, prixUnitaire).'
        });
    }

    try {
        const pool = await poolPromise;

        // Appel de la procédure stockée T-SQL sp_CreerCommandeComplete
        const result = await pool.request()
            .input('ClientID', sql.Int, clientID)
            .input('ModePaiement', sql.NVarChar(50), modePaiement)
            .input('ProduitID', sql.Int, produitID)
            .input('Quantite', sql.Int, quantite)
            .input('PrixUnitaire', sql.Decimal(12, 2), prixUnitaire)
            .execute('sp_CreerCommandeComplete');

        res.status(201).json({
            success: true,
            message: 'Commande validée et stock mis à jour via Trigger T-SQL !',
            data: result.recordset[0]
        });
    } catch (error) {
        console.error('Erreur SQL Server (createOrder) :', error.message);
        res.status(500).json({
            success: false,
            error: error.message || 'Erreur lors de la validation de la commande.'
        });
    }
};

// Récupérer le rapport analytique des ventes par mode de paiement (Vue SQL Server)
exports.getPaymentReport = async (req, res) => {
    try {
        const pool = await poolPromise;
        const result = await pool.request().query('SELECT * FROM vw_RapportPaiements');

        res.status(200).json({
            success: true,
            data: result.recordset
        });
    } catch (error) {
        console.error('Erreur SQL Server (getPaymentReport) :', error.message);
        res.status(500).json({ success: false, error: 'Erreur lors de la récupération du rapport.' });
    }
};