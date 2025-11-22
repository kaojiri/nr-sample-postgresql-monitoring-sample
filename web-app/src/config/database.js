const { Pool } = require('pg');
const logger = require('./logger');

// データベース接続プールの設定
const pool = new Pool({
  host: process.env.DB_HOST || 'postgres-db',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'sampledb',
  user: process.env.DB_USER || 'appuser',
  password: process.env.DB_PASSWORD || 'apppassword',
  max: 20, // 最大接続数
  connectionTimeoutMillis: 5000, // 接続タイムアウト
  idleTimeoutMillis: 30000, // アイドルタイムアウト
  // New Relicとの連携のためにアプリケーション名を設定
  application_name: process.env.NEW_RELIC_APP_NAME || 'PostgreSQL-Monitoring-WebApp',
});

// プールエラーハンドリング
pool.on('error', (err, client) => {
  logger.error('Unexpected database error on idle client', {
    error: err.message,
    stack: err.stack
  });
});

// プール接続イベント
pool.on('connect', (client) => {
  logger.debug('New database client connected');
});

// プール削除イベント
pool.on('remove', (client) => {
  logger.debug('Database client removed from pool');
});

// データベース接続テスト関数
const testConnection = async () => {
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT NOW()');
    client.release();
    logger.info('Database connection successful', {
      timestamp: result.rows[0].now
    });
    return true;
  } catch (err) {
    logger.error('Database connection failed', {
      error: err.message,
      stack: err.stack
    });
    return false;
  }
};

module.exports = {
  pool,
  testConnection
};
