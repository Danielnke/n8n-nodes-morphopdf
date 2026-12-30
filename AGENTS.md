# MorphoPDF community node

Use [README.md](README.md) for user behavior and the [operation matrix](docs/API_OPERATION_MATRIX.md) for the v1 contracts. Verify changes against the hosted API and the matching web app handlers.

- Preserve node type, credential name, action IDs, field names, defaults, item pairing and version 1 error behavior. Use native n8n controls and binary storage helpers.
- For Compare PDFs, run `node tests/compare-schema.mjs` and `node tests/compare-local.mjs` against the sibling web app. Review the shared contract before regenerating with `--write`. Keep original and revised on one item in that order. Check both input and output methods, result counts, unchanged pairs, node versions and failures. Verify the hosted endpoint before publishing. Use a temporary test credential for the packaged `--live --compare` workflow and inspect both versions in the report.
- For PDF Form Creator, run `node tests/form-schema.mjs` and `node tests/form-local.mjs` with the sibling web-app checkout. Regenerate the validation snapshot with `node tests/form-schema.mjs --write` after reviewing changes to the shared website contract. Check blank page designs and source PDFs with linked labels and artwork. Exercise validation, binary and URL delivery, and legacy field arrays. Preserve the distinct field and widget counts and exclude printed labels from both. For an authorized release run the packaged `--live --forms` workflow against the hosted API with a dedicated test key.
- For Add Page Numbers and Flatten PDF, keep both delivery methods and the four result fields aligned with the [operation matrix](docs/API_OPERATION_MATRIX.md). Test the controls and error behavior on both node versions. Run the packaged `--live --page-tools` workflow with a dedicated test key for an authorized release.
- Authenticate only against the MorphoPDF API. Do not forward credentials to an input or download URL. OCR and redaction only accept PDF uploads and return binary data directly.
- Use synthetic files and ephemeral credentials for [integration checks](docs/WORKFLOWS.md#reproduce-the-integration-test). Never commit credentials, payloads or generated workflow outputs.
- Run `npm test`, `npm run lint`, `npm pack --dry-run` and the packaged n8n checks for releases. Keep each code file within 500 lines.
- A push to main triggers npm publication and an automatic version commit. Confirm the intended version and inspect the resulting npm tarball when authorized to publish.
- Update the README, operation matrix, changelog and project plan alongside behavior changes.
