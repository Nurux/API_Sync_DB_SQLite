require('dotenv').config();

const Database = require('better-sqlite3');
const db = new Database(process.env.PATCH_DATABASE);

module.exports = { db }