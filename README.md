# MorphoPDF for n8n

Use MorphoPDF in n8n to merge, edit, and convert PDFs. The node sends files to the [MorphoPDF public API](https://docs.morphopdf.com/api-reference).

## Install and connect

1. In a self-hosted n8n instance, open **Settings → Community Nodes → Install**.
2. Enter `n8n-nodes-morphopdf` and install the package.
3. In your [MorphoPDF dashboard](https://morphopdf.com/dashboard), create an API key.
4. In n8n, select **MorphoPDF API** credentials and enter your key. It starts with `pk_`.

The hosted credential-test endpoint is currently unavailable, so the n8n connection test can fail even for a valid key. To verify access, run a MorphoPDF operation on a small test file. An admitted API request counts against your plan's monthly quota. [Authentication and quotas](https://docs.morphopdf.com/authentication)

## Operations

| Resource | Actions |
| --- | --- |
| Document Management | Compress, Crop, Edit, Generate PDF Previews, Merge, Organize, Rotate, Split, and Watermark |
| PDF to Format | PDF to Excel, PDF to Image, PDF to PowerPoint, and PDF to Word |
| Format to PDF | Excel, HTML, Image, Markdown, PowerPoint, and Word to PDF, plus Scan Excel Workbook |
| Security & Signing | Protect, Sign, and Unlock |

**Edit PDF** requires a Pro or Business API key. **Merge PDF** supports up to 5 files on Free and 100 on Pro or Business. Check the API reference for current size and page limits for each action. [Public API reference](https://docs.morphopdf.com/api-reference)

## Pass files between nodes

- Choose **Binary Data** to take a file from a previous node. The default input binary property is `data`. To combine files with Merge or Image to PDF, enter the comma-separated names of the binary properties in the desired order. In version 2, Merge can also collect the same binary property across incoming items. Leave its property list blank to use `data`.
- Choose **URL** for a direct, publicly accessible file URL. For Markdown to PDF, a URL must return the Markdown source. HTML to PDF also accepts inline HTML.
- Set **Output Type** to **Binary Data** to use the result in another file operation. Its default output binary property is `data`. For example, connect **Rotate PDF** to **Compress PDF** and use binary `data` on both nodes.
- Choose **URL** to receive a temporary `downloadUrl`. Use it exactly as returned and before `urlExpiresAt`, when provided. To download it in an HTTP Request node, set **Authentication** to **None**. The link itself grants access to the result.
- **Generate PDF Previews**, **Scan Excel Workbook**, and **PDF to Excel → Detect** return JSON data directly. Split PDF returns a ZIP for binary output and a ZIP link plus per-file details for URL output.

Binary output includes the filename, MIME type, and byte size. Operation headers such as page count and request ID appear under `metadata` when the API supplies them. URL output retains the operation's result fields.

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

- [MorphoPDF API reference](https://docs.morphopdf.com/api-reference)
- [MorphoPDF support](mailto:contact@morphopdf.com)
- [n8n community](https://community.n8n.io)
- [MIT license](LICENSE.md)
