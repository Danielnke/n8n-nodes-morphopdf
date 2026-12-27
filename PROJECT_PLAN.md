# MorphoPDF n8n node

## Version 1.4.0

- [x] Support OCR PDF in Document Management and Redact PDF in Security & Signing.
- [x] Validate reviewed plans, input and delivery constraints and output receipts.
- [x] Preserve existing workflow fields and versioned error handling.
- [x] Add packaged tests for the two operations, including synthetic live OCR after redaction.
- [x] Update [installation and usage](README.md), [endpoint coverage](docs/API_OPERATION_MATRIX.md) and [workflow examples](docs/WORKFLOWS.md).

## Release checks

Use the existing trusted publishing workflow. Compare the downloaded npm package with the tested build, verify the version and integrity, and load it in an isolated n8n installation. Keep the main checkout synchronized with the resulting release commit.
