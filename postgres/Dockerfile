FROM postgres:15

# ビルド依存関係のインストール
RUN apt-get update && apt-get install -y \
    postgresql-server-dev-15 \
    build-essential \
    git \
    wget \
    && rm -rf /var/lib/apt/lists/*

# pg_stat_monitorのインストール
RUN cd /tmp \
    && git clone https://github.com/percona/pg_stat_monitor.git \
    && cd pg_stat_monitor \
    && make USE_PGXS=1 \
    && make USE_PGXS=1 install \
    && cd / \
    && rm -rf /tmp/pg_stat_monitor

# pg_wait_samplingのインストール
RUN cd /tmp \
    && git clone https://github.com/postgrespro/pg_wait_sampling.git \
    && cd pg_wait_sampling \
    && make USE_PGXS=1 \
    && make USE_PGXS=1 install \
    && cd / \
    && rm -rf /tmp/pg_wait_sampling

# ビルドツールのクリーンアップ（イメージサイズ削減）
RUN apt-get purge -y --auto-remove build-essential git wget

# カスタムpostgresql.confをコピー
COPY postgresql.conf /etc/postgresql/postgresql.conf

# 初期化スクリプトをコピー
COPY init/*.sql /docker-entrypoint-initdb.d/

# PostgreSQLがカスタム設定ファイルを使用するように設定
CMD ["postgres", "-c", "config_file=/etc/postgresql/postgresql.conf"]
