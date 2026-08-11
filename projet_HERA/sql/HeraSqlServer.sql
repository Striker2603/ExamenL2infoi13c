-- ============================================================
-- SCRIPT SQL SERVER (T-SQL) : HERA MAJUNGA FASHION
-- Gestion des Commandes, Transactions et Triggers de Stock
-- ============================================================

-- 1. Création de la Base de Données
IF NOT EXISTS (SELECT * FROM sys.databases WHERE name = 'hera_orders_db')
BEGIN
    CREATE DATABASE hera_orders_db;
END;
GO

USE hera_orders_db;
GO

-- 2. Nettoyage si réinstallation
IF OBJECT_ID('dbo.LigneCommande', 'U') IS NOT NULL DROP TABLE dbo.LigneCommande;
IF OBJECT_ID('dbo.Commandes', 'U') IS NOT NULL DROP TABLE dbo.Commandes;
IF OBJECT_ID('dbo.StockProduit', 'U') IS NOT NULL DROP TABLE dbo.StockProduit;

-- ------------------------------------------------------------
-- 3. Table de suivi du Stock (Synchronisée / Référencée)
-- ------------------------------------------------------------
CREATE TABLE dbo.StockProduit (
    ProduitID INT PRIMARY KEY,              -- ID correspondant à MySQL
    NomProduit NVARCHAR(100) NOT NULL,
    QuantiteStock INT NOT NULL DEFAULT 0
);
GO

-- ------------------------------------------------------------
-- 4. Table des Commandes (Ventes Facebook & Livraisons Mahajanga)
-- ------------------------------------------------------------
CREATE TABLE dbo.Commandes (
    CommandeID INT IDENTITY(1,1) PRIMARY KEY,
    ClientID INT NOT NULL,                   -- ID du client depuis MySQL
    DateCommande DATETIME DEFAULT GETDATE(),
    ModePaiement NVARCHAR(50) CHECK (ModePaiement IN ('Cash à la livraison', 'Mvola', 'Orange Money', 'Airtel Money')),
    StatutCommande NVARCHAR(30) DEFAULT 'En attente' CHECK (StatutCommande IN ('En attente', 'Confirmée', 'En cours de livraison', 'Livrée', 'Annulée')),
    MontantTotal DECIMAL(12,2) DEFAULT 0.00
);
GO

-- ------------------------------------------------------------
-- 5. Table des Lignes de Commande (Détails des articles achetés)
-- ------------------------------------------------------------
CREATE TABLE dbo.LigneCommande (
    LigneID INT IDENTITY(1,1) PRIMARY KEY,
    CommandeID INT NOT NULL,
    ProduitID INT NOT NULL,
    Quantite INT NOT NULL CHECK (Quantite > 0),
    PrixUnitaire DECIMAL(12,2) NOT NULL,
    FOREIGN KEY (CommandeID) REFERENCES dbo.Commandes(CommandeID) ON DELETE CASCADE,
    FOREIGN KEY (ProduitID) REFERENCES dbo.StockProduit(ProduitID)
);
GO

-- ============================================================
-- DÉCLENCHEUR (TRIGGER T-SQL) : Déduction Automatique du Stock
-- ============================================================
CREATE TRIGGER trg_AjusterStockApresCommande
ON dbo.LigneCommande
AFTER INSERT
AS
BEGIN
    SET NOCOUNT ON;

    -- Mise à jour automatique du stock de l'article commandé
    UPDATE S
    SET S.QuantiteStock = S.QuantiteStock - i.Quantite
    FROM dbo.StockProduit S
    INNER JOIN inserted i ON S.ProduitID = i.ProduitID;
END;
GO

-- ============================================================
-- PROCÉDURE STOCKÉE TRANSACTIONNELLE : Valider une Commande Client
-- ============================================================
CREATE PROCEDURE sp_CreerCommandeComplete
    @ClientID INT,
    @ModePaiement NVARCHAR(50),
    @ProduitID INT,
    @Quantite INT,
    @PrixUnitaire DECIMAL(12,2)
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRANSACTION;

    BEGIN TRY
        -- 1. Vérification de la disponibilité du stock
        DECLARE @StockActuel INT;
        SELECT @StockActuel = QuantiteStock FROM dbo.StockProduit WHERE ProduitID = @ProduitID;

        IF @StockActuel IS NULL OR @StockActuel < @Quantite
        BEGIN
            RAISERROR('Stock insuffisant chez Hera Majunga Fashion pour cet article.', 16, 1);
            ROLLBACK TRANSACTION;
            RETURN;
        END

        -- 2. Création de l'entête de la commande
        INSERT INTO dbo.Commandes (ClientID, ModePaiement, StatutCommande, MontantTotal)
        VALUES (@ClientID, @ModePaiement, 'Confirmée', @Quantite * @PrixUnitaire);

        DECLARE @NouvelleCommandeID INT = SCOPE_IDENTITY();

        -- 3. Ajout de la ligne de commande (ceci va déclencher le trigger de stock)
        INSERT INTO dbo.LigneCommande (CommandeID, ProduitID, Quantite, PrixUnitaire)
        VALUES (@NouvelleCommandeID, @ProduitID, @Quantite, @PrixUnitaire);

        -- Confirmation globale
        COMMIT TRANSACTION;
        SELECT @NouvelleCommandeID AS CommandeID, 'Commande enregistrée avec succès' AS Message;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;

        DECLARE @ErrorMessage NVARCHAR(4000) = ERROR_MESSAGE();
        RAISERROR(@ErrorMessage, 16, 1);
    END CATCH
END;
GO

-- ============================================================
-- VUE SQL SERVER : Chiffre d'affaires par mode de paiement
-- ============================================================
CREATE VIEW vw_RapportPaiements AS
SELECT 
    ModePaiement,
    COUNT(CommandeID) AS NombreCommandes,
    SUM(MontantTotal) AS TotalRecette
FROM dbo.Commandes
WHERE StatutCommande != 'Annulée'
GROUP BY ModePaiement;
GO

-- ============================================================
-- DONNÉES TEST INITIALES
-- ============================================================
INSERT INTO dbo.StockProduit (ProduitID, NomProduit, QuantiteStock) VALUES
(1, 'Robe d''été Fleurie', 8),
(2, 'Sac à main Cuir Elegance', 6);
GO