-- データベース初期化スクリプト
-- PostgreSQL 15用

-- 拡張機能の有効化
CREATE EXTENSION IF NOT EXISTS pg_stat_statements;
CREATE EXTENSION IF NOT EXISTS pg_stat_monitor;
CREATE EXTENSION IF NOT EXISTS pg_wait_sampling;

-- New Relic監視用ユーザーの作成
DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'newrelic') THEN
        CREATE USER newrelic WITH PASSWORD 'monitor_password';
    END IF;
END
$$;

-- 監視ユーザーに必要な権限を付与
GRANT CONNECT ON DATABASE sampledb TO newrelic;
GRANT pg_read_all_stats TO newrelic;
GRANT pg_monitor TO newrelic;

-- スキーマへのアクセス権限
GRANT USAGE ON SCHEMA public TO newrelic;

-- 既存テーブルへの読み取り権限
GRANT SELECT ON ALL TABLES IN SCHEMA public TO newrelic;

-- 将来作成されるテーブルへの読み取り権限
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO newrelic;

-- 拡張機能のビューへのアクセス権限
GRANT SELECT ON pg_stat_statements TO newrelic;
