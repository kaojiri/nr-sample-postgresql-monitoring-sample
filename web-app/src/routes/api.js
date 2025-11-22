const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
const logger = require('../config/logger');

/**
 * GET /api/users
 * ユーザー一覧を取得する正常なエンドポイント
 */
router.get('/users', async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 100;
    const offset = parseInt(req.query.offset) || 0;

    logger.info('Fetching users', { limit, offset });

    const query = `
      SELECT id, username, email, created_at, updated_at
      FROM users
      ORDER BY id
      LIMIT $1 OFFSET $2
    `;

    const result = await pool.query(query, [limit, offset]);

    res.json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching users', {
      error: error.message,
      stack: error.stack
    });
    next(error);
  }
});

/**
 * GET /api/orders
 * 注文一覧を取得する正常なエンドポイント
 */
router.get('/orders', async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 100;
    const offset = parseInt(req.query.offset) || 0;

    logger.info('Fetching orders', { limit, offset });

    const query = `
      SELECT 
        o.id,
        o.user_id,
        o.total_amount,
        o.status,
        o.created_at,
        u.username,
        u.email
      FROM orders o
      INNER JOIN users u ON o.user_id = u.id
      ORDER BY o.created_at DESC
      LIMIT $1 OFFSET $2
    `;

    const result = await pool.query(query, [limit, offset]);

    res.json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching orders', {
      error: error.message,
      stack: error.stack
    });
    next(error);
  }
});

/**
 * GET /api/products
 * 商品一覧を取得する正常なエンドポイント
 */
router.get('/products', async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 100;
    const offset = parseInt(req.query.offset) || 0;

    logger.info('Fetching products', { limit, offset });

    const query = `
      SELECT id, name, description, price, stock, created_at
      FROM products
      ORDER BY id
      LIMIT $1 OFFSET $2
    `;

    const result = await pool.query(query, [limit, offset]);

    res.json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error fetching products', {
      error: error.message,
      stack: error.stack
    });
    next(error);
  }
});

/**
 * GET /api/problem/slow-query
 * 長時間実行クエリ - 大量のCROSS JOINで意図的に遅いクエリを実行
 * Requirements: 4.1
 */
router.get('/problem/slow-query', async (req, res, next) => {
  try {
    logger.warn('Executing intentionally slow query with CROSS JOIN');

    const query = `
      SELECT 
        o.id as order_id,
        o.total_amount,
        u.username,
        p.name as product_name,
        p.price
      FROM orders o
      CROSS JOIN users u
      CROSS JOIN products p
      WHERE o.created_at > NOW() - INTERVAL '1 year'
      LIMIT 100
    `;

    const startTime = Date.now();
    const result = await pool.query(query);
    const duration = Date.now() - startTime;

    logger.warn('Slow query completed', { duration, rowCount: result.rows.length });

    res.json({
      success: true,
      message: 'Slow query executed (CROSS JOIN)',
      duration_ms: duration,
      count: result.rows.length,
      data: result.rows.slice(0, 10) // 最初の10件のみ返す
    });
  } catch (error) {
    logger.error('Error executing slow query', {
      error: error.message,
      stack: error.stack
    });
    next(error);
  }
});

/**
 * GET /api/problem/n-plus-one
 * N+1クエリパターン - ループ内で個別にクエリを実行
 * Requirements: 4.2
 */
router.get('/problem/n-plus-one', async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    
    logger.warn('Executing N+1 query pattern', { limit });

    // 最初のクエリ: 注文を取得
    const ordersQuery = 'SELECT id, user_id, total_amount, status, created_at FROM orders LIMIT $1';
    const ordersResult = await pool.query(ordersQuery, [limit]);

    const orders = [];
    
    // N+1問題: 各注文に対して個別にユーザー情報を取得
    for (const order of ordersResult.rows) {
      const userQuery = 'SELECT id, username, email FROM users WHERE id = $1';
      const userResult = await pool.query(userQuery, [order.user_id]);
      
      orders.push({
        ...order,
        user: userResult.rows[0] || null
      });
    }

    logger.warn('N+1 query pattern completed', { 
      orderCount: orders.length,
      totalQueries: orders.length + 1 
    });

    res.json({
      success: true,
      message: 'N+1 query pattern executed',
      total_queries: orders.length + 1,
      count: orders.length,
      data: orders
    });
  } catch (error) {
    logger.error('Error executing N+1 query', {
      error: error.message,
      stack: error.stack
    });
    next(error);
  }
});

/**
 * GET /api/problem/full-scan
 * 全表スキャン - インデックスを使わずに大きなテーブルをスキャン
 * Requirements: 4.1
 */
router.get('/problem/full-scan', async (req, res, next) => {
  try {
    logger.warn('Executing full table scan query');

    // order_itemsテーブルは大きく、product_idにインデックスがない想定
    const query = `
      SELECT 
        oi.id,
        oi.order_id,
        oi.product_id,
        oi.quantity,
        oi.price,
        p.name as product_name
      FROM order_items oi
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE oi.price > 50.00
      ORDER BY oi.price DESC
      LIMIT 100
    `;

    const startTime = Date.now();
    const result = await pool.query(query);
    const duration = Date.now() - startTime;

    logger.warn('Full scan query completed', { duration, rowCount: result.rows.length });

    res.json({
      success: true,
      message: 'Full table scan executed',
      duration_ms: duration,
      count: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error executing full scan query', {
      error: error.message,
      stack: error.stack
    });
    next(error);
  }
});

/**
 * GET /api/problem/heavy-join
 * 大量のJOIN - 複数のテーブルを結合する重いクエリ
 * Requirements: 4.1
 */
router.get('/problem/heavy-join', async (req, res, next) => {
  try {
    logger.warn('Executing heavy JOIN query');

    const query = `
      SELECT 
        o.id as order_id,
        o.total_amount,
        o.status,
        o.created_at as order_date,
        u.id as user_id,
        u.username,
        u.email,
        oi.id as order_item_id,
        oi.quantity,
        oi.price as item_price,
        p.id as product_id,
        p.name as product_name,
        p.description,
        p.price as product_price,
        p.stock
      FROM orders o
      INNER JOIN users u ON o.user_id = u.id
      INNER JOIN order_items oi ON o.id = oi.order_id
      INNER JOIN products p ON oi.product_id = p.id
      WHERE o.created_at > NOW() - INTERVAL '6 months'
      ORDER BY o.created_at DESC
      LIMIT 500
    `;

    const startTime = Date.now();
    const result = await pool.query(query);
    const duration = Date.now() - startTime;

    logger.warn('Heavy JOIN query completed', { duration, rowCount: result.rows.length });

    res.json({
      success: true,
      message: 'Heavy JOIN query executed',
      duration_ms: duration,
      count: result.rows.length,
      data: result.rows.slice(0, 20) // 最初の20件のみ返す
    });
  } catch (error) {
    logger.error('Error executing heavy JOIN query', {
      error: error.message,
      stack: error.stack
    });
    next(error);
  }
});

/**
 * GET /api/problem/no-index
 * インデックス未使用クエリ - order_items.order_idにインデックスがない想定
 * Requirements: 4.4
 */
router.get('/problem/no-index', async (req, res, next) => {
  try {
    const orderId = parseInt(req.query.order_id) || 1000;
    
    logger.warn('Executing query without index', { orderId });

    // order_items.order_idにはインデックスがないため、全表スキャンが発生
    const query = `
      SELECT 
        oi.id,
        oi.order_id,
        oi.product_id,
        oi.quantity,
        oi.price
      FROM order_items oi
      WHERE oi.order_id = $1
    `;

    const startTime = Date.now();
    const result = await pool.query(query, [orderId]);
    const duration = Date.now() - startTime;

    logger.warn('No-index query completed', { duration, rowCount: result.rows.length });

    res.json({
      success: true,
      message: 'Query without index executed (order_items.order_id has no index)',
      duration_ms: duration,
      order_id: orderId,
      count: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    logger.error('Error executing no-index query', {
      error: error.message,
      stack: error.stack
    });
    next(error);
  }
});

/**
 * POST /api/wait-event/lock
 * 行レベルロック待機イベントを発生させる
 * Requirements: 5.1
 */
router.post('/wait-event/lock', async (req, res, next) => {
  const client1 = await pool.connect();
  const client2 = await pool.connect();

  try {
    const userId = parseInt(req.body.user_id) || 1;
    const lockDuration = parseInt(req.body.duration) || 5000; // デフォルト5秒

    logger.warn('Starting row-level lock wait event', { userId, lockDuration });

    // トランザクション1: 行をロック
    await client1.query('BEGIN');
    await client1.query('SELECT * FROM users WHERE id = $1 FOR UPDATE', [userId]);
    logger.info('Client 1: Row locked', { userId });

    // トランザクション2: 同じ行をロックしようとして待機
    const lockPromise = (async () => {
      try {
        await client2.query('BEGIN');
        logger.info('Client 2: Attempting to lock same row', { userId });
        const startTime = Date.now();
        await client2.query('SELECT * FROM users WHERE id = $1 FOR UPDATE', [userId]);
        const waitTime = Date.now() - startTime;
        logger.info('Client 2: Lock acquired after waiting', { userId, waitTime });
        await client2.query('COMMIT');
        return waitTime;
      } catch (error) {
        await client2.query('ROLLBACK');
        throw error;
      }
    })();

    // 指定時間待機してからロックを解放
    await new Promise(resolve => setTimeout(resolve, lockDuration));
    await client1.query('COMMIT');
    logger.info('Client 1: Lock released', { userId });

    // トランザクション2の完了を待つ
    const waitTime = await lockPromise;

    res.json({
      success: true,
      message: 'Row-level lock wait event completed',
      user_id: userId,
      lock_duration_ms: lockDuration,
      wait_time_ms: waitTime
    });
  } catch (error) {
    await client1.query('ROLLBACK').catch(() => {});
    await client2.query('ROLLBACK').catch(() => {});
    logger.error('Error in lock wait event', {
      error: error.message,
      stack: error.stack
    });
    next(error);
  } finally {
    client1.release();
    client2.release();
  }
});

/**
 * POST /api/wait-event/long-transaction
 * 長時間トランザクションを実行して他のクエリをブロック
 * Requirements: 5.2
 */
router.post('/wait-event/long-transaction', async (req, res, next) => {
  const client = await pool.connect();

  try {
    const duration = parseInt(req.body.duration) || 10000; // デフォルト10秒
    const userId = parseInt(req.body.user_id) || 1;

    logger.warn('Starting long transaction', { duration, userId });

    await client.query('BEGIN');
    
    // 行をロック
    await client.query('SELECT * FROM users WHERE id = $1 FOR UPDATE', [userId]);
    logger.info('Long transaction: Row locked', { userId });

    // 複数のクエリを実行
    await client.query('SELECT COUNT(*) FROM orders WHERE user_id = $1', [userId]);
    await client.query('SELECT COUNT(*) FROM order_items');
    
    // 指定時間待機（トランザクションを保持）
    await new Promise(resolve => setTimeout(resolve, duration));

    // ダミーの更新
    await client.query('UPDATE users SET updated_at = NOW() WHERE id = $1', [userId]);

    await client.query('COMMIT');
    logger.info('Long transaction completed', { duration });

    res.json({
      success: true,
      message: 'Long transaction completed',
      user_id: userId,
      duration_ms: duration
    });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    logger.error('Error in long transaction', {
      error: error.message,
      stack: error.stack
    });
    next(error);
  } finally {
    client.release();
  }
});

/**
 * POST /api/wait-event/deadlock
 * デッドロックを発生させる
 * Requirements: 5.1
 */
router.post('/wait-event/deadlock', async (req, res, next) => {
  const client1 = await pool.connect();
  const client2 = await pool.connect();

  try {
    const userId1 = parseInt(req.body.user_id_1) || 1;
    const userId2 = parseInt(req.body.user_id_2) || 2;

    logger.warn('Attempting to create deadlock', { userId1, userId2 });

    // トランザクション1を開始
    await client1.query('BEGIN');
    await client1.query('SELECT * FROM users WHERE id = $1 FOR UPDATE', [userId1]);
    logger.info('Client 1: Locked user', { userId: userId1 });

    // トランザクション2を開始
    await client2.query('BEGIN');
    await client2.query('SELECT * FROM users WHERE id = $1 FOR UPDATE', [userId2]);
    logger.info('Client 2: Locked user', { userId: userId2 });

    // 少し待機
    await new Promise(resolve => setTimeout(resolve, 100));

    // デッドロックを発生させる
    const deadlockPromise1 = client1.query('SELECT * FROM users WHERE id = $1 FOR UPDATE', [userId2]);
    const deadlockPromise2 = client2.query('SELECT * FROM users WHERE id = $1 FOR UPDATE', [userId1]);

    try {
      await Promise.all([deadlockPromise1, deadlockPromise2]);
      await client1.query('COMMIT');
      await client2.query('COMMIT');
      
      res.json({
        success: true,
        message: 'Deadlock scenario executed (no deadlock occurred)',
        user_id_1: userId1,
        user_id_2: userId2
      });
    } catch (deadlockError) {
      // デッドロックが検出された
      await client1.query('ROLLBACK').catch(() => {});
      await client2.query('ROLLBACK').catch(() => {});
      
      logger.warn('Deadlock detected as expected', {
        error: deadlockError.message
      });

      res.json({
        success: true,
        message: 'Deadlock detected and handled',
        user_id_1: userId1,
        user_id_2: userId2,
        deadlock_error: deadlockError.message
      });
    }
  } catch (error) {
    await client1.query('ROLLBACK').catch(() => {});
    await client2.query('ROLLBACK').catch(() => {});
    logger.error('Error in deadlock scenario', {
      error: error.message,
      stack: error.stack
    });
    next(error);
  } finally {
    client1.release();
    client2.release();
  }
});

/**
 * POST /api/wait-event/concurrent
 * 同時接続による競合を発生させる
 * Requirements: 5.3
 */
router.post('/wait-event/concurrent', async (req, res, next) => {
  try {
    const concurrency = parseInt(req.body.concurrency) || 10;
    const userId = parseInt(req.body.user_id) || 1;

    logger.warn('Starting concurrent access scenario', { concurrency, userId });

    const startTime = Date.now();
    const promises = [];

    // 複数の同時接続を作成
    for (let i = 0; i < concurrency; i++) {
      const promise = (async (index) => {
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          
          // 同じ行を更新しようとする
          const result = await client.query(
            'UPDATE users SET updated_at = NOW() WHERE id = $1 RETURNING id, username',
            [userId]
          );
          
          // 少し処理を遅延
          await new Promise(resolve => setTimeout(resolve, 100));
          
          await client.query('COMMIT');
          
          return {
            index,
            success: true,
            user: result.rows[0]
          };
        } catch (error) {
          await client.query('ROLLBACK').catch(() => {});
          return {
            index,
            success: false,
            error: error.message
          };
        } finally {
          client.release();
        }
      })(i);

      promises.push(promise);
    }

    // すべての同時接続の完了を待つ
    const results = await Promise.all(promises);
    const duration = Date.now() - startTime;

    const successCount = results.filter(r => r.success).length;
    const failureCount = results.filter(r => !r.success).length;

    logger.info('Concurrent access completed', {
      duration,
      concurrency,
      successCount,
      failureCount
    });

    res.json({
      success: true,
      message: 'Concurrent access scenario completed',
      user_id: userId,
      concurrency,
      duration_ms: duration,
      success_count: successCount,
      failure_count: failureCount,
      results: results
    });
  } catch (error) {
    logger.error('Error in concurrent access scenario', {
      error: error.message,
      stack: error.stack
    });
    next(error);
  }
});

module.exports = router;
