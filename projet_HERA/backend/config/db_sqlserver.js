const sql = require('mssql');
require('dotenv').config();

// Configuration dynamique issue du fichier .env
const configSQLServer = {
    user: process.env.SQLSERVER_USER,
    password: process.env.SQLSERVER_PASSWORD,
    server: process.env.SQLSERVER_SERVER || 'localhost\\SQLEXPRESS',
    database: process.env.SQLSERVER_DATABASE || 'hera_orders_db',
    port: parseInt(process.env.SQLSERVER_PORT, 10) || 1433,
    options: {
        encrypt: false,             // 'true' uniquement pour Azure SQL
        trustServerCertificate: true // Requis pour le développement local
    }
};

// Création du pool de connexions
const poolPromise = new sql.ConnectionPool(configSQLServer)
    .connect()
    .then(pool => {
        console.log('✅ Connecté à la base SQL Server (Hera Commandes & Stock)');
        return pool;
    })
    .catch(err => {
        console.error('❌ Erreur de connexion SQL Server :', err.message);
    });

module.exports = {
    sql,
    poolPromise
};