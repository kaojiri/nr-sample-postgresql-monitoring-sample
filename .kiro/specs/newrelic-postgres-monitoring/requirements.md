# Requirements Document

## Introduction

このドキュメントは、New Relic On Host Integration (PostgreSQL)のクエリモニタリング機能を検証するためのサンプル環境の要件を定義します。本システムは、PostgreSQL 15データベースに対してアクセスするWebアプリケーションと、New Relic Infrastructure Agentを含む完全な監視環境をDocker Composeで構築します。意図的に待機イベントや問題のあるクエリを発生させることで、New Relicの監視機能を実証します。

## Glossary

- **System**: 本要件で構築するDocker Compose環境全体
- **Web Application**: PostgreSQLにアクセスするサンプルアプリケーション
- **PostgreSQL Database**: PostgreSQL 15データベースサーバー
- **New Relic Agent**: New Relic Infrastructure Agent with PostgreSQL On Host Integration
- **Problem Query**: 意図的に性能問題を引き起こすSQLクエリ
- **Wait Event**: PostgreSQLで発生する待機イベント（ロック待ち、I/O待ちなど）
- **Docker Compose Environment**: すべてのコンポーネントを含むコンテナ化された環境

## Requirements

### Requirement 1

**User Story:** 開発者として、Docker Composeで環境全体を起動したいので、複雑なセットアップなしにNew Relicの監視機能を検証できるようにしたい

#### Acceptance Criteria

1. WHEN 開発者がdocker compose upコマンドを実行する THEN the System SHALL すべての必要なコンテナ（PostgreSQL、Web Application、New Relic Agent）を起動する
2. WHEN すべてのコンテナが起動する THEN the System SHALL 各コンポーネント間の接続を自動的に確立する
3. WHEN 環境変数ファイルが提供される THEN the System SHALL New Relic License Keyなどの設定を読み込む
4. WHEN docker compose downコマンドが実行される THEN the System SHALL すべてのリソースをクリーンアップする

### Requirement 2

**User Story:** 開発者として、PostgreSQL 15データベースを使用したいので、最新の機能と待機イベントを検証できるようにしたい

#### Acceptance Criteria

1. WHEN PostgreSQL Databaseコンテナが起動する THEN the PostgreSQL Database SHALL バージョン15で実行される
2. WHEN PostgreSQL Databaseが初期化される THEN the PostgreSQL Database SHALL サンプルデータベースとテーブルを作成する
3. WHEN PostgreSQL Databaseが起動する THEN the PostgreSQL Database SHALL クエリログとスロークエリログを有効化する
4. WHEN PostgreSQL Databaseが設定される THEN the PostgreSQL Database SHALL pg_stat_statements、pg_stat_monitor、pg_wait_samplingエクステンションを有効化する
5. WHEN PostgreSQL Databaseが設定される THEN the PostgreSQL Database SHALL New Relic用の監視ユーザーとパーミッションを作成する

### Requirement 3

**User Story:** 開発者として、PostgreSQLにアクセスするWebアプリケーションが必要なので、実際のアプリケーションシナリオを再現できるようにしたい

#### Acceptance Criteria

1. WHEN Web Applicationが起動する THEN the Web Application SHALL PostgreSQL Databaseへの接続を確立する
2. WHEN Web Applicationがリクエストを受信する THEN the Web Application SHALL HTTPエンドポイント経由でデータベース操作を実行する
3. WHEN Web Applicationが実行される THEN the Web Application SHALL 正常なクエリと問題のあるクエリの両方を実行できる
4. WHEN Web Applicationがエラーに遭遇する THEN the Web Application SHALL エラー情報をログに記録する

### Requirement 4

**User Story:** 開発者として、意図的に問題のあるクエリを実行したいので、New Relicがそれらを検知できることを確認したい

#### Acceptance Criteria

1. WHEN Problem Queryエンドポイントが呼ばれる THEN the Web Application SHALL 長時間実行されるクエリ（例：大量のJOIN、全表スキャン）を実行する
2. WHEN Problem Queryエンドポイントが呼ばれる THEN the Web Application SHALL N+1クエリパターンを実行する
3. WHEN Problem Queryエンドポイントが呼ばれる THEN the Web Application SHALL デッドロックを引き起こす可能性のあるクエリを実行する
4. WHEN Problem Queryエンドポイントが呼ばれる THEN the Web Application SHALL インデックスが使用されないクエリを実行する

### Requirement 5

**User Story:** 開発者として、待機イベントを発生させたいので、New Relicがロック待ちやI/O待ちを監視できることを確認したい

#### Acceptance Criteria

1. WHEN Wait Eventエンドポイントが呼ばれる THEN the Web Application SHALL 行レベルロックを取得して待機イベントを発生させる
2. WHEN Wait Eventエンドポイントが呼ばれる THEN the Web Application SHALL 長時間トランザクションを実行して他のクエリをブロックする
3. WHEN Wait Eventエンドポイントが呼ばれる THEN the Web Application SHALL 複数の同時接続で競合を発生させる

### Requirement 6

**User Story:** 開発者として、New Relic On Host Integrationを設定したいので、PostgreSQLのメトリクスとクエリデータが収集されるようにしたい

#### Acceptance Criteria

1. WHEN New Relic Agentコンテナが起動する THEN the New Relic Agent SHALL New Relic Infrastructure Agentを実行する
2. WHEN New Relic Agentが設定される THEN the New Relic Agent SHALL PostgreSQL On Host Integrationを有効化する
3. WHEN New Relic Agentが設定される THEN the New Relic Agent SHALL ENABLE_QUERY_MONITORINGをtrueに設定する
4. WHEN New Relic Agentが実行される THEN the New Relic Agent SHALL PostgreSQL Databaseに接続してメトリクスを収集する
5. WHEN New Relic Agentが実行される THEN the New Relic Agent SHALL クエリパフォーマンスデータをNew Relicに送信する

### Requirement 7

**User Story:** 開発者として、環境設定を簡単にカスタマイズしたいので、環境変数ファイルで主要な設定を管理できるようにしたい

#### Acceptance Criteria

1. WHEN Systemが起動する THEN the System SHALL .envファイルからNew Relic License Keyを読み込む
2. WHEN Systemが起動する THEN the System SHALL .envファイルからPostgreSQLの接続情報を読み込む
3. WHEN .envファイルが存在しない THEN the System SHALL .env.exampleファイルをテンプレートとして提供する
4. WHEN 環境変数が設定される THEN the System SHALL すべてのコンポーネント間で一貫した設定を使用する

### Requirement 8

**User Story:** 開発者として、READMEドキュメントが必要なので、環境のセットアップ方法と使用方法を理解できるようにしたい

#### Acceptance Criteria

1. WHEN 開発者がREADMEを読む THEN the System SHALL 前提条件（Docker、Docker Compose、New Relicアカウント）を明記する
2. WHEN 開発者がREADMEを読む THEN the System SHALL セットアップ手順を段階的に説明する
3. WHEN 開発者がREADMEを読む THEN the System SHALL 利用可能なAPIエンドポイントとその使用例を提供する
4. WHEN 開発者がREADMEを読む THEN the System SHALL New Relicでの確認方法を説明する
5. WHEN 開発者がREADMEを読む THEN the System SHALL トラブルシューティングガイドを提供する

### Requirement 9

**User Story:** 開発者として、New RelicのQuery detailsに継続的にデータを送信したいので、問題のあるクエリを自動的に繰り返し実行するスクリプトが必要

#### Acceptance Criteria

1. WHEN 負荷テストスクリプトが実行される THEN the System SHALL 複数の問題のあるクエリエンドポイントを順次呼び出す
2. WHEN 負荷テストスクリプトが実行される THEN the System SHALL 設定可能な回数だけクエリ実行を繰り返す
3. WHEN 負荷テストスクリプトが実行される THEN the System SHALL 各クエリ実行の間に設定可能な待機時間を挿入する
4. WHEN 負荷テストスクリプトが実行される THEN the System SHALL 実行状況と結果をコンソールに出力する
5. WHEN 負荷テストスクリプトがエラーに遭遇する THEN the System SHALL エラーをログに記録して実行を継続する
