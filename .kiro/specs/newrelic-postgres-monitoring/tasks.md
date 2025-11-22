# Implementation Plan

- [x] 1. プロジェクト構造とDocker Compose基盤の作成
  - プロジェクトのディレクトリ構造を作成
  - docker-compose.ymlファイルを作成（3つのサービス定義）
  - .env.exampleファイルを作成（環境変数のテンプレート）
  - .gitignoreファイルを作成（.envファイルを除外）
  - _Requirements: 1.1, 1.2, 1.3, 7.3_

- [x] 2. PostgreSQLコンテナの設定と初期化スクリプトの作成
  - カスタムPostgreSQL Dockerfileを作成（pg_stat_monitor、pg_wait_samplingをインストール）
  - postgresql.confファイルを作成（拡張機能とログ設定）
  - 初期化SQLスクリプトを作成（データベース、テーブル、拡張機能、監視ユーザー）
  - サンプルデータ生成スクリプトを作成（大量のテストデータ）
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [x] 3. Node.js Webアプリケーションの基盤実装
  - package.jsonを作成（依存関係の定義）
  - Dockerfileを作成（Node.jsアプリケーション用）
  - データベース接続プールの設定を実装
  - Express.jsサーバーの基本構造を実装
  - ロギング設定を実装（winston）
  - エラーハンドリングミドルウェアを実装
  - _Requirements: 3.1, 3.4_

- [x] 4. 正常なAPIエンドポイントの実装
  - GET /health エンドポイントを実装（ヘルスチェック）
  - GET /api/users エンドポイントを実装（ユーザー一覧取得）
  - GET /api/orders エンドポイントを実装（注文一覧取得）
  - GET /api/products エンドポイントを実装（商品一覧取得）
  - _Requirements: 3.2, 3.3_

- [x] 5. 問題のあるクエリのエンドポイント実装
  - GET /api/problem/slow-query エンドポイントを実装（長時間実行クエリ）
  - GET /api/problem/n-plus-one エンドポイントを実装（N+1クエリパターン）
  - GET /api/problem/full-scan エンドポイントを実装（全表スキャン）
  - GET /api/problem/heavy-join エンドポイントを実装（大量のJOIN）
  - GET /api/problem/no-index エンドポイントを実装（インデックス未使用クエリ）
  - _Requirements: 4.1, 4.2, 4.3, 4.4_

- [x] 6. 待機イベント発生エンドポイントの実装
  - POST /api/wait-event/lock エンドポイントを実装（行レベルロック）
  - POST /api/wait-event/long-transaction エンドポイントを実装（長時間トランザクション）
  - POST /api/wait-event/deadlock エンドポイントを実装（デッドロック発生）
  - POST /api/wait-event/concurrent エンドポイントを実装（同時接続競合）
  - _Requirements: 5.1, 5.2, 5.3_

- [x] 7. New Relic Infrastructure Agentの設定
  - newrelic-infra.ymlファイルを作成（Infrastructure Agent設定）
  - postgresql-config.ymlファイルを作成（PostgreSQL Integration設定）
  - Docker Composeにnewrelic-agentサービスを追加
  - 環境変数の設定（ライセンスキー、接続情報）
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [x] 8. READMEドキュメントの作成
  - README.mdファイルを作成
  - 前提条件セクションを記述
  - セットアップ手順を記述
  - APIエンドポイント一覧と使用例を記述
  - New Relicでの確認方法を記述
  - トラブルシューティングガイドを記述
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

- [ ]* 9. 統合テストスクリプトの作成
  - テストスクリプト（test.sh）を作成
  - Docker Compose起動テストを実装
  - ヘルスチェックテストを実装
  - 各APIエンドポイントのテストを実装
  - データベース設定確認テストを実装
  - New Relic Agent接続確認テストを実装

- [x] 10. 負荷テストスクリプトの作成
  - load-test.shスクリプトを作成
  - 問題のあるクエリエンドポイントを順次呼び出す機能を実装
  - 実行回数と待機時間を設定可能にする
  - 実行状況と結果をコンソールに出力する機能を実装
  - エラーハンドリングを実装（エラー時も実行継続）
  - 成功/失敗カウントと統計情報を表示する機能を実装
  - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

- [x] 11. 最終チェックポイント - すべてのコンポーネントが正常に動作することを確認
  - Ensure all tests pass, ask the user if questions arise.
