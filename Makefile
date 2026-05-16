SHELL := /bin/bash

.PHONY: help db-up db-down db-seed setup dev preview test prices-daily analyze-html

help:
	@echo "Usage:"
	@echo "  make setup"
	@echo "  make dev"
	@echo "  make test"
	@echo "  make prices-daily"
	@echo "  make analyze-html FILE=snapshots/vendor-page.html BASE_PACKAGE_SIZE=20錠"

db-up:
	docker compose up -d

db-down:
	docker compose down

db-seed:
	npm run db:setup

setup: db-up db-seed

dev:
	npm run dev

preview:
	npm run preview

test:
	npm test

prices-daily:
	npm run prices:daily

analyze-html:
ifndef FILE
	$(error FILE is required. Example: make analyze-html FILE=snapshots/vendor-page.html BASE_PACKAGE_SIZE=20錠)
endif
ifeq ($(strip $(BASE_PACKAGE_SIZE)),)
	npm run prices:analyze-html -- "$(FILE)"
else
	npm run prices:analyze-html -- "$(FILE)" "--base-package-size=$(BASE_PACKAGE_SIZE)"
endif
