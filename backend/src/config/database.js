import mysql from "mysql2/promise";

export function poolOptions(database) {
  return {
    host: database.host,
    port: database.port,
    user: database.user,
    password: database.password,
    database: database.name,
    waitForConnections: true,
    connectionLimit: database.connectionLimit,
    queueLimit: 0,
    connectTimeout: database.connectTimeout,
    enableKeepAlive: true,
    timezone: "Z",
    decimalNumbers: false,
dateStrings: true,
    multipleStatements: false,
  };
}

export function createDatabasePool(database, driver = mysql) {
  return driver.createPool(poolOptions(database));
}

export async function checkDatabase(pool) {
  await pool.execute("SELECT 1 AS ready");
  return true;
}

