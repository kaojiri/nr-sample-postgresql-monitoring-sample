# New Relic PostgreSQL モニタリング サンプル環境

このプロジェクトは、New Relic On Host Integration (PostgreSQL)のクエリモニタリング機能を検証するための完全なDocker Compose環境です。意図的に問題のあるクエリや待機イベントを発生させることで、New Relicの監視機能を実証します。

## 目次

- [前提条件](#前提条件)
- [セットアップ手順](#セットアップ手順)
- [APIエンドポイント](#apiエンドポイント)
- [New Relicでの確認方法](#new-relicでの確認方法)
- [トラブルシューティング](#トラブルシューティング)

## 前提条件

このプロジェクトを実行するには、以下が必要です：

### 必須要件

- **Docker**: バージョン20.10以上
  - インストール方法: [Docker公式サイト](https://docs.docker.com/get-docker/)
- **Docker Compose**: バージョン2.0以上
  - Docker Desktopに含まれています
- **New Relicアカウント**: 無料アカウントで利用可能
  - サインアップ: [New Relic](https://newrelic.com/signup)
- **New Relic License Key**: アカウント作成後に取得
  - 取得方法: New Relic UI > Account Settings > API Keys

### 推奨環境

- メモリ: 4GB以上の空きメモリ
- ディスク: 2GB以上の空きディスク容量
- OS: macOS、Linux、またはWindows (WSL2推奨)

## セットアップ手順

### 1. リポジトリのクローン

```bash
git clone <repository-url>
cd <project-directory>
```

### 2. 環境変数の設定

`.env.example`ファイルをコピーして`.env`ファイルを作成します：

```bash
cp .env.example .env
```

`.env`ファイルを編集して、New Relic License Keyを設定します：

```env
# New Relic設定
NEW_RELIC_LICENSE_KEY=your_actual_license_key_here

# PostgreSQL設定（デフォルトのまま使用可能）
POSTGRES_DB=sampledb
POSTGRES_USER=appuser
POSTGRES_PASSWORD=apppassword
NR_MONITOR_USER=newrelic
NR_MONITOR_PASSWORD=monitor_password

# Webアプリケーション設定
WEB_APP_PORT=3000
```

### 3. Docker Composeで環境を起動

すべてのコンテナをバックグラウンドで起動します：

```bash
docker compose up -d
```

起動には数分かかる場合があります。以下のコマンドでログを確認できます：

```bash
docker compose logs -f
```

### 4. 環境の確認

ヘルスチェックエンドポイントで環境が正常に起動したことを確認します：

```bash
curl http://localhost:3000/health
```

正常な場合、以下のようなレスポンスが返ります：

```json
{
  "status": "ok",
  "database": "connected",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### 5. 環境の停止

環境を停止する場合：

```bash
docker compose down
```

データベースのデータも削除する場合：

```bash
docker compose down -v
```

## APIエンドポイント

Webアプリケーションは`http://localhost:3000`でアクセス可能です。

### ヘルスチェック

```bash
# ヘルスチェック
curl http://localhost:3000/health
```

### 正常なクエリ

これらのエンドポイントは、適切に最適化されたクエリを実行します：

```bash
# ユーザー一覧取得
curl http://localhost:3000/api/users

# 注文一覧取得
curl http://localhost:3000/api/orders

# 商品一覧取得
curl http://localhost:3000/api/products
```

### 問題のあるクエリ

これらのエンドポイントは、意図的にパフォーマンス問題を引き起こします：

```bash
# 長時間実行クエリ（大量のJOINとデータ処理）
curl http://localhost:3000/api/problem/slow-query

# N+1クエリパターン
curl http://localhost:3000/api/problem/n-plus-one

# 全表スキャン
curl http://localhost:3000/api/problem/full-scan

# 大量のJOIN
curl http://localhost:3000/api/problem/heavy-join

# インデックス未使用クエリ
curl http://localhost:3000/api/problem/no-index
```

### 待機イベント発生

これらのエンドポイントは、データベースの待機イベントを発生させます：

```bash
# 行レベルロック待機
curl -X POST http://localhost:3000/api/wait-event/lock

# 長時間トランザクション
curl -X POST http://localhost:3000/api/wait-event/long-transaction

# デッドロック発生
curl -X POST http://localhost:3000/api/wait-event/deadlock

# 同時接続競合
curl -X POST http://localhost:3000/api/wait-event/concurrent
```

### 使用例

問題のあるクエリを実行して、New Relicで監視する例：

```bash
# 1. 長時間実行クエリを実行
curl http://localhost:3000/api/problem/slow-query

# 2. N+1クエリを実行
curl http://localhost:3000/api/problem/n-plus-one

# 3. 待機イベントを発生させる
curl -X POST http://localhost:3000/api/wait-event/lock

# 4. New Relicダッシュボードで確認（次のセクション参照）
```

## 負荷テストスクリプト

New RelicのQuery detailsに継続的にデータを送信するため、問題のあるクエリを自動的に繰り返し実行する負荷テストスクリプトを提供しています。

### 使用方法

```bash
# デフォルト設定で実行（100回、2秒間隔）
./load-test.sh

# カスタム設定で実行
./load-test.sh 50        # 50回実行、2秒間隔
./load-test.sh 50 5      # 50回実行、5秒間隔

# ヘルプを表示
./load-test.sh --help
```

### 対象エンドポイント

負荷テストスクリプトは以下のエンドポイントを順次呼び出します：

- `/api/problem/slow-query` - 長時間実行クエリ
- `/api/problem/n-plus-one` - N+1クエリパターン
- `/api/problem/full-scan` - 全表スキャン
- `/api/problem/heavy-join` - 大量のJOIN
- `/api/problem/no-index` - インデックス未使用クエリ

### 出力例

```
========================================
負荷テストを開始します...
========================================
実行回数: 5
待機時間: 2秒
対象URL: http://localhost:3000
========================================

[ヘルスチェック] サーバーの状態を確認中...
✓ サーバーは正常に動作しています

[1/5] イテレーション開始
  ✓ slow-query (1s) [HTTP 200]
  ✓ n-plus-one (0s) [HTTP 200]
  ✓ full-scan (0s) [HTTP 200]
  ✓ heavy-join (1s) [HTTP 200]
  ✓ no-index (0s) [HTTP 200]
進捗: 1/5 | 成功: 5 | 失敗: 0 | 成功率: 100%
...
```

### 機能

- **自動ヘルスチェック**: 実行前にサーバーの状態を確認
- **エラーハンドリング**: エラーが発生しても実行を継続
- **進捗表示**: リアルタイムで実行状況を表示
- **統計情報**: 成功/失敗カウントと成功率を表示
- **設定可能**: 実行回数と待機時間をカスタマイズ可能

### New Relicでの確認

負荷テストを実行した後、New Relic UIで以下を確認できます：

1. **Query Performance**で実行されたクエリの統計
2. スロークエリの検知とアラート
3. クエリの実行時間の推移
4. データベースの負荷状況

## New Relicでの確認方法

### 1. Infrastructure Hostの確認

1. New Relic UIにログイン
2. **Infrastructure** > **Hosts** に移動
3. `postgres-monitoring-sample`という名前のホストが表示されることを確認

### 2. PostgreSQLメトリクスの確認

1. **Infrastructure** > **Third-party services** に移動
2. **PostgreSQL**を選択
3. 以下のメトリクスが表示されることを確認：
   - データベース接続数
   - トランザクション数
   - テーブルサイズ
   - インデックス使用状況

### 3. クエリパフォーマンスの確認

1. **Query Performance**（またはAPM > Databases）に移動
2. 実行されたクエリの一覧が表示されます
3. 以下の情報を確認できます：
   - クエリの実行時間
   - 実行回数
   - 平均実行時間
   - スロークエリ

### 4. 問題のあるクエリの検知

問題のあるクエリエンドポイントを実行した後：

1. **Query Performance**で実行時間の長いクエリを確認
2. N+1クエリパターンは、同じクエリが多数実行されていることで識別可能
3. 全表スキャンやインデックス未使用クエリは、実行時間が長く表示されます

### 5. 待機イベントの確認

1. **Infrastructure** > **PostgreSQL** > **Wait Events**に移動
2. 以下の待機イベントが記録されていることを確認：
   - `Lock/tuple` - 行レベルロック待機
   - `Lock/transactionid` - トランザクションロック待機
   - その他のロック関連イベント

### 6. カスタムダッシュボードの作成

New Relicで以下のNRQLクエリを使用してカスタムダッシュボードを作成できます：

```sql
-- スロークエリの一覧
SELECT query, average(duration) as 'Avg Duration'
FROM PostgreSQLQuerySample
WHERE duration > 1000
FACET query
LIMIT 10

-- 待機イベントの集計
SELECT count(*)
FROM PostgreSQLWaitEventSample
FACET waitEventType
TIMESERIES

-- データベース接続数の推移
SELECT average(connections)
FROM PostgreSQLDatabaseSample
TIMESERIES
```

## トラブルシューティング

### コンテナが起動しない

**症状**: `docker compose up`が失敗する

**解決方法**:

1. Dockerが実行されていることを確認：
   ```bash
   docker ps
   ```

2. ポート3000が既に使用されていないか確認：
   ```bash
   # macOS/Linux
   lsof -i :3000
   
   # Windows
   netstat -ano | findstr :3000
   ```

3. 既存のコンテナを削除して再起動：
   ```bash
   docker compose down -v
   docker compose up -d
   ```

### データベース接続エラー

**症状**: Webアプリケーションがデータベースに接続できない

**解決方法**:

1. PostgreSQLコンテナが起動しているか確認：
   ```bash
   docker compose ps
   ```

2. PostgreSQLのログを確認：
   ```bash
   docker compose logs postgres-db
   ```

3. データベースに直接接続してテスト：
   ```bash
   docker compose exec postgres-db psql -U appuser -d sampledb
   ```

### New Relicにデータが表示されない

**症状**: New Relic UIにメトリクスやクエリデータが表示されない

**解決方法**:

1. License Keyが正しく設定されているか確認：
   ```bash
   cat .env | grep NEW_RELIC_LICENSE_KEY
   ```

2. New Relic Agentのログを確認：
   ```bash
   docker compose logs newrelic-agent
   ```

3. エージェントが正常に接続しているか確認：
   ```bash
   docker compose logs newrelic-agent | grep -i "connected"
   ```

4. データが表示されるまで5-10分待つ（初回起動時）

5. New Relic Agentコンテナを再起動：
   ```bash
   docker compose restart newrelic-agent
   ```

### APIエンドポイントが応答しない

**症状**: `curl http://localhost:3000/health`が失敗する

**解決方法**:

1. Webアプリケーションのログを確認：
   ```bash
   docker compose logs web-app
   ```

2. コンテナが実行中か確認：
   ```bash
   docker compose ps web-app
   ```

3. コンテナ内でヘルスチェック：
   ```bash
   docker compose exec web-app curl http://localhost:3000/health
   ```

4. Webアプリケーションを再起動：
   ```bash
   docker compose restart web-app
   ```

### PostgreSQL拡張機能がインストールされていない

**症状**: `pg_stat_monitor`や`pg_wait_sampling`が利用できない

**解決方法**:

1. PostgreSQLコンテナに接続：
   ```bash
   docker compose exec postgres-db psql -U appuser -d sampledb
   ```

2. 拡張機能を確認：
   ```sql
   SELECT * FROM pg_extension;
   ```

3. 拡張機能が表示されない場合、コンテナを再ビルド：
   ```bash
   docker compose down -v
   docker compose build --no-cache postgres-db
   docker compose up -d
   ```

### メモリ不足エラー

**症状**: コンテナがクラッシュする、またはシステムが遅くなる

**解決方法**:

1. Dockerのメモリ制限を確認・増加：
   - Docker Desktop > Settings > Resources > Memory
   - 推奨: 4GB以上

2. 不要なコンテナを停止：
   ```bash
   docker ps -a
   docker stop <container_id>
   ```

3. Dockerのリソースをクリーンアップ：
   ```bash
   docker system prune -a
   ```

### ログの確認方法

各コンポーネントのログを確認する方法：

```bash
# すべてのログ
docker compose logs -f

# 特定のサービスのログ
docker compose logs -f web-app
docker compose logs -f postgres-db
docker compose logs -f newrelic-agent

# 最新100行のログ
docker compose logs --tail=100 web-app
```

### 環境のリセット

完全に環境をリセットする場合：

```bash
# すべてのコンテナとボリュームを削除
docker compose down -v

# イメージも削除する場合
docker compose down -v --rmi all

# 再起動
docker compose up -d
```

## その他の情報

### アーキテクチャ

このプロジェクトは3つのDockerコンテナで構成されています：

- **postgres-db**: PostgreSQL 15データベース
  - pg_stat_statements、pg_stat_monitor、pg_wait_samplingを含む
  - サンプルデータ（10,000ユーザー、50,000注文など）
- **web-app**: Node.js + Express.js Webアプリケーション
  - RESTful APIエンドポイントを提供
  - 問題のあるクエリと待機イベントを生成
- **newrelic-agent**: New Relic Infrastructure Agent
  - PostgreSQL On Host Integrationを含む
  - クエリモニタリングを有効化

### サンプルデータ

データベースには以下のサンプルデータが含まれています：

- Users: 10,000レコード
- Products: 1,000レコード
- Orders: 50,000レコード
- Order Items: 150,000レコード

### セキュリティに関する注意

このプロジェクトは**検証・学習目的**です。本番環境では以下の対策を実施してください：

- 強力なパスワードを使用
- データベースポートを外部に公開しない
- 環境変数をシークレット管理サービスで管理
- ファイアウォールルールを適切に設定

### ライセンス

このプロジェクトはサンプル・検証目的で提供されています。

### サポート

問題が発生した場合は、GitHubのIssuesで報告してください。

