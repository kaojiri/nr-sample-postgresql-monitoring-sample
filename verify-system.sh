#!/bin/bash

# 色の定義
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "=========================================="
echo "システム検証スクリプト"
echo "=========================================="
echo ""

# テスト結果カウンター
PASSED=0
FAILED=0

# テスト関数
test_component() {
    local test_name="$1"
    local command="$2"
    
    echo -n "テスト: $test_name ... "
    
    if eval "$command" > /dev/null 2>&1; then
        echo -e "${GREEN}✓ 成功${NC}"
        ((PASSED++))
        return 0
    else
        echo -e "${RED}✗ 失敗${NC}"
        ((FAILED++))
        return 1
    fi
}

# 1. Docker Composeコンテナの確認
echo "1. Docker Composeコンテナの確認"
echo "----------------------------------------"
test_component "PostgreSQLコンテナが起動中" "docker compose ps postgres-db | grep -q 'Up'"
test_component "Webアプリケーションコンテナが起動中" "docker compose ps web-app | grep -q 'Up'"
test_component "New Relicエージェントコンテナが起動中" "docker compose ps newrelic-agent | grep -q 'Up'"
echo ""

# 2. ヘルスチェック
echo "2. ヘルスチェック"
echo "----------------------------------------"
test_component "Webアプリケーションのヘルスチェック" "curl -sf http://localhost:3000/health | grep -q 'healthy'"
echo ""

# 3. 正常なAPIエンドポイント
echo "3. 正常なAPIエンドポイント"
echo "----------------------------------------"
test_component "GET /api/users" "curl -sf http://localhost:3000/api/users | grep -q '\['"
test_component "GET /api/orders" "curl -sf http://localhost:3000/api/orders | grep -q '\['"
test_component "GET /api/products" "curl -sf http://localhost:3000/api/products | grep -q '\['"
echo ""

# 4. 問題のあるクエリエンドポイント
echo "4. 問題のあるクエリエンドポイント"
echo "----------------------------------------"
test_component "GET /api/problem/slow-query" "curl -sf http://localhost:3000/api/problem/slow-query | grep -q 'success'"
test_component "GET /api/problem/n-plus-one" "curl -sf http://localhost:3000/api/problem/n-plus-one | grep -q 'success'"
test_component "GET /api/problem/full-scan" "curl -sf http://localhost:3000/api/problem/full-scan | grep -q 'success'"
test_component "GET /api/problem/heavy-join" "curl -sf http://localhost:3000/api/problem/heavy-join | grep -q 'success'"
test_component "GET /api/problem/no-index" "curl -sf http://localhost:3000/api/problem/no-index | grep -q 'success'"
echo ""

# 5. 待機イベントエンドポイント
echo "5. 待機イベントエンドポイント"
echo "----------------------------------------"
test_component "POST /api/wait-event/lock" "curl -sf -X POST http://localhost:3000/api/wait-event/lock | grep -q 'success'"
test_component "POST /api/wait-event/long-transaction" "curl -sf -X POST http://localhost:3000/api/wait-event/long-transaction | grep -q 'success'"
test_component "POST /api/wait-event/deadlock" "curl -sf -X POST http://localhost:3000/api/wait-event/deadlock | grep -q 'success'"
test_component "POST /api/wait-event/concurrent" "curl -sf -X POST http://localhost:3000/api/wait-event/concurrent | grep -q 'success'"
echo ""

# 6. PostgreSQL拡張機能の確認
echo "6. PostgreSQL拡張機能の確認"
echo "----------------------------------------"
test_component "pg_stat_statements拡張機能" "docker compose exec -T postgres-db psql -U appuser -d sampledb -c \"SELECT 1 FROM pg_extension WHERE extname='pg_stat_statements'\" | grep -q '1'"
test_component "pg_stat_monitor拡張機能" "docker compose exec -T postgres-db psql -U appuser -d sampledb -c \"SELECT 1 FROM pg_extension WHERE extname='pg_stat_monitor'\" | grep -q '1'"
test_component "pg_wait_sampling拡張機能" "docker compose exec -T postgres-db psql -U appuser -d sampledb -c \"SELECT 1 FROM pg_extension WHERE extname='pg_wait_sampling'\" | grep -q '1'"
echo ""

# 7. データベース設定の確認
echo "7. データベース設定の確認"
echo "----------------------------------------"
test_component "New Relic監視ユーザーの存在" "docker compose exec -T postgres-db psql -U appuser -d sampledb -c \"SELECT 1 FROM pg_user WHERE usename='newrelic'\" | grep -q '1'"
test_component "サンプルデータ（users）" "docker compose exec -T postgres-db psql -U appuser -d sampledb -c \"SELECT COUNT(*) FROM users\" | grep -q '10000'"
test_component "サンプルデータ（products）" "docker compose exec -T postgres-db psql -U appuser -d sampledb -c \"SELECT COUNT(*) FROM products\" | grep -q '1000'"
test_component "サンプルデータ（orders）" "docker compose exec -T postgres-db psql -U appuser -d sampledb -c \"SELECT COUNT(*) FROM orders\" | grep -q '50000'"
echo ""

# 8. New Relic Agentの確認
echo "8. New Relic Agentの確認"
echo "----------------------------------------"
test_component "New Relic Agent起動確認" "docker compose logs newrelic-agent | grep -q 'New Relic infrastructure agent is running'"
test_component "PostgreSQL Integration起動確認" "docker compose logs newrelic-agent | grep -q 'nri-postgresql'"
echo ""

# 結果サマリー
echo "=========================================="
echo "テスト結果サマリー"
echo "=========================================="
echo -e "成功: ${GREEN}${PASSED}${NC}"
echo -e "失敗: ${RED}${FAILED}${NC}"
echo "合計: $((PASSED + FAILED))"
echo ""

if [ $FAILED -eq 0 ]; then
    echo -e "${GREEN}✓ すべてのテストが成功しました！${NC}"
    exit 0
else
    echo -e "${RED}✗ 一部のテストが失敗しました。${NC}"
    exit 1
fi
