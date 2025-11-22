'use strict'

/**
 * New Relic agent configuration.
 *
 * See lib/config/default.js in the agent distribution for a more complete
 * description of configuration variables and their potential values.
 */
exports.config = {
  /**
   * Array of application names.
   */
  app_name: [process.env.NEW_RELIC_APP_NAME || 'PostgreSQL-Monitoring-WebApp'],
  /**
   * Your New Relic license key.
   */
  license_key: process.env.NEW_RELIC_LICENSE_KEY || 'your_license_key_here',
  /**
   * This setting controls distributed tracing.
   * Distributed tracing lets you see the path that a request takes through your
   * distributed system. Enabling distributed tracing changes the behavior of some
   * New Relic features, so carefully consult the transition guide before you enable
   * this feature: https://docs.newrelic.com/docs/transition-guide-distributed-tracing
   * Default is true.
   */
  distributed_tracing: {
    /**
     * Enables/disables distributed tracing.
     *
     * @env NEW_RELIC_DISTRIBUTED_TRACING_ENABLED
     */
    enabled: true
  },
  /**
   * Logging configuration
   */
  logging: {
    /**
     * Level at which to log. 'trace' is most useful to New Relic when diagnosing
     * issues with the agent, 'info' and higher will impose the least overhead on
     * production applications.
     */
    level: process.env.NEW_RELIC_LOG_LEVEL || 'info',
    /**
     * Where to put the log file -- by default just logs to stdout
     */
    filepath: 'stdout'
  },
  /**
   * When true, all request headers except for those listed in attributes.exclude
   * will be captured for all traces, unless otherwise specified in a destination's
   * attributes include/exclude lists.
   */
  allow_all_headers: true,
  /**
   * Attributes configuration
   */
  attributes: {
    /**
     * Prefix of attributes to exclude from all destinations. Allows * as wildcard
     * at end.
     */
    exclude: [
      'request.headers.cookie',
      'request.headers.authorization',
      'request.headers.proxyAuthorization',
      'request.headers.setCookie*',
      'request.headers.x*',
      'response.headers.cookie',
      'response.headers.authorization',
      'response.headers.proxyAuthorization',
      'response.headers.setCookie*',
      'response.headers.x*'
    ]
  },
  /**
   * Transaction tracer configuration
   */
  transaction_tracer: {
    /**
     * Whether to collect & submit slow transaction traces to New Relic. The
     * instrumentation is loaded regardless of this setting, as it's necessary
     * to gather metrics. Disable the agent to prevent the instrumentation from
     * loading.
     */
    enabled: true,
    /**
     * Threshold (in milliseconds) at which a transaction trace will be generated.
     * Lowered for demo purposes to capture more traces.
     */
    transaction_threshold: 500
  },
  /**
   * Slow SQL configuration
   */
  slow_sql: {
    /**
     * Enables/disables slow SQL capturing and reporting.
     */
    enabled: true,
    /**
     * Sets the maximum number of slow SQL queries to be collected per harvest cycle.
     */
    max_samples: 10
  },
  /**
   * Database instrumentation configuration
   */
  datastore_tracer: {
    /**
     * Enables/disables database query collection.
     */
    database_name_reporting: {
      enabled: true
    },
    instance_reporting: {
      enabled: true
    }
  },
  /**
   * Database monitoring configuration
   * これによりAPMとPostgreSQL Integrationが連携します
   */
  database_monitoring: {
    enabled: true
  },
  /**
   * Database monitoring configuration (for Query Performance monitoring)
   */
  application_logging: {
    enabled: true,
    forwarding: {
      enabled: true
    },
    metrics: {
      enabled: true
    }
  },
  /**
   * Database tracer configuration
   */
  transaction_events: {
    /**
     * Maximum number of transaction events to be sent per harvest cycle.
     */
    max_samples_stored: 10000
  },
  /**
   * Error collector configuration
   */
  error_collector: {
    /**
     * Enables/disables error collection.
     */
    enabled: true,
    /**
     * List of HTTP error status codes the error collector should ignore.
     */
    ignore_status_codes: [404]
  }
}
