FROM newrelic/infrastructure-bundle:latest

# New Relic Infrastructure Agent設定ファイルをコピー
COPY newrelic-infra.yml /etc/newrelic-infra.yml

# PostgreSQL Integration設定ファイルをコピー
COPY integrations.d/postgresql-config.yml /etc/newrelic-infra/integrations.d/postgresql-config.yml

# 設定ファイルの権限を設定
RUN chmod 644 /etc/newrelic-infra.yml && \
    chmod 644 /etc/newrelic-infra/integrations.d/postgresql-config.yml
