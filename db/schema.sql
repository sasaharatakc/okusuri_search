CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT,
  display_name TEXT,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'operator', 'admin')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE product_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id UUID REFERENCES product_categories(id) ON DELETE SET NULL,
  slug TEXT NOT NULL UNIQUE,
  short_label TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL,
  description_text TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  generic_name TEXT NOT NULL,
  brand_name TEXT,
  display_name TEXT NOT NULL,
  summary_text TEXT,
  dosage_form TEXT,
  strength_text TEXT,
  package_size_text TEXT,
  manufacturer_name TEXT,
  origin_country TEXT,
  warning_text TEXT,
  primary_image_url TEXT,
  compliance_status TEXT NOT NULL DEFAULT 'pending' CHECK (compliance_status IN ('pending', 'approved', 'blocked')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE product_aliases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  alias_text TEXT NOT NULL,
  alias_type TEXT NOT NULL CHECK (alias_type IN ('generic', 'brand', 'phonetic', 'search')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX product_aliases_unique_alias
  ON product_aliases (product_id, alias_text, alias_type);

CREATE TABLE product_category_links (
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES product_categories(id) ON DELETE CASCADE,
  PRIMARY KEY (product_id, category_id)
);

CREATE TABLE vendors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  homepage_url TEXT NOT NULL,
  country_code CHAR(2),
  shipping_policy_text TEXT,
  payment_methods JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  legal_review_status TEXT NOT NULL DEFAULT 'pending' CHECK (legal_review_status IN ('pending', 'approved', 'blocked')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE vendor_scrape_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id UUID NOT NULL UNIQUE REFERENCES vendors(id) ON DELETE CASCADE,
  default_prompt TEXT,
  extraction_schema JSONB NOT NULL DEFAULT '{}'::jsonb,
  scrape_options JSONB NOT NULL DEFAULT '{}'::jsonb,
  map_options JSONB NOT NULL DEFAULT '{}'::jsonb,
  crawl_options JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE vendor_listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id UUID NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  source_url TEXT NOT NULL,
  source_url_hash TEXT NOT NULL,
  vendor_sku TEXT,
  source_product_name TEXT NOT NULL,
  package_size_text TEXT,
  currency_code CHAR(3) NOT NULL DEFAULT 'JPY',
  matching_status TEXT NOT NULL DEFAULT 'pending' CHECK (matching_status IN ('pending', 'matched', 'rejected')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX vendor_listings_unique_vendor_product_url_hash
  ON vendor_listings (vendor_id, product_id, source_url_hash);

CREATE INDEX vendor_listings_product_active_idx
  ON vendor_listings (product_id, is_active);

CREATE TABLE crawl_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id UUID REFERENCES vendors(id) ON DELETE SET NULL,
  run_type TEXT NOT NULL CHECK (run_type IN ('map', 'scrape', 'crawl', 'daily-price-job')),
  status TEXT NOT NULL CHECK (status IN ('queued', 'running', 'completed', 'failed', 'partial')),
  firecrawl_job_id TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ,
  requested_count INTEGER NOT NULL DEFAULT 0,
  success_count INTEGER NOT NULL DEFAULT 0,
  failure_count INTEGER NOT NULL DEFAULT 0,
  summary_json JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE crawl_job_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  crawl_job_id UUID NOT NULL REFERENCES crawl_jobs(id) ON DELETE CASCADE,
  vendor_listing_id UUID REFERENCES vendor_listings(id) ON DELETE SET NULL,
  source_url TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('queued', 'running', 'completed', 'failed')),
  http_status INTEGER,
  error_code TEXT,
  error_message TEXT,
  raw_response JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ
);

CREATE INDEX crawl_job_items_job_status_idx
  ON crawl_job_items (crawl_job_id, status);

CREATE TABLE price_observations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  vendor_id UUID NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
  vendor_listing_id UUID NOT NULL REFERENCES vendor_listings(id) ON DELETE CASCADE,
  crawl_job_item_id UUID REFERENCES crawl_job_items(id) ON DELETE SET NULL,
  observed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  currency_code CHAR(3) NOT NULL DEFAULT 'JPY',
  item_price NUMERIC(12, 2) NOT NULL,
  shipping_price NUMERIC(12, 2),
  total_price NUMERIC(12, 2) GENERATED ALWAYS AS (item_price + COALESCE(shipping_price, 0)) STORED,
  stock_status TEXT,
  dispatch_eta_text TEXT,
  package_size_text TEXT,
  extracted_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  source_updated_text TEXT
);

CREATE INDEX price_observations_listing_observed_idx
  ON price_observations (vendor_listing_id, observed_at DESC);

CREATE INDEX price_observations_product_observed_idx
  ON price_observations (product_id, observed_at DESC);

CREATE TABLE price_change_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  vendor_id UUID NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
  vendor_listing_id UUID NOT NULL REFERENCES vendor_listings(id) ON DELETE CASCADE,
  previous_observation_id UUID REFERENCES price_observations(id) ON DELETE SET NULL,
  current_observation_id UUID NOT NULL REFERENCES price_observations(id) ON DELETE CASCADE,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  change_type TEXT NOT NULL CHECK (change_type IN ('price_up', 'price_down', 'shipping_changed', 'stock_changed', 'first_seen')),
  previous_total_price NUMERIC(12, 2),
  current_total_price NUMERIC(12, 2),
  diff_amount NUMERIC(12, 2),
  diff_percent NUMERIC(8, 2),
  is_notified BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX price_change_events_product_changed_idx
  ON price_change_events (product_id, changed_at DESC);

CREATE TABLE notification_channels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  channel_type TEXT NOT NULL CHECK (channel_type IN ('email', 'slack', 'line', 'webpush')),
  destination TEXT NOT NULL,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE alert_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  vendor_id UUID REFERENCES vendors(id) ON DELETE CASCADE,
  threshold_percent NUMERIC(8, 2) NOT NULL DEFAULT 0,
  notify_on_price_down BOOLEAN NOT NULL DEFAULT TRUE,
  notify_on_price_up BOOLEAN NOT NULL DEFAULT FALSE,
  notify_on_restock BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  alert_rule_id UUID REFERENCES alert_rules(id) ON DELETE SET NULL,
  price_change_event_id UUID REFERENCES price_change_events(id) ON DELETE SET NULL,
  channel_type TEXT NOT NULL CHECK (channel_type IN ('email', 'slack', 'line', 'webpush')),
  status TEXT NOT NULL CHECK (status IN ('queued', 'sent', 'failed', 'cancelled')),
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX notifications_user_status_created_idx
  ON notifications (user_id, status, created_at DESC);

CREATE TABLE matching_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_listing_id UUID NOT NULL REFERENCES vendor_listings(id) ON DELETE CASCADE,
  suggested_product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  confidence_score NUMERIC(5, 2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  notes TEXT
);

CREATE TABLE compliance_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  vendor_listing_id UUID REFERENCES vendor_listings(id) ON DELETE CASCADE,
  review_type TEXT NOT NULL CHECK (review_type IN ('product', 'listing', 'copy', 'comparison')),
  status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  notes TEXT
);

CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  action_type TEXT NOT NULL,
  diff_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
