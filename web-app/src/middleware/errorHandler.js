const logger = require('../config/logger');

// エラーハンドリングミドルウェア
const errorHandler = (err, req, res, next) => {
  // エラーログを記録
  logger.error('API Error', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    query: req.query,
    body: req.body,
    ip: req.ip
  });

  // ステータスコードの決定
  const statusCode = err.statusCode || err.status || 500;

  // エラーレスポンスの送信
  res.status(statusCode).json({
    error: {
      message: err.message || 'Internal Server Error',
      path: req.path,
      method: req.method,
      timestamp: new Date().toISOString()
    }
  });
};

// 404エラーハンドラー
const notFoundHandler = (req, res, next) => {
  const error = new Error(`Not Found - ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
};

module.exports = {
  errorHandler,
  notFoundHandler
};
