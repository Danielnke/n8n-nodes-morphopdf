# PDF workflows in n8n

## Compare two versions

Use `n8n-nodes-morphopdf` 1.7.0 or later with the [Compare PDFs API](https://docs.morphopdf.com/api-reference/document-management/compare-pdf).

1. Put the PDFs in separate binary properties called `original` and `revised` on **one item**. If they arrive on different branches, join matching revisions by a shared document ID. Check that both properties survived the join.
2. Select **MorphoPDF → Document Management → Compare PDFs** and choose **Binary Data** for input. Adjust **Original Binary Property** and **Revised Binary Property** if your names differ. Alternatively, choose **URL** and supply two direct public PDF URLs in their respective fields.
3. Choose **Binary Data** for output to pass the report to a file writer without creating a download link. Choose **URL** to get a temporary `downloadUrl` and a `pairs` array for automation. Treat the link as private.
4. In an IF node, route items with `{{ $json.changedPages > 0 }}` to a reviewer. Zero means no visible differences were detected. It does not prove that the source files are identical.

Each report page shows an aligned pair or a page present on only one side. The counts distinguish source lengths (`originalPages`, `revisedPages`), report length (`pageCount`), affected report pages (`changedPages`) and grouped differences (`changeCount`). Check fine print, shifted scans and repeated pages manually.

## Create a registration template

Use `n8n-nodes-morphopdf` 1.6.0 or later with the [PDF Form Creator API](https://docs.morphopdf.com/api-reference/document-management/create-form). A PDF exported by this action is still fillable. Choose the starting point that matches your design.

### From scratch

Select **MorphoPDF → Document Management → PDF Form Creator**. Set **Input Method** to **Blank Pages**. In **Form Fields**, paste the object from **Export design** in the website editor, or supply it with an expression. This example prints a question above a text field on a new US Letter page.

```json
{
  "blank": {
    "size": "letter",
    "labels": [{ "page": 1, "text": "Full name", "bold": true, "x": 0.1, "y": 0.1, "width": 0.5, "height": 0.04 }]
  },
  "fields": [{ "page": 1, "name": "full_name", "type": "text", "x": 0.1, "y": 0.15, "width": 0.5, "height": 0.04 }]
}
```

Set `size` to `a4`, `letter` or `legal`. The defaults are one A4 page, portrait orientation and no printed labels. Use `pages` and `orientation` to change them. Choose binary output for the next node or a URL for a temporary link. Printed labels stay on the page and are excluded from field counts.

### Reuse a starter design

1. In PDF Form Creator, choose **Browse templates**. Select event registration, service invoice, job application, customer feedback or client intake, then choose **Use template**.
2. Customize the questions and artwork. **Select multiple** aligns items or distributes them across the page. The JSON contains their finished positions. Invoice totals are manual.
3. Choose **All fields → Export design**. Use **Blank Pages** and paste the complete object into **Form Fields**. For a design based on an uploaded PDF, keep the original file, switch the node to **Binary Data** or **URL**, and supply the object with `fields` and `artwork`.
4. Use **Binary Data** output for a direct handoff. Review the resulting field and widget counts. A question, image or section adds no answer to these counts.

**Validation** applies to nonempty default values on single-line text fields. Set `validation` to `email`, `date` (YYYY-MM-DD) or `phone`. Set `maxLength` to 1–2,000 for text. The exported PDF uses native character limits and format hints. Check incoming answers separately in the receiving workflow.

Preserve the order of `fields` when editing a design. Each linked question uses a zero-based `fieldIndex`. Images are stored inline in the design. Use PNG or JPEG data URLs up to 1 MiB per decoded file and 2 MiB for all artwork JSON. Treat the design as private if it contains any personal or customer data.

### From an existing PDF

Use an unsigned PDF without existing interactive fields.

1. Download a template from Google Drive into the binary property `source` using the Google Drive node.
2. Choose **MorphoPDF → Document Management → PDF Form Creator** and set **Input Method** to **Binary Data** with property `source`.
3. Paste the array from **Export fields** in the website editor into **Form Fields**. You can also use an expression such as `{{ $json.fields }}`. For a template with the same page geometry and printed labels, try the following layout.

```json
[
  {"name":"applicant","type":"text","page":1,"x":0.1,"y":0.15,"width":0.6,"height":0.05,"required":true},
  {"name":"lunch","type":"checkbox","page":1,"x":0.1,"y":0.28,"width":0.03,"height":0.025},
  {"name":"time","type":"radio","page":1,"x":0.1,"y":0.36,"width":0.03,"height":0.025,"value":"AM"},
  {"name":"time","type":"radio","page":1,"x":0.1,"y":0.43,"width":0.03,"height":0.025,"value":"PM"},
  {"name":"venue","type":"dropdown","page":1,"x":0.1,"y":0.52,"width":0.4,"height":0.05,"options":["Hall A","Hall B"]}
]
```

4. Choose **Binary Data** output in `result`. Check for four fields and five widgets. Upload `result` to a different Drive file. Fill in a copy and reopen it before distributing the template.

Pages start at 1. All four coordinates are fractions of the visible page measured from the top left. Each group uses the same name and unique radio values. Default answers are included in the PDF and exported settings. Keep personal information out of shared templates.

## Available in version 1.5.0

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
node tests/e2e.mjs tmp/n8n-nodes-morphopdf-1.7.0.tgz
```

Use the actual tarball name printed by npm. The default run disables networking and checks invalid page ranges, stale plans, unsupported flatten modes, empty form definitions and invalid numbering settings inside n8n.

To test PDF Form Creator without a hosted API, use the sibling `web-app` checkout with its dependencies installed. Set `CREATE_FORM_PYTHON` to the interpreter with the image's PyMuPDF version. Run `node tests/form-schema.mjs` and `node tests/form-local.mjs` after the node build. You can pass an unpacked local package directory as the first argument to the latter. This routes the action through the local v1 handlers and isolated converter using synthetic authorization and storage. It checks inline and link output in a separate PDF library. Use `node tests/compatibility.mjs path/to/unpacked-1.6.0` to compare 236 saved control combinations.

For Compare PDFs, set `COMPARE_PYTHON` to a Python interpreter with PyMuPDF and NumPy. Run `node tests/compare-schema.mjs` and `node tests/compare-local.mjs`. The second command accepts the unpacked package directory. It exercises all four combinations of binary and URL delivery with the local v1 handlers, converter and simulated remote file storage. After building the web app, run `node tests/compare-http.mjs` with the same optional package directory to send the node’s multipart request over loopback HTTP through Next middleware. Run this separately from the browser tests on ports 39831 and 39832.

For live tests, set `MORPHOPDF_API_KEY` securely in the parent environment. Use a dedicated test account. The container imports the credential into temporary storage. Only generated fixtures, workflow definitions and output files are saved under `tmp/`.

| Extra arguments to the last command | Processing requests | What the test checks |
| --- | --- | --- |
| `--live --compare` | 1 | Join two binary files on one item and check the resulting page alignment, highlight placement and inserted sheet. |
| `--live --forms` | 2 | Build a form from scratch and add fields to an existing PDF. Check searchable text, field and widget counts, defaults, character limits and saving an answer. |
| `--live --page-tools` | 4 | Number a four-page packet, leave the cover and final page alone, mirror the two numbered footers, flatten the numbered document and verify each selective mode on the original. Check extracted text, rendered pages, links, fields and markup. |
| `--live` | 3 | Recognize the first page of a scan, redact a sentence and repeat OCR. The remaining text must stay readable and the marked words must stay absent. |

The live tests use synthetic files and binary delivery. The unit tests also cover all four binary and URL combinations for each new action.
