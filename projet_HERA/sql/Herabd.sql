-- ============================================================
-- SCRIPT MYSQL : HERA MAJUNGA FASHION
-- Catalogue Produits (Vêtements & Sacs) et Gestion Clients
-- ============================================================

CREATE DATABASE IF NOT EXISTS hera_majunga_db;
USE hera_majunga_db;

-- Nettoyage si réinstallation
DROP TABLE IF EXISTS variations_produit;
DROP TABLE IF EXISTS produits;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS clients;
DROP VIEW IF EXISTS vw_catalogue_disponible;

-- ------------------------------------------------------------
-- 1. Table des Catégories (Vêtements, Sacs, Accessoires...)
-- ------------------------------------------------------------
CREATE TABLE categories (
    categorie_id INT AUTO_INCREMENT PRIMARY KEY,
    nom_categorie VARCHAR(50) NOT NULL UNIQUE,
    description TEXT
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 2. Table des Produits (Vêtements et Sacs)
-- ------------------------------------------------------------
CREATE TABLE produits (
    produit_id INT AUTO_INCREMENT PRIMARY KEY,
    nom_produit VARCHAR(100) NOT NULL,
    description TEXT,
    prix_ariary DECIMAL(12, 2) NOT NULL, -- Prix en Ariary (MGA)
    categorie_id INT NOT NULL,
    image_url VARCHAR(255),
    statut ENUM('Disponible', 'Rupture', 'Archivé') DEFAULT 'Disponible',
    date_ajout DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_produit_categorie 
        FOREIGN KEY (categorie_id) REFERENCES categories(categorie_id)
        ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 3. Table des Variations (Tailles et Couleurs pour Vêtements/Sacs)
-- ------------------------------------------------------------
CREATE TABLE variations_produit (
    variation_id INT AUTO_INCREMENT PRIMARY KEY,
    produit_id INT NOT NULL,
    taille VARCHAR(10) DEFAULT 'Unique', -- S, M, L, XL, XXL ou Unique (pour les sacs)
    couleur VARCHAR(30) NOT NULL,        -- Ex: Noir, Rouge, Beige...
    quantite_stock INT NOT NULL DEFAULT 0,
    CONSTRAINT fk_variation_produit 
        FOREIGN KEY (produit_id) REFERENCES produits(produit_id)
        ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 4. Table des Clients (Contacts Facebook / Livraisons Mahajanga)
-- ------------------------------------------------------------
CREATE TABLE clients (
    client_id INT AUTO_INCREMENT PRIMARY KEY,
    nom_complet VARCHAR(100) NOT NULL,
    pseudo_facebook VARCHAR(100),       -- Très important pour les commandes FB
    telephone VARCHAR(20) NOT NULL,     -- Contact principal (WhatsApp / Appels)
    quartier VARCHAR(100) NOT NULL,     -- Ex: Tsaramandroso, Majunga Be, Mangarivotra...
    date_inscription DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================================
-- VUES SQL (Pour pratiquer du code SQL pur)
-- ============================================================

-- Vue pour afficher le catalogue complet avec stock total et prix
CREATE VIEW vw_catalogue_disponible AS
SELECT 
    p.produit_id,
    p.nom_produit,
    c.nom_categorie,
    p.prix_ariary,
    COALESCE(SUM(v.quantite_stock), 0) AS stock_total,
    p.statut
FROM produits p
JOIN categories c ON p.categorie_id = c.categorie_id
LEFT JOIN variations_produit v ON p.produit_id = v.produit_id
WHERE p.statut = 'Disponible'
GROUP BY p.produit_id, p.nom_produit, c.nom_categorie, p.prix_ariary, p.statut;

-- ============================================================
-- DONNÉES DE TEST (Pour valider le fonctionnement)
-- ============================================================

INSERT INTO categories (nom_categorie, description) VALUES
('Vêtements Femmes', 'Robes, hauts, jupes et pantalons'),
('Sacs & Pochetes', 'Sacs à main, sacoches et pochettes');

INSERT INTO produits (nom_produit, description, prix_ariary, categorie_id) VALUES
('Robe d\'été Fleurie', 'Robe légère parfaite pour Mahajanga', 45000.00, 1),
('Sac à main Cuir Elegance', 'Sac élégant grand format', 65000.00, 2);

INSERT INTO variations_produit (produit_id, taille, couleur, quantite_stock) VALUES
(1, 'M', 'Rouge', 5),
(1, 'L', 'Bleu', 3),
(2, 'Unique', 'Noir', 4),
(2, 'Unique', 'Marron', 2);

INSERT INTO clients (nom_complet, pseudo_facebook, telephone, quartier) VALUES
('Rasoa Marie', 'Rasoa Mjg', '0341234567', 'Majunga Be'),
('Rakoto Jean', 'Jean Rakoto FB', '0329876543', 'Tsaramandroso');