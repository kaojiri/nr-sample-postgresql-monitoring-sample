-- Order Itemsのサンプルデータ生成
-- 150,000件のorder_itemsを生成（各注文に平均3アイテム）

DO $$
DECLARE
    i INT;
    order_count INT;
    items_per_order INT;
    j INT;
    product_id_val INT;
    product_price DECIMAL(10,2);
BEGIN
    RAISE NOTICE 'Inserting order items...';
    
    -- 注文の総数を取得
    SELECT COUNT(*) INTO order_count FROM orders;
    RAISE NOTICE 'Total orders: %', order_count;
    
    -- 各注文に対してアイテムを追加
    FOR i IN 1..order_count LOOP
        -- 各注文に1〜5個のアイテムをランダムに追加
        items_per_order := 1 + (random() * 4)::INT;
        
        FOR j IN 1..items_per_order LOOP
            -- ランダムな商品を選択
            product_id_val := 1 + (random() * 999)::INT;
            
            -- 商品の価格を取得
            SELECT price INTO product_price FROM products WHERE id = product_id_val;
            
            -- order_itemを挿入
            INSERT INTO order_items (order_id, product_id, quantity, price)
            VALUES (
                i,
                product_id_val,
                1 + (random() * 5)::INT,
                product_price
            );
        END LOOP;
        
        -- 進捗表示（5000件ごと）
        IF i % 5000 = 0 THEN
            RAISE NOTICE 'Processed % orders', i;
        END IF;
    END LOOP;
    
    RAISE NOTICE 'Order items insertion completed';
END $$;

-- 統計情報を更新
ANALYZE users;
ANALYZE products;
ANALYZE orders;
ANALYZE order_items;

-- データ挿入完了のサマリー
DO $$
DECLARE
    user_count INT;
    product_count INT;
    order_count INT;
    order_item_count INT;
BEGIN
    SELECT COUNT(*) INTO user_count FROM users;
    SELECT COUNT(*) INTO product_count FROM products;
    SELECT COUNT(*) INTO order_count FROM orders;
    SELECT COUNT(*) INTO order_item_count FROM order_items;
    
    RAISE NOTICE '=== Data Insertion Summary ===';
    RAISE NOTICE 'Users: %', user_count;
    RAISE NOTICE 'Products: %', product_count;
    RAISE NOTICE 'Orders: %', order_count;
    RAISE NOTICE 'Order Items: %', order_item_count;
    RAISE NOTICE '=============================';
END $$;
