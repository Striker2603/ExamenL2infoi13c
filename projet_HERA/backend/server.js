require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const mssql = require('mssql');

const app = express();

app.use(cors());
app.use(express.json());

// Configuration MySQL (Boutique & Produits)
const mysqlConfig = {
  host: process.env.MYSQL_HOST || 'localhost',
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || '',
  database: process.env.MYSQL_DATABASE || 'hera_majunga_db',
};

// Configuration SQL Server (Commandes)
const sqlServerConfig = {
  user: process.env.MSSQL_USER || 'hera_admin',
  password: process.env.MSSQL_PASSWORD || 'HeraPassword123!',
  server: process.env.MSSQL_SERVER || 'localhost',
  database: 'hera_orders_db',
  options: {
    encrypt: false,
    trustServerCertificate: true
  }
};

// Route d'accueil API
app.get('/', (req, res) => {
  res.send(`
    <div style="font-family: sans-serif; text-align: center; padding: 50px;">
      <h1 style="color: #10b981;">🚀 Backend Hera Fashion opérationnel !</h1>
      <p>L'API Express fonctionne parfaitement sur le port 5000.</p>
    </div>
  `);
});

// 1. GET Produits (MySQL)
app.get('/api/products', async (req, res) => {
  try {
    const connection = await mysql.createConnection(mysqlConfig);
    const [rows] = await connection.execute('SELECT * FROM products ORDER BY id DESC');
    await connection.end();
    res.json(rows);
  } catch (error) {
    console.error('🔴 Erreur GET Products :', error.message);
    res.status(500).json({ message: 'Erreur lors de la récupération des produits' });
  }
});

// 2. POST Produit (MySQL)
app.post('/api/products', async (req, res) => {
  const { name, category, price, image_url, description } = req.body;
  if (!name || !price || !category) {
    return res.status(400).json({ message: 'Le nom, la catégorie et le prix sont obligatoires.' });
  }

  try {
    const connection = await mysql.createConnection(mysqlConfig);
    const query = 'INSERT INTO products (name, category, price, image_url, description) VALUES (?, ?, ?, ?, ?)';
    const [result] = await connection.execute(query, [name, category, Number(price), image_url || null, description || null]);
    await connection.end();

    console.log(`🟢 Produit "${name}" ajouté avec succès (ID: ${result.insertId}) !`);
    res.status(201).json({ id: result.insertId, name, category, price: Number(price), image_url, description });
  } catch (error) {
    console.error('🔴 Erreur SQL INSERT :', error.message);
    res.status(500).json({ message: 'Erreur SQL : ' + error.message });
  }
});

// 3. DELETE Produit (MySQL)
app.delete('/api/products/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const connection = await mysql.createConnection(mysqlConfig);
    const [result] = await connection.execute('DELETE FROM products WHERE id = ?', [id]);
    await connection.end();

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Article non trouvé.' });
    }

    console.log(`🔴 Article ID ${id} supprimé avec succès !`);
    res.json({ message: 'Article supprimé avec succès !' });
  } catch (error) {
    console.error('🔴 Erreur SQL DELETE :', error.message);
    res.status(500).json({ message: 'Erreur lors de la suppression.' });
  }
});

// 4. POST Commande (SQL Server)
app.post('/api/orders', async (req, res) => {
  const { customer_name, customer_phone, customer_address, product_name, price, quantity } = req.body;

  if (!customer_name || !customer_phone || !product_name || !price) {
    return res.status(400).json({ message: 'Champs obligatoires manquants pour la commande.' });
  }

  try {
    let pool = await mssql.connect(sqlServerConfig);
    await pool.request()
      .input('customer_name', mssql.VarChar, customer_name)
      .input('customer_phone', mssql.VarChar, customer_phone)
      .input('customer_address', mssql.VarChar, customer_address || '')
      .input('product_name', mssql.VarChar, product_name)
      .input('price', mssql.Decimal(10, 2), Number(price))
      .input('quantity', mssql.Int, Number(quantity) || 1)
      .query(`
        INSERT INTO orders (customer_name, customer_phone, customer_address, product_name, price, quantity)
        VALUES (@customer_name, @customer_phone, @customer_address, @product_name, @price, @quantity)
      `);

    console.log(`📦 Commande SQL Server enregistrée pour ${customer_name} !`);
    res.status(201).json({ message: 'Commande enregistrée avec succès !' });
  } catch (error) {
    console.error('🔴 Erreur SQL Server :', error.message);
    res.status(500).json({ message: 'Erreur SQL Server : ' + error.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Backend Express prêt sur http://localhost:${PORT}`);
});

// 5. GET Commandes (SQL Server)
app.get('/api/orders', async (req, res) => {
  try {
    let pool = await mssql.connect(sqlServerConfig);
    let result = await pool.request().query('SELECT * FROM orders ORDER BY id DESC');
    res.json(result.recordset);
  } catch (error) {
    console.error('🔴 Erreur GET Commandes SQL Server :', error.message);
    res.status(500).json({ message: 'Erreur lors de la récupération des commandes.' });
  }
});

// Route pour récupérer les commandes depuis SQL Server
app.get('/api/orders', async (req, res) => {
  try {
    let pool = await mssql.connect(sqlServerConfig);
    let result = await pool.request().query('SELECT * FROM orders ORDER BY id DESC');
    res.json(result.recordset);
  } catch (error) {
    console.error('🔴 Erreur GET Commandes SQL Server :', error.message);
    res.status(500).json({ message: 'Erreur SQL Server : ' + error.message });
  }
});

// 6. Mettre à jour le statut d'une commande (SQL Server)
app.put('/api/orders/:id/status', async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  try {
    let pool = await mssql.connect(sqlServerConfig);
    await pool.request()
      .input('id', mssql.Int, id)
      .input('status', mssql.VarChar, status || 'Terminé')
      .query('UPDATE orders SET status = @status WHERE id = @id');

    console.log(`✅ Commande #${id} mise à jour avec le statut: ${status}`);
    res.json({ message: 'Statut mis à jour avec succès !' });
  } catch (error) {
    console.error('🔴 Erreur UPDATE Order :', error.message);
    res.status(500).json({ message: 'Erreur lors de la mise à jour du statut.' });
  }
});

// 7. Supprimer une commande (SQL Server)
app.delete('/api/orders/:id', async (req, res) => {
  const { id } = req.params;

  try {
    let pool = await mssql.connect(sqlServerConfig);
    await pool.request()
      .input('id', mssql.Int, id)
      .query('DELETE FROM orders WHERE id = @id');

    console.log(`🗑️ Commande #${id} supprimée de SQL Server.`);
    res.json({ message: 'Commande supprimée avec succès !' });
  } catch (error) {
    console.error('🔴 Erreur DELETE Order :', error.message);
    res.status(500).json({ message: 'Erreur lors de la suppression de la commande.' });
  }
});

// Modifier un produit dans MySQL
app.put('/api/products/:id', (req, res) => {
  const { id } = req.params;
  const { name, category, price, image_url, description } = req.body;
  const sql = 'UPDATE products SET name = ?, category = ?, price = ?, image_url = ?, description = ? WHERE id = ?';
  
  // Utilisation de mysqlconfig.query
  mysqlconfig.query(sql, [name, category, price, image_url, description, id], (err, result) => {
    if (err) {
      console.error("🔴 Erreur UPDATE Produit :", err.message);
      return res.status(500).json({ message: "Erreur lors de la modification." });
    }
    res.json({ message: "Produit mis à jour avec succès !" });
  });
});

// Supprimer un produit dans MySQL
app.delete('/api/products/:id', (req, res) => {
  const { id } = req.params;
  const sql = 'DELETE FROM products WHERE id = ?';

  mysqlconfig.query(sql, [id], (err, result) => {
    if (err) {
      console.error("🔴 Erreur DELETE Produit :", err.message);
      return res.status(500).json({ message: "Erreur lors de la suppression." });
    }
    res.json({ message: "Produit supprimé avec succès !" });
  });
});