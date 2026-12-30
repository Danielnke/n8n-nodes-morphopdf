# MorphoPDF n8n node

## Version 1.7.0 — Compare PDFs

- [x] Support two ordered binary properties or URLs on one item and both delivery methods.
- [x] Test the node against the local API and converter. Check the shared response schema and compatibility with 1.6.0.
- [x] Add a packaged `--live --compare` workflow to check input order, paired highlights, inserted sheets and unchanged pages against the hosted API.

## Version 1.6.0 — PDF Form Creator

- [x] Create a fillable form from blank pages and printed labels using an exported design.
- [x] Reuse all five starter designs, keep linked labels and graphics, validate text formats and character limits, and preserve saved field arrays.
- [x] Accept website field templates, expressions, binary or URL input and both output types.
- [x] Test all four field types, invalid templates, item pairing, saved workflow settings and local API results.
- [x] Add a hosted integration check for both standalone designs and uploaded PDFs. Verify field values and counts in the installed package.

## Version 1.5.0

### Flatten PDF

- [x] Add the three whole-document modes and return field and annotation counts with binary and URL results.
- [x] Check mode selection, input and output combinations, failed items, incomplete receipts and saved workflow compatibility.
- [x] Verify the hosted endpoint on a synthetic form. Check that selective modes keep the other category interactive.

### Add Page Numbers

- [x] Map native n8n fields to the page numbering endpoint, including inline binary output and temporary links.
- [x] Test all four input and output combinations and compare existing fields with 1.4.0.
- [x] Test the packaged action against the hosted API. Verify the cover, selective numbering, mirrored positions and a second step using Flatten PDF.

See the [workflow examples and release tests](docs/WORKFLOWS.md) and [API operation matrix](docs/API_OPERATION_MATRIX.md).

## Version 1.4.0

- [x] Support OCR PDF in Document Management and Redact PDF in Security & Signing.
- [x] Validate reviewed plans, input and delivery constraints and output receipts.
- [x] Preserve existing workflow fields and versioned error handling.
- [x] Add packaged tests for the two operations, including synthetic live OCR after redaction.
- [x] Update [installation and usage](README.md), [endpoint coverage](docs/API_OPERATION_MATRIX.md) and [workflow examples](docs/WORKFLOWS.md).

## Release checks

Use the existing trusted publishing workflow. Compare the downloaded npm package with the tested build, verify the version and integrity, and load it in an isolated n8n installation. Keep the main checkout synchronized with the resulting release commit.
