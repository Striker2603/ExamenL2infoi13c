const mysql = require('mysql2/promise');
require('dotenv').config();

// Configuration du pool de connexions MySQL
const poolMySQL = mysql.createPool({
    host: process.env.MYSQL_HOST || 'localhost',
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'hera_majunga_db',
    port: process.env.MYSQL_PORT || 3306,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Test rapide de la connexion
poolMySQL.getConnection()
    .then(connection => {
        console.log('✅ Connecté à la base MySQL (Hera Catalogue & Clients)');
        connection.release();
    })
    .catch(err => {
        console.error('❌ Erreur de connexion MySQL :', err.message);
    });

module.exports = poolMySQL;