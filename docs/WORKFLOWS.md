# PDF workflows in n8n

Use `n8n-nodes-morphopdf` 1.5.0 or later for the next two actions. Both process one PDF per item. The default input and output use URLs. Choose **Binary Data** on both ends of a connection to pass a file without creating a temporary link.

## Flatten a completed form

1. Read the saved, unsigned PDF into the binary field `source`. Keep the editable copy.
2. Select **Document Management → Flatten PDF**, **Binary Data** input and the `source` field.
3. Set **Flatten** to **Form Fields Only** for completed answers. Choose **Annotations Only** for visible review marks or **Fields and Annotations** to include both. The action processes every page.
4. Choose **Binary Data** output and set the output property to `final`. Connect a file writer to `final` and verify that `{{ $json.fieldsFlattened }}` matches the expected number of form fields. A radio group counts once.
5. Reopen the saved PDF and check its answers. If the workflow needs a temporary link instead, choose **URL** output and use `{{ $json.downloadUrl }}`.

With **Continue** enabled, branch on `errorCode` before downstream processing. A form with no matching objects returns `NOTHING_TO_FLATTEN`. For `UNSUPPORTED_APPEARANCE`, inspect the saved form values, clipping and any comments that only appear in popups. Flattening does not redact hidden information.

## Number a merged report

1. Finish merging and organizing the report. Return the PDF as binary field `report`.
2. Connect **Document Management → Add Page Numbers**. Set **Input Method** to **Binary Data** and **Input Binary Property** to `report`.
3. For a six-page report, choose **Page 1 of 10**, set **Pages** to `2-4,6` and **Start Number** to `5`. Leave **Position** at **Bottom Center**.
4. Choose **Binary Data** and name the output field `numbered`. The labels should read “Page 5 of 8” through “Page 8 of 8” on the four selected pages. Pages 1 and 5 stay unnumbered.
5. Check `pageCount`, `pagesNumbered` and `adjustedPages` before forwarding `numbered`. Place numbering before digital signing.

## Pass the result to another tool

Connect **Add Page Numbers** to **Flatten PDF** to finish a form packet. Pass the `numbered` binary field from the first action to the second and save the flattened output as `final`. If the source may have no fields or annotations, handle `NOTHING_TO_FLATTEN` by routing the numbered PDF to your file writer.

For URL-based workflows, select **URL** as the first node's output and the next node's input. Set **File URL** to `{{ $json.downloadUrl }}` and process it before `urlExpiresAt`. Anyone with the temporary link can read the PDF. Keep it out of logs. Both nodes return `pageCount` and `outputSize` in bytes. Binary responses also include the original API headers in `metadata`.

## OCR and redaction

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

Use Node.js with npm, Docker and Python with PyMuPDF installed. Set `PYTHON` to the Python executable when it is not named `python3`. The test runs an ephemeral n8n 2.49.9 container with generated documents and a new database. No existing workflows are modified.

```sh
npm ci
npm test
npm run lint
mkdir -p tmp
npm pack --pack-destination tmp
node tests/e2e.mjs tmp/n8n-nodes-morphopdf-1.5.0.tgz
```

Use the actual tarball name printed by npm. The default run disables networking and checks invalid page ranges, stale plans, unsupported flatten modes and invalid numbering settings inside n8n.

For live tests, set `MORPHOPDF_API_KEY` securely in the parent environment. Use a dedicated test account. The container imports the credential into temporary storage. Only generated fixtures, workflow definitions and output files are saved under `tmp/`.

| Extra arguments to the last command | Processing requests | What the test checks |
| --- | --- | --- |
| `--live --page-tools` | 4 | Number a four-page packet, leave the cover and final page alone, mirror the two numbered footers, flatten the numbered document and verify each selective mode on the original. Check extracted text, rendered pages, links, fields and markup. |
| `--live` | 3 | Recognize the first page of a scan, redact a sentence and repeat OCR. The remaining text must stay readable and the marked words must stay absent. |

The live tests use synthetic files and binary delivery. The unit tests also cover all four binary and URL combinations for each new action.
