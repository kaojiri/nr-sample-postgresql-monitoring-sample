#!/bin/bash

# 負荷テストスクリプト
# New RelicのQuery detailsに継続的にデータを送信するため、
# 問題のあるクエリを自動的に繰り返し実行します

# ヘルプメッセージ
if [ "$1" = "-h" ] || [ "$1" = "--help" ]; then
    echo "使用方法: ./load-test.sh [実行回数] [待機時間(秒)]"
    echo ""
    echo "例:"
    echo "  ./load-test.sh           # デフォルト設定で実行（100回、2秒間隔）"
    echo "  ./load-test.sh 50        # 50回実行、2秒間隔"
    echo "  ./load-test.sh 50 5      # 50回実行、5秒間隔"
    echo ""
    echo "対象エンドポイント:"
    echo "  - /api/problem/slow-query   (長時間実行クエリ)"
    echo "  - /api/problem/n-plus-one   (N+1クエリパターン)"
    echo "  - /api/problem/full-scan    (全表スキャン)"
    echo "  - /api/problem/heavy-join   (大量のJOIN)"
    echo "  - /api/problem/no-index     (インデックス未使用クエリ)"
    exit 0
fi

# デフォルト設定
DEFAULT_ITERATIONS=100
DEFAULT_DELAY=2
BASE_URL="http://localhost:3000"

# コマンドライン引数から設定を取得
ITERATIONS=${1:-$DEFAULT_ITERATIONS}
DELAY=${2:-$DEFAULT_DELAY}

# カウンター初期化
SUCCESS_COUNT=0
FAILED_COUNT=0
TOTAL_REQUESTS=0

# 色付き出力用
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 問題のあるクエリエンドポイント一覧
ENDPOINTS=(
    "slow-query"
    "n-plus-one"
    "full-scan"
    "heavy-join"
    "no-index"
)

# ヘッダー表示
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}負荷テストを開始します...${NC}"
echo -e "${BLUE}========================================${NC}"
echo -e "実行回数: ${YELLOW}${ITERATIONS}${NC}"
echo -e "待機時間: ${YELLOW}${DELAY}秒${NC}"
echo -e "対象URL: ${YELLOW}${BASE_URL}${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# ヘルスチェック
echo -e "${BLUE}[ヘルスチェック]${NC} サーバーの状態を確認中..."
if curl -s -f "${BASE_URL}/health" > /dev/null 2>&1; then
    echo -e "${GREEN}✓${NC} サーバーは正常に動作しています"
    echo ""
else
    echo -e "${RED}✗${NC} サーバーに接続できません。docker compose upでサーバーを起動してください。"
    exit 1
fi

# メインループ
for ((i=1; i<=ITERATIONS; i++)); do
    echo -e "${BLUE}[${i}/${ITERATIONS}]${NC} イテレーション開始"
    
    # 各エンドポイントを順次呼び出し
    for endpoint in "${ENDPOINTS[@]}"; do
        TOTAL_REQUESTS=$((TOTAL_REQUESTS + 1))
        URL="${BASE_URL}/api/problem/${endpoint}"
        
        # リクエスト開始時刻（秒単位）
        START_TIME=$(date +%s)
        
        # HTTPリクエストを実行（タイムアウト付き）
        HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" --max-time 30 "${URL}" 2>&1)
        CURL_EXIT_CODE=$?
        
        # リクエスト終了時刻と実行時間計算（秒単位）
        END_TIME=$(date +%s)
        DURATION=$((END_TIME - START_TIME))
        
        # 結果判定
        if [ $CURL_EXIT_CODE -eq 0 ] && [ "$HTTP_CODE" -ge 200 ] && [ "$HTTP_CODE" -lt 300 ]; then
            SUCCESS_COUNT=$((SUCCESS_COUNT + 1))
            echo -e "  ${GREEN}✓${NC} ${endpoint} (${DURATION}s) [HTTP ${HTTP_CODE}]"
        else
            FAILED_COUNT=$((FAILED_COUNT + 1))
            if [ $CURL_EXIT_CODE -ne 0 ]; then
                echo -e "  ${RED}✗${NC} ${endpoint} - 接続エラー (curl exit code: ${CURL_EXIT_CODE})"
            else
                echo -e "  ${RED}✗${NC} ${endpoint} - HTTPエラー [HTTP ${HTTP_CODE}]"
            fi
        fi
    done
    
    # 進捗状況表示
    SUCCESS_RATE=$((SUCCESS_COUNT * 100 / TOTAL_REQUESTS))
    echo -e "${YELLOW}進捗:${NC} ${i}/${ITERATIONS} | ${GREEN}成功: ${SUCCESS_COUNT}${NC} | ${RED}失敗: ${FAILED_COUNT}${NC} | 成功率: ${SUCCESS_RATE}%"
    echo ""
    
    # 最後のイテレーション以外は待機
    if [ $i -lt $ITERATIONS ]; then
        sleep $DELAY
    fi
done

# 最終結果表示
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}負荷テスト完了${NC}"
echo -e "${BLUE}========================================${NC}"
echo -e "総リクエスト数: ${YELLOW}${TOTAL_REQUESTS}${NC}"
echo -e "成功: ${GREEN}${SUCCESS_COUNT}${NC}"
echo -e "失敗: ${RED}${FAILED_COUNT}${NC}"
FINAL_SUCCESS_RATE=$((SUCCESS_COUNT * 100 / TOTAL_REQUESTS))
echo -e "成功率: ${YELLOW}${FINAL_SUCCESS_RATE}%${NC}"
echo -e "${BLUE}========================================${NC}"

# 終了コード
if [ $FAILED_COUNT -eq 0 ]; then
    echo -e "${GREEN}すべてのリクエストが成功しました！${NC}"
    exit 0
else
    echo -e "${YELLOW}一部のリクエストが失敗しました。${NC}"
    exit 0  # エラーがあっても正常終了（要件9.5に従う）
fi
