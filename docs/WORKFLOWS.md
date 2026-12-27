# OCR and redaction in n8n

Install `n8n-nodes-morphopdf` version 1.4.0 or newer and select a MorphoPDF API credential. Test with a synthetic, unsigned PDF first. These actions run once per input item. Each processing call can consume one monthly request, including an unsuccessful submission.

## Route a scanned document

| Step | Configuration | What to check |
| --- | --- | --- |
| Read the file | Use a file-producing node with binary property `source` | The item has a PDF under Binary → source. |
| MorphoPDF | Document Management → OCR PDF. Input `source`, page range `1,3-5`, output `searchable` | The output PDF keeps the whole document. Four pages were selected. |
| IF | Test whether `{{ $json.unreadablePages }}` is greater than zero | Send partly readable results for review. |
| Save the PDF | Use binary field `searchable` | Search for a known phrase on a selected page. |

Leave the range blank to recognize all pages. Existing searchable pages may be skipped. The sum of `processedPages`, `skippedPages` and `unreadablePages` is `selectedPages`. The current engine recognizes printed English. [OCR PDF API](https://docs.morphopdf.com/api-reference/document-management/ocr-pdf)

## Produce a searchable redacted copy

1. Review the exact source PDF and record its SHA-256 digest, every page's geometry and the rectangles to remove. The [API example](https://docs.morphopdf.com/api-reference/security/redact-pdf) shows how to get the displayed page dimensions. Use the same reviewed bytes for the upload.
2. Supply the reviewed document in binary field `source` and the matching plan in JSON field `redactionPlan` on the same item. If combining branches, match an immutable document identifier and check the digest. Avoid joining by list position.
3. In **Security & Signing → Redact PDF**, select `source`, use the expression `{{ JSON.stringify($json.redactionPlan) }}` for **Redaction Plan**, and set the output field to `clean`.
4. Check the `redactedMarks` and `pageCount` fields. Keep the output `sha256` with the reviewed result if your process requires a verification record.
5. For selectable text, pass only `clean` to **Document Management → OCR PDF**. Leave the range blank. Save the resulting PDF from your chosen output field. Inspect each page before sharing.

The approved areas become solid black in a new image-only PDF. Repeated content outside those areas stays visible. OCR after redaction can recognize the visible remainder. A document processed by OCR before redaction has different bytes and needs its own review and plan.

## Recovery and storage

- **Stop Workflow** is the version 2 default. With **Continue**, check for `errorCode` or a missing binary file before sending anything downstream. Keep a separate route for failed items. Never forward the original as a fallback for failed redaction.
- **SOURCE_MISMATCH** means the document or layout differs from the plan. Reopen the source and repeat review. **INVALID_PLAN** indicates invalid fields, dimensions or marks.
- **ALREADY_SEARCHABLE** and **OCR_TEXT_NOT_FOUND** return no new PDF. Inspect the input to that OCR step.
- Protect workflow execution history, pinned data, shared credentials and file storage. A direct response prevents creation of a hosted result link. n8n and earlier nodes can still retain source files, plans and processed files.
- Review [active limits](https://api.morphopdf.com/v1/config) under `ocrPdf` and `redactPdf` before a batch. Avoid repeated retries for invalid documents or plans.

## Reproduce the integration test

Use Node.js with npm, Docker and Python with PyMuPDF installed. Set `PYTHON` to the Python executable when it is not named `python3`. The test runs an ephemeral n8n 2.49.9 container with a synthetic scan and a new database. No existing workflows are modified.

```sh
npm ci
npm test
npm run lint
mkdir -p tmp
npm pack --pack-destination tmp
node tests/e2e.mjs tmp/n8n-nodes-morphopdf-1.4.0.tgz
```

Use the actual tarball name printed by npm. The default run disables networking and checks rejected page ranges and stale plans in n8n. To test the hosted API, set `MORPHOPDF_API_KEY` securely in the parent environment and append `--live` to the last command. The live run uploads generated test PDFs and makes three processing requests. A credential import runs in temporary storage. Only synthetic fixtures, workflow definitions and results are saved under `tmp/`.

The live run checks OCR on page 1, redaction of the first sentence, and repeat OCR of the resulting document. It requires the unmarked sentence and second page to remain readable. The marked text must stay absent. These are synthetic regression tests. They do not measure recognition accuracy on other documents.
