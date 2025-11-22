// New Relic APM agent must be loaded first
if (process.env.NEW_RELIC_LICENSE_KEY) {
  require('newrelic');
}

const express = require('express');
const logger = require('./config/logger');
const { testConnection } = require('./config/database');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const apiRoutes = require('./routes/api');

// Expressアプリケーションの作成
const app = express();
const PORT = process.env.PORT || 3000;

// ミドルウェアの設定
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// リクエストロギングミドルウェア
app.use((req, res, next) => {
  logger.info('Incoming request', {
    method: req.method,
    path: req.path,
    query: req.query,
    ip: req.ip
  });
  next();
});

// ヘルスチェックエンドポイント
app.get('/health', async (req, res) => {
  try {
    const dbConnected = await testConnection();
    
    const health = {
      status: dbConnected ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      database: dbConnected ? 'connected' : 'disconnected'
    };

    const statusCode = dbConnected ? 200 : 503;
    res.status(statusCode).json(health);
  } catch (error) {
    logger.error('Health check failed', { error: error.message });
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error.message
    });
  }
});

// ルートエンドポイント
app.get('/', (req, res) => {
  res.json({
    message: 'New Relic PostgreSQL Monitoring Sample Application',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      normal_queries: {
        users: '/api/users',
        orders: '/api/orders',
        products: '/api/products'
      },
      problem_queries: {
        slow_query: '/api/problem/slow-query',
        n_plus_one: '/api/problem/n-plus-one',
        full_scan: '/api/problem/full-scan',
        heavy_join: '/api/problem/heavy-join',
        no_index: '/api/problem/no-index?order_id=1000'
      },
      wait_events: {
        lock: 'POST /api/wait-event/lock',
        long_transaction: 'POST /api/wait-event/long-transaction',
        deadlock: 'POST /api/wait-event/deadlock',
        concurrent: 'POST /api/wait-event/concurrent'
      }
    }
  });
});

// APIルートの登録
app.use('/api', apiRoutes);

// 404ハンドラー
app.use(notFoundHandler);

// エラーハンドリングミドルウェア
app.use(errorHandler);

// サーバー起動
const startServer = async () => {
  try {
    // データベース接続テスト
    logger.info('Testing database connection...');
    const dbConnected = await testConnection();
    
    if (!dbConnected) {
      logger.warn('Database connection failed, but starting server anyway');
    }

    // サーバー起動
    app.listen(PORT, () => {
      logger.info(`Server started successfully`, {
        port: PORT,
        environment: process.env.NODE_ENV || 'development',
        database: dbConnected ? 'connected' : 'disconnected'
      });
    });
  } catch (error) {
    logger.error('Failed to start server', {
      error: error.message,
      stack: error.stack
    });
    process.exit(1);
  }
};

// グレースフルシャットダウン
process.on('SIGTERM', () => {
  logger.info('SIGTERM signal received: closing HTTP server');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT signal received: closing HTTP server');
  process.exit(0);
});

// サーバー起動
startServer();

module.exports = app;
