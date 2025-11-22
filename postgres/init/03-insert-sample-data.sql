-- サンプルデータ生成スクリプト
-- 大量のテストデータを挿入して、問題のあるクエリのパフォーマンス問題を明確にする

-- 10,000ユーザーを生成
DO $$
DECLARE
    i INT;
BEGIN
    RAISE NOTICE 'Inserting 10,000 users...';
    FOR i IN 1..10000 LOOP
        INSERT INTO users (username, email, first_name, last_name, created_at)
        VALUES (
            'user' || i,
            'user' || i || '@example.com',
            'FirstName' || i,
            'LastName' || i,
            CURRENT_TIMESTAMP - (random() * INTERVAL '365 days')
        );
        
        -- 進捗表示（1000件ごと）
        IF i % 1000 = 0 THEN
            RAISE NOTICE 'Inserted % users', i;
        END IF;
    END LOOP;
    RAISE NOTICE 'Users insertion completed';
END $$;

-- 1,000商品を生成
DO $$
DECLARE
    i INT;
    categories TEXT[] := ARRAY['Electronics', 'Books', 'Clothing', 'Food', 'Toys', 'Sports', 'Home', 'Garden', 'Beauty', 'Automotive'];
BEGIN
    RAISE NOTICE 'Inserting 1,000 products...';
    FOR i IN 1..1000 LOOP
        INSERT INTO products (name, description, price, stock, category, created_at)
        VALUES (
            'Product ' || i,
            'Description for product ' || i || '. This is a sample product with various features and benefits.',
            (random() * 1000 + 10)::DECIMAL(10,2),
            (random() * 1000)::INT,
            categories[1 + (random() * (array_length(categories, 1) - 1))::INT],
            CURRENT_TIMESTAMP - (random() * INTERVAL '365 days')
        );
        
        -- 進捗表示（100件ごと）
        IF i % 100 = 0 THEN
            RAISE NOTICE 'Inserted % products', i;
        END IF;
    END LOOP;
    RAISE NOTICE 'Products insertion completed';
END $$;

-- 50,000注文を生成
DO $$
DECLARE
    i INT;
    statuses TEXT[] := ARRAY['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
BEGIN
    RAISE NOTICE 'Inserting 50,000 orders...';
    FOR i IN 1..50000 LOOP
        INSERT INTO orders (user_id, total_amount, status, created_at)
        VALUES (
            1 + (random() * 9999)::INT,
            (random() * 5000 + 10)::DECIMAL(10,2),
            statuses[1 + (random() * (array_length(statuses, 1) - 1))::INT],
            CURRENT_TIMESTAMP - (random() * INTERVAL '365 days')
        );
        
        -- 進捗表示（5000件ごと）
        IF i % 5000 = 0 THEN
            RAISE NOTICE 'Inserted % orders', i;
        END IF;
    END LOOP;
    RAISE NOTICE 'Orders insertion completed';
END $$;
