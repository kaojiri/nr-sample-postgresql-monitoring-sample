# Design Document

## Overview

本システムは、New Relic On Host Integration (PostgreSQL)のクエリモニタリング機能を検証するための完全なDocker Compose環境です。3つの主要コンポーネント（PostgreSQL 15データベース、Node.js Webアプリケーション、New Relic Infrastructure Agent）で構成され、意図的に問題のあるクエリや待機イベントを発生させることで、New Relicの監視機能を実証します。

### Technology Stack

- **Database**: PostgreSQL 15 (公式Dockerイメージ)
- **Web Application**: Node.js + Express.js + pg (PostgreSQLクライアント)
- **Monitoring**: New Relic Infrastructure Agent with PostgreSQL On Host Integration
- **Container Orchestration**: Docker Compose
- **PostgreSQL Extensions**: pg_stat_statements, pg_stat_monitor, pg_wait_sampling

## Architecture

### System Components

```mermaid
graph TB
    User[開発者] -->|HTTP Request| WebApp[Web Application<br/>Node.js + Express]
    WebApp -->|SQL Queries| PG[PostgreSQL 15<br/>Database]
    NR[New Relic Agent<br/>Infrastructure + Integration] -->|Monitor| PG
    NR -->|Send Metrics| Cloud[New Relic Cloud]
    
    subgraph Docker Compose Environment
        WebApp
        PG
        NR
    end
```

### Container Architecture

1. **postgres-db**: PostgreSQL 15データベースコンテナ
   - 初期化スクリプトでサンプルデータとテーブルを作成
   - 3つの拡張機能を有効化
   - 監視用ユーザーとパーミッションを設定

2. **web-app**: Node.js Webアプリケーションコンテナ
   - Express.jsでRESTful APIを提供
   - 正常なクエリと問題のあるクエリのエンドポイント
   - 待機イベントを発生させるエンドポイント

3. **newrelic-agent**: New Relic Infrastructure Agentコンテナ
   - PostgreSQL On Host Integrationを設定
   - クエリモニタリングを有効化
   - メトリクスとクエリデータをNew Relicに送信

### Network Architecture

- すべてのコンテナは同一のDockerネットワーク上に配置
- コンテナ間通信はコンテナ名で名前解決
- Webアプリケーションのみホストマシンにポート公開（3000番）

## Components and Interfaces

### 1. PostgreSQL Database Component

**責任**:
- データの永続化
- クエリの実行とパフォーマンス統計の収集
- 拡張機能による監視データの提供

**インターフェース**:
- ポート: 5432 (内部ネットワークのみ)
- プロトコル: PostgreSQL wire protocol
- 認証: ユーザー名/パスワード

**設定**:
```yaml
Environment Variables:
  - POSTGRES_DB: sampledb
  - POSTGRES_USER: appuser
  - POSTGRES_PASSWORD: apppassword
  
PostgreSQL Configuration:
  - shared_preload_libraries: 'pg_stat_statements,pg_stat_monitor,pg_wait_sampling'
  - pg_stat_statements.track: all
  - pg_stat_statements.max: 10000
  - pg_stat_statements.save: on
  - pg_wait_sampling.history_size: 5000
  - pg_wait_sampling.history_period: 10
  - log_statement: all
  - log_min_duration_statement: 0
```

**初期化スクリプト**:
- データベースとスキーマの作成
- サンプルテーブル（users, orders, products）の作成
- 大量のサンプルデータの挿入
- 拡張機能の有効化
- New Relic監視ユーザーの作成

### 2. Web Application Component

**責任**:
- HTTPエンドポイントの提供
- データベースへのクエリ実行
- 問題のあるクエリパターンの実装
- 待機イベントの発生

**技術スタック**:
- Node.js (LTS版)
- Express.js (Webフレームワーク)
- pg (PostgreSQLクライアント)
- winston (ロギング)

**APIエンドポイント**:

1. `GET /health` - ヘルスチェック
2. `GET /api/users` - 正常なクエリ（ユーザー一覧取得）
3. `GET /api/problem/slow-query` - 長時間実行クエリ
4. `GET /api/problem/n-plus-one` - N+1クエリパターン
5. `GET /api/problem/full-scan` - 全表スキャン
6. `GET /api/problem/heavy-join` - 大量のJOIN
7. `POST /api/wait-event/lock` - 行レベルロック待機
8. `POST /api/wait-event/long-transaction` - 長時間トランザクション
9. `POST /api/wait-event/deadlock` - デッドロック発生

**データベース接続**:
```javascript
Pool Configuration:
  - host: postgres-db
  - port: 5432
  - database: sampledb
  - user: appuser
  - password: apppassword
  - max: 20 (最大接続数)
```

### 3. New Relic Agent Component

**責任**:
- PostgreSQLメトリクスの収集
- クエリパフォーマンスデータの収集
- データのNew Relicへの送信

**設定ファイル**:

1. `newrelic-infra.yml` - Infrastructure Agent設定
```yaml
license_key: ${NEW_RELIC_LICENSE_KEY}
display_name: postgres-monitoring-sample
```

2. `postgresql-config.yml` - PostgreSQL Integration設定
```yaml
integrations:
  - name: nri-postgresql
    env:
      HOSTNAME: postgres-db
      PORT: 5432
      USERNAME: newrelic
      PASSWORD: ${NR_MONITOR_PASSWORD}
      DATABASE: sampledb
      ENABLE_QUERY_MONITORING: 'true'
      COLLECTION_LIST: ALL
```

## Data Models

### Database Schema

```sql
-- Users Table
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Products Table
CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    stock INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Orders Table
CREATE TABLE orders (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id),
    total_amount DECIMAL(10, 2) NOT NULL,
    status VARCHAR(50) DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Order Items Table
CREATE TABLE order_items (
    id SERIAL PRIMARY KEY,
    order_id INT REFERENCES orders(id),
    product_id INT REFERENCES products(id),
    quantity INT NOT NULL,
    price DECIMAL(10, 2) NOT NULL
);

-- Indexes (一部意図的に欠落)
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_orders_user_id ON orders(user_id);
-- order_items.order_id にはインデックスなし（意図的）
```

### Sample Data Volume

- Users: 10,000レコード
- Products: 1,000レコード
- Orders: 50,000レコード
- Order Items: 150,000レコード

大量のデータにより、問題のあるクエリが明確にパフォーマンス問題を引き起こします。

## Correctness Properties


*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

このシステムの性質上、ほとんどの要件は具体的な設定や実装の例であり、普遍的なプロパティよりも統合テストや例ベースのテストが適しています。以下は、テスト可能な主要な動作を示します。

### Example-Based Tests

以下の受け入れ基準は、具体的な例としてテストされます：

**Environment Setup (Requirements 1.1-1.4, 7.1-7.4)**
- Docker Composeで3つのコンテナが起動すること
- コンテナ間のネットワーク接続が確立されること
- 環境変数が正しく読み込まれること
- クリーンアップが正常に動作すること

**Database Configuration (Requirements 2.1-2.5)**
- PostgreSQL 15が起動すること
- サンプルデータベースとテーブルが作成されること
- ログ設定が有効化されること
- 3つの拡張機能（pg_stat_statements、pg_stat_monitor、pg_wait_sampling）がインストールされること
- 監視ユーザーが作成され、適切な権限を持つこと

**Web Application (Requirements 3.1-3.4)**
- データベース接続が確立されること
- APIエンドポイントが応答すること
- 正常なクエリと問題のあるクエリの両方が実行できること
- エラーがログに記録されること

**Problem Queries (Requirements 4.1-4.4)**
- 長時間実行クエリのエンドポイントが動作すること
- N+1クエリパターンのエンドポイントが動作すること
- デッドロックを発生させるエンドポイントが動作すること
- インデックス未使用クエリのエンドポイントが動作すること

**Wait Events (Requirements 5.1-5.3)**
- 行レベルロックのエンドポイントが動作すること
- 長時間トランザクションのエンドポイントが動作すること
- 同時接続による競合のエンドポイントが動作すること

**New Relic Integration (Requirements 6.1-6.4)**
- New Relic Agentコンテナが起動すること
- PostgreSQL Integrationが設定されること
- ENABLE_QUERY_MONITORINGがtrueに設定されること
- PostgreSQLへの接続が確立されること

**Load Testing Script (Requirements 9.1-9.5)**
- 負荷テストスクリプトが問題のあるクエリエンドポイントを呼び出すこと
- 設定可能な回数と間隔で実行されること
- 実行状況がコンソールに出力されること
- エラー時も実行を継続すること

### Non-Testable Requirements

以下の要件は自動テストが困難です：

- **Requirement 6.5**: New Relicへのデータ送信は、New Relicのダッシュボードで手動確認が必要
- **Requirements 8.1-8.5**: READMEドキュメントの品質は、人間によるレビューが必要

## Error Handling

### Database Connection Errors

**戦略**: リトライロジックとタイムアウト設定

```javascript
const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  max: 20,
  connectionTimeoutMillis: 5000,
  idleTimeoutMillis: 30000,
});

pool.on('error', (err) => {
  logger.error('Unexpected database error', err);
});
```

### API Error Handling

**戦略**: Express.jsのエラーミドルウェアで統一的に処理

```javascript
app.use((err, req, res, next) => {
  logger.error('API Error', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
  });
  
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
    path: req.path,
  });
});
```

### New Relic Agent Errors

**戦略**: ログ出力とヘルスチェック

- エージェントのログレベルをINFOに設定
- 接続エラーはログに記録
- PostgreSQL接続の失敗時は自動リトライ

## Testing Strategy

### Unit Testing

このプロジェクトは主にインフラストラクチャとインテグレーションに焦点を当てているため、ユニットテストは最小限です。

**対象**:
- データベース接続プールの設定
- APIルートハンドラーのロジック
- エラーハンドリング関数

**フレームワーク**: Jest

### Integration Testing

**対象**:
- Docker Compose環境全体の起動と停止
- コンテナ間の接続
- APIエンドポイントの動作確認
- データベースの初期化確認
- New Relic Agentの設定確認

**アプローチ**:
1. Docker Composeで環境を起動
2. ヘルスチェックエンドポイントで各コンポーネントの準備完了を確認
3. 各APIエンドポイントを呼び出してレスポンスを検証
4. データベースに直接接続して、拡張機能とデータを確認
5. New Relic Agentのログを確認して、接続とデータ送信を検証

**ツール**:
- Docker Compose
- curl または axios (HTTPリクエスト)
- psql または pg (PostgreSQL接続)
- シェルスクリプト

### Manual Testing

**New Relicダッシュボードでの確認**:
1. Infrastructure > Hosts でホストが表示されること
2. Infrastructure > Third-party services > PostgreSQL でメトリクスが表示されること
3. Query Performance でクエリ統計が表示されること
4. 問題のあるクエリが検知されること
5. 待機イベントが記録されること

### Property-Based Testing

このプロジェクトの性質上、プロパティベーステストは適用しません。すべての要件は具体的な設定や実装の例であり、ランダムな入力に対する普遍的なプロパティではありません。

## Implementation Notes

### PostgreSQL Extensions Installation

pg_stat_monitorとpg_wait_samplingは標準のPostgreSQLイメージに含まれていない可能性があるため、カスタムDockerイメージを作成する必要があります。

```dockerfile
FROM postgres:15

# Install build dependencies
RUN apt-get update && apt-get install -y \
    postgresql-server-dev-15 \
    build-essential \
    git \
    && rm -rf /var/lib/apt/lists/*

# Install pg_stat_monitor
RUN git clone https://github.com/percona/pg_stat_monitor.git \
    && cd pg_stat_monitor \
    && make USE_PGXS=1 \
    && make USE_PGXS=1 install

# Install pg_wait_sampling
RUN git clone https://github.com/postgrespro/pg_wait_sampling.git \
    && cd pg_wait_sampling \
    && make USE_PGXS=1 \
    && make USE_PGXS=1 install
```

### New Relic Agent Configuration

New Relic Infrastructure Agentは、公式のDockerイメージを使用します。設定ファイルはボリュームマウントで提供します。

```yaml
services:
  newrelic-agent:
    image: newrelic/infrastructure:latest
    volumes:
      - ./newrelic/newrelic-infra.yml:/etc/newrelic-infra.yml
      - ./newrelic/integrations.d:/etc/newrelic-infra/integrations.d
    environment:
      - NRIA_LICENSE_KEY=${NEW_RELIC_LICENSE_KEY}
    depends_on:
      - postgres-db
```

### Problem Query Examples

**長時間実行クエリ**:
```sql
SELECT o.*, u.*, p.*
FROM orders o
CROSS JOIN users u
CROSS JOIN products p
WHERE o.created_at > NOW() - INTERVAL '1 year';
```

**N+1クエリパターン**:
```javascript
// 悪い例: N+1クエリ
const orders = await pool.query('SELECT * FROM orders LIMIT 100');
for (const order of orders.rows) {
  const user = await pool.query('SELECT * FROM users WHERE id = $1', [order.user_id]);
  // ...
}
```

**インデックス未使用クエリ**:
```sql
-- order_items.order_id にはインデックスがない
SELECT * FROM order_items WHERE order_id = 12345;
```

### Wait Event Examples

**行レベルロック**:
```javascript
// トランザクション1: ロックを取得
await client.query('BEGIN');
await client.query('SELECT * FROM users WHERE id = 1 FOR UPDATE');
// 長時間保持
await sleep(10000);
await client.query('COMMIT');

// トランザクション2: 同じ行をロックしようとして待機
await client2.query('BEGIN');
await client2.query('SELECT * FROM users WHERE id = 1 FOR UPDATE'); // ブロックされる
await client2.query('COMMIT');
```

## Deployment

### Prerequisites

- Docker 20.10以上
- Docker Compose 2.0以上
- New Relicアカウントとライセンスキー

### Environment Variables

`.env`ファイルに以下の変数を設定：

```env
# New Relic
NEW_RELIC_LICENSE_KEY=your_license_key_here

# PostgreSQL
POSTGRES_DB=sampledb
POSTGRES_USER=appuser
POSTGRES_PASSWORD=apppassword
NR_MONITOR_USER=newrelic
NR_MONITOR_PASSWORD=monitor_password

# Web Application
WEB_APP_PORT=3000
```

### Startup Sequence

1. 環境変数の設定
2. Docker Composeで起動: `docker compose up -d`
3. ヘルスチェック: `curl http://localhost:3000/health`
4. 問題のあるクエリを実行: `curl http://localhost:3000/api/problem/slow-query`
5. New Relicダッシュボードで確認

### Monitoring

- Webアプリケーションログ: `docker compose logs -f web-app`
- PostgreSQLログ: `docker compose logs -f postgres-db`
- New Relicエージェントログ: `docker compose logs -f newrelic-agent`

## Security Considerations

### Database Security

- 本番環境では強力なパスワードを使用
- 監視ユーザーは読み取り専用権限のみ
- データベースポートはホストに公開しない

### Secrets Management

- `.env`ファイルは`.gitignore`に追加
- `.env.example`をテンプレートとして提供
- 本番環境ではシークレット管理サービスを使用

### Network Security

- コンテナ間通信は内部ネットワークのみ
- Webアプリケーションのみ外部に公開
- ファイアウォールルールの設定を推奨

## Performance Considerations

### Database Performance

- サンプルデータの量は調整可能
- 問題のあるクエリは意図的に遅い
- 本番環境では適切なインデックスを設定

### Monitoring Overhead

- New Relic Agentのメトリクス収集間隔は設定可能
- クエリモニタリングはオーバーヘッドがあるため、本番環境では慎重に使用
- pg_stat_statementsのmax_statementsを適切に設定

## Load Testing Script

### Purpose

New RelicのQuery detailsに継続的にデータを送信するため、問題のあるクエリを自動的に繰り返し実行するスクリプトを提供します。

### Implementation

**スクリプト名**: `load-test.sh`

**機能**:
1. 複数の問題のあるクエリエンドポイントを順次呼び出し
2. 設定可能な実行回数（デフォルト: 100回）
3. 設定可能な待機時間（デフォルト: 2秒）
4. 実行状況の表示（進捗、成功/失敗カウント）
5. エラー時も実行を継続

**対象エンドポイント**:
- `/api/problem/slow-query` - 長時間実行クエリ
- `/api/problem/n-plus-one` - N+1クエリパターン
- `/api/problem/full-scan` - 全表スキャン
- `/api/problem/heavy-join` - 大量のJOIN
- `/api/problem/no-index` - インデックス未使用クエリ

**使用例**:
```bash
# デフォルト設定で実行（100回、2秒間隔）
./load-test.sh

# カスタム設定で実行
./load-test.sh 50 5  # 50回、5秒間隔
```

**出力例**:
```
Starting load test...
Iterations: 100, Delay: 2 seconds
Target: http://localhost:3000

[1/100] Testing slow-query... ✓ (1234ms)
[1/100] Testing n-plus-one... ✓ (567ms)
[1/100] Testing full-scan... ✓ (890ms)
[1/100] Testing heavy-join... ✓ (2345ms)
[1/100] Testing no-index... ✓ (456ms)

Progress: 1/100 | Success: 5 | Failed: 0
...
```

## Future Enhancements

- Grafanaダッシュボードの追加
- Prometheusエクスポーターの統合
- より多様な問題クエリパターンの追加
- 並列実行による負荷テストの強化
- CI/CDパイプラインの追加
