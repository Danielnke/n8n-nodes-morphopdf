# MorphoPDF for n8n

Use MorphoPDF in n8n to make scans searchable, redact sensitive areas, edit documents and convert files. The node sends files to the [MorphoPDF public API](https://docs.morphopdf.com/api-reference).

**New in 1.7.0** — [Compare PDFs](https://docs.morphopdf.com/api-reference/document-management/compare-pdf) matches pages across two revisions, highlights visible changes and produces a side-by-side PDF report. Use the [website](https://morphopdf.com/compare-pdf) to review individual changes interactively.

**Available since 1.6.0** — [PDF Form Creator](https://docs.morphopdf.com/api-reference/document-management/create-form) makes fillable forms from blank pages or an existing PDF. Reuse a [design from the editor](https://morphopdf.com/pdf-form-creator) with printed questions, images, sections and field rules.

**Available since 1.5.0** — [Add Page Numbers](https://docs.morphopdf.com/api-reference/document-management/add-page-numbers) and [Flatten PDF](https://docs.morphopdf.com/api-reference/document-management/flatten-pdf) are available under **Document Management**. Both accept binary files or direct URLs and return either a PDF or a temporary download link.

## Install and connect

1. In a self-hosted n8n instance, open **Settings → Community Nodes → Install**.
2. Enter `n8n-nodes-morphopdf` and install the package.
3. In your [MorphoPDF dashboard](https://morphopdf.com/dashboard), create an API key.
4. In n8n, select **MorphoPDF API** credentials and enter your key. It starts with `pk_`.

If you already use MorphoPDF, update the community package to 1.7.0 or later. Existing workflows keep their operation IDs, credentials, field names and error handling. The package version is independent of the node version shown in a saved workflow.

The credential test uses `GET /v1/rate-limit-status` without consuming processing quota. Processing requests can count against your monthly quota even if a file is rejected. [Authentication and quotas](https://docs.morphopdf.com/authentication)

## Operations

| Resource | Actions |
| --- | --- |
| Document Management | Add Page Numbers, Compare PDFs, Compress, Crop, Edit, Flatten PDF, Generate PDF Previews, Merge, OCR PDF, Organize, PDF Form Creator, Rotate, Split, and Watermark |
| PDF to Format | PDF to Excel, PDF to Image, PDF to PowerPoint, and PDF to Word |
| Format to PDF | Excel, HTML, Image, Markdown, PowerPoint, and Word to PDF, plus Scan Excel Workbook |
| Security & Signing | Protect, Redact PDF, Sign, and Unlock |

**Edit PDF** requires a Pro or Business API key. **Merge PDF** supports up to 5 files on Free and 100 on Pro or Business. Check the API reference for current size and page limits for each action. [Public API reference](https://docs.morphopdf.com/api-reference)

## Pass files between nodes

- **OCR PDF and Redact PDF** always use binary input and output, with `data` as both defaults. They upload one PDF per item to MorphoPDF. Neither action accepts a URL or creates a result link.
- **Compare PDFs** takes two binary properties on the same item, `original` and `revised` by default, or two direct URLs. See [Compare two versions](https://github.com/Danielnke/n8n-nodes-morphopdf/blob/v1.7.0/docs/WORKFLOWS.md#compare-two-versions) for setup and change counts.
- For other file operations, choose **Binary Data** to take a file from a previous node. The default input binary property is `data`. To combine files with Merge or Image to PDF, enter the comma-separated names of the binary properties in the desired order. In version 2, Merge can also collect the same binary property across incoming items. Leave its property list blank to use `data`.
- Choose **URL** for a direct, publicly accessible file URL. For Markdown to PDF, a URL must return the Markdown source. HTML to PDF also accepts inline HTML.
- Set **Output Type** to **Binary Data** to use the result in another file operation. Its default output binary property is `data`. For example, connect **Rotate PDF** to **Compress PDF** and use binary `data` on both nodes.
- Choose **URL** to receive a temporary `downloadUrl`. Use it exactly as returned and before `urlExpiresAt`, when provided. To download it in an HTTP Request node, set **Authentication** to **None**. The link itself grants access to the result.
- **Generate PDF Previews**, **Scan Excel Workbook**, and **PDF to Excel → Detect** return JSON data directly. Split PDF returns a ZIP for binary output and a ZIP link plus per-file details for URL output.

Binary output includes the filename, MIME type, and byte size. Operation headers such as page count and request ID appear under `metadata` when the API supplies them. URL output retains the operation's result fields.

## Create a reusable PDF form

Select **Document Management → PDF Form Creator**. To build from scratch, select **Blank Pages** under **Input Method** and paste the complete JSON from **Export design** into **Form Fields**. The design includes page settings, printed questions, fields, optional images, dividers and section backgrounds. The editor also includes event registration, service invoice, job application, customer feedback and client intake templates. A field array alone uses a single portrait A4 page.

For **Binary Data** or **URL** input, provide an unsigned PDF without existing fields. In **Form Fields**, paste the array from **Export fields** or a saved **Export design** object with `fields` and `artwork`. An expression such as `{{ $json.fields }}` works for field arrays. Pass the entire object for a design with artwork. Keep the original PDF and the exported field list together. Saved designs can include answer defaults and embedded images. Keep them private. The node checks default email, phone and date formats and character limits before upload. Recipients’ PDF viewers can vary in how they handle format hints.

Choose **Binary Data** to pass a fillable PDF to another node or **URL** for a temporary download link. The item includes `pageCount`, `fieldCount`, `widgetCount` and `outputSize`. Multiple buttons in a radio group share one field. Save a completed copy before sending it to Flatten PDF.

## Make a completed form static

Select **Document Management → Flatten PDF**. Choose **Form Fields Only** to keep reviewer markup editable, **Annotations Only** to keep the fields fillable, or **Fields and Annotations** for both. The choice applies to every page. Keep the original for corrections and flatten before digitally signing.

Both output types include `pageCount`, `fieldsFlattened`, `annotationsFlattened` and `outputSize`. For a direct file, choose **Binary Data**. A PDF with no matching items returns `NOTHING_TO_FLATTEN`. Route these items explicitly if you want to keep an already static input. Flattening leaves existing text visible and searchable. Use **Redact PDF** to remove sensitive content. [Workflow example](https://github.com/Danielnke/n8n-nodes-morphopdf/blob/main/docs/WORKFLOWS.md#flatten-a-completed-form)

## Number a report

Choose **Document Management → Add Page Numbers**. To leave a report cover blank, enable **Skip First Page** and set **Start Number** to 1. Choose **Page 1 of 10** for a label that includes the last number. The example in the menu shows the format. The API calculates the actual numbers from your selection.

For double-sided printing, use **Bottom Right** and **Mirror Even Pages**. Check the side and vertical margins in points under **Appearance**. Use a binary output for a direct file or URL for a temporary link. Both output types include `pageCount`, `pagesNumbered`, `adjustedPages` and `outputSize` in bytes. A nonzero `adjustedPages` count means the PDF required smaller margins or type. [Workflow example](https://github.com/Danielnke/n8n-nodes-morphopdf/blob/main/docs/WORKFLOWS.md#number-a-merged-report)

## Number and flatten a packet

Connect **Add Page Numbers → Flatten PDF**. On the first node, choose **Binary Data** output and name the output property `numbered`. On the second, choose **Binary Data** input, set **Input Binary Property** to `numbered`, then select **Fields and Annotations**. Set **Output Type** to **Binary Data** to send the final PDF to a file writer. This workflow uses two API requests per item and creates no download links.

## Make a scanned PDF searchable

1. Connect a node that supplies a PDF file. For a URL, fetch the PDF first with **HTTP Request** set to return a file.
2. Choose **Document Management → OCR PDF**. Set **Input Binary Property** to the incoming field name.
3. Leave **Page Range** blank for all pages or enter a selection such as `1,3-5`. Pages start at 1 and ranges include both ends.
4. Set **Output Binary Property** to a name such as `searchable`. Use that field on the next node to read `searchable.pdf`.

OCR recognizes printed English. It keeps all pages in order, including unselected pages. The output JSON contains `pageCount`, `selectedPages`, `processedPages`, `skippedPages` and `unreadablePages`. Inspect hard-to-read pages before relying on extracted text. This action produces a PDF. Use **PDF to Word** for a DOCX.

The [OCR API](https://docs.morphopdf.com/api-reference/document-management/ocr-pdf) accepts up to 50 MiB and 150 pages, with up to 30 pages needing recognition. If the response is `ALREADY_SEARCHABLE` or `OCR_TEXT_NOT_FOUND`, keep the original. Neither error supplies a new file.

## Redact reviewed areas

Choose **Security & Signing → Redact PDF**. Supply the exact binary PDF you reviewed. Paste the version 1 JSON into **Redaction Plan** or use an expression such as `{{ JSON.stringify($json.redactionPlan) }}` when the incoming item holds a reviewed plan object. Set the output field to a name such as `redacted`.

The [Redact PDF reference](https://docs.morphopdf.com/api-reference/security/redact-pdf) includes a runnable example for getting the digest and page geometry. This example shows the plan for a single 612 × 792 point page. Replace the placeholder with the reviewed PDF’s lowercase SHA-256 digest and supply your own rectangles.

```json
{
  "version": 1,
  "sourceSha256": "REPLACE_WITH_64_LOWERCASE_HEX_CHARACTERS",
  "pages": [{ "width": 612, "height": 792, "rotation": 0 }],
  "marks": [{ "page": 1, "x0": 0.1, "y0": 0.2, "x1": 0.6, "y1": 0.3 }]
}
```

Include every page in order. Measure width and height after cropping and intrinsic rotation. Use one-based page numbers and fractions from the visible top left. The sample covers 10% to 60% across and 20% to 30% down. Review every occurrence, including duplicates and scans. Keep a margin around the text. The service accepts up to 25 MiB, 50 pages, 500 marks and a 128 KiB plan.

The node checks the source digest before uploading and verifies the output size, SHA-256 digest, page count and mark count before returning `redacted.pdf`. The JSON includes `pageCount`, `redactedMarks` and the output `sha256`. A `SOURCE_MISMATCH` requires a fresh review. Never replace a digest automatically to make a stale plan pass.

**All pages become images.** The result loses selectable text, source metadata, links and interactive fields. Unmarked information stays visible. Inspect the result before sharing. To restore search on the remaining text, connect **Redact PDF → OCR PDF**, using the redacted output field as the OCR input. Review your n8n execution history and binary storage policies because earlier nodes can retain the original.

## Edit a PDF

1. Choose **Document Management → Edit PDF**.
2. Select a PDF from binary data or enter its URL.
3. Choose **Media** coordinates for PDF units from the top left of the unrotated page, or **Visible** coordinates for fractions of the displayed page.
4. Paste an array of edits into **Edits**. The example below adds text in **Media** coordinates. Page numbering starts at 1.

```json
[
  {
    "type": "text",
    "page": 1,
    "position": { "x": 60, "y": 72 },
    "data": { "text": "Reviewed", "fontSize": 12, "color": "#234978" }
  }
]
```

The Edit PDF reference describes adding text, shapes, highlights, drawings and images, and replacing supported text runs. [Edit PDF](https://docs.morphopdf.com/api-reference/document-management/edit-pdf)

## Handle errors

For multi-item workflows, use **Settings → On Error → Continue** to return a paired error item for each failed file and continue processing. Errors include the API code, HTTP status, and request ID when available. Use the request ID when contacting MorphoPDF support.

Previously saved version 1 nodes keep their existing error behavior. New version 2 nodes stop on errors by default and honor the workflow's Continue setting. The credential name, operation IDs, and binary property names are the same in both versions.

## Links

- [Workflow examples and verification](https://github.com/Danielnke/n8n-nodes-morphopdf/blob/main/docs/WORKFLOWS.md)
- [MorphoPDF API reference](https://docs.morphopdf.com/api-reference)
- [MorphoPDF support](mailto:contact@morphopdf.com)
- [n8n community](https://community.n8n.io)
- [MIT license](LICENSE.md)
