# MorphoPDF v1 operation matrix

Version 1.7.0 adds Compare PDFs for a total of 27 processing operations and two JSON utilities. PDF Form Creator is available from 1.6.0. See the [API reference](https://docs.morphopdf.com/api-reference) for service limits and the [workflow guide](WORKFLOWS.md) for binary examples.

## Processing operations

Paths below are relative to `https://api.morphopdf.com/v1`. Every row uses POST and a bearer key. Except as noted, the node sends one input binary as multipart `file` or a public link as JSON `url`. Multipart arrays and objects are JSON text when identified as a single field. The API also has raw, base64, and legacy reference inputs detailed in the endpoint docs. Those are source alternatives and a binary item or direct URL covers most workflows.

For operations that support result links, the default response is JSON with a signed `downloadUrl` and an expiry when available. The node requests `format=binary` for the attachment mode. Attachment headers determine the actual filename and MIME type. Key, quota, validation, size, URL fetch, processing, storage, and timeout errors are handled by the shared response parser. Operation-specific examples are listed below.

| Node operation | Endpoint | Workflow fields and API defaults | Result and plan | Representative API errors |
| [Add Page Numbers](https://docs.morphopdf.com/api-reference/document-management/add-page-numbers) | `/pdf/page-numbers` | `numberedPages` maps to `pages`, `numberPosition` maps to `position`. The `options` object carries the format, first number, cover, mirroring and appearance. | Inline binary PDF or temporary URL. Both return `pageCount`, `pagesNumbered`, `adjustedPages` and `outputSize`. | `INVALID_PAGE_RANGE`, `INVALID_PAGE_NUMBER_OPTIONS`, `PAGE_NUMBER_DOES_NOT_FIT` |
| --- | --- | --- | --- | --- |
| Merge PDF | `/pdf/merge` | Repeated multipart `files` or JSON `urls`; file order preserved; at least 2 files | PDF; Free up to 5, Pro/Business up to 100 | `FILE_LIMIT_EXCEEDED`, `FORM_MERGE_UNAVAILABLE`, `MERGE_VERIFICATION_FAILED` |
| Split PDF | `/pdf/split` | `splitMode` required: `ranges` with `ranges` array, or `individual` with optional `pageNumbers`; omitted numbers mean every page | ZIP; JSON also includes metadata and per-file links | `INVALID_RANGES`, `PAGES_OUT_OF_RANGE`, `SPLIT_OUTPUT_TOO_LARGE` |
| Compress PDF | `/pdf/compress` | `quality`: `high` lossless and default, `medium` balanced, `low` stronger image compression | PDF | `PASSWORD_PROTECTED`, `PAGE_LIMIT_EXCEEDED`, `PROCESSING_TIMEOUT` |
| Rotate PDF | `/pdf/rotate` | `angle` and `pages` (all by default), or nonempty `rotations` object; angles are multiples of 90 | PDF | `INVALID_ANGLE`, `INVALID_ROTATIONS`, `INVALID_PAGE_RANGE` |
| Organize PDF | `/pdf/organize` | `newPageOrder`, `rotatedPages`, optional per-page `rotations` in API; original order when omitted | PDF | `INVALID_PAGE_ORDER`, `INVALID_ROTATION`, `DUPLICATE_FORM_PAGE` |
| [Compare PDFs](https://docs.morphopdf.com/api-reference/document-management/compare-pdf) | `/pdf/compare` | One item with `originalBinaryProperty` and `revisedBinaryProperty` or `originalUrl` and `revisedUrl`. Sends ordered multipart `files` or JSON `urls`. | PDF report or link. Both include `originalPages`, `revisedPages`, `pageCount`, `changedPages`, `changeCount`, `outputSize`. URL output includes `pairs`. | `INVALID_COMPARE_INPUT`, `INVALID_PDF`, `PASSWORD_PROTECTED`, `PAGE_LIMIT_EXCEEDED`, `DOCUMENT_TOO_COMPLEX` |
| PDF Form Creator | `/pdf/create-form` | `inputMethod: blank` accepts a `{ blank, fields, artwork? }` design or a bare array on one A4 page. With a PDF, use a field array or `{ fields, artwork }`. The node sends `fields` and `artwork` as separate JSON properties or multipart strings. Text fields support `validation` and `maxLength`. Use 1–250 controls. | Fillable PDF with `pageCount`, `fieldCount`, `widgetCount` and `outputSize`. Inline binary or temporary URL. | `INVALID_BLANK_FORM`, `INVALID_FORM_ARTWORK`, `INVALID_FORM_FIELDS`, `DEFAULT_TOO_LONG`, `EXISTING_PDF_FORM`, `UNSUPPORTED_PDF_FORM`, `SIGNED_PDF` |
| [Flatten PDF](https://docs.morphopdf.com/api-reference/document-management/flatten-pdf) | `/pdf/flatten` | `flattenMode` maps to `mode` with `all` (default), `forms` or `annotations`. One PDF per item. | PDF with `pageCount`, `fieldsFlattened`, `annotationsFlattened`, `outputSize`. Binary uses inline delivery. | `INVALID_FLATTEN_OPTIONS`, `NOTHING_TO_FLATTEN`, `UNSUPPORTED_APPEARANCE`, `SIGNED_PDF` |
| Crop PDF | `/pdf/crop` | `cropData` area array, `cropMode` single/all; API also has range with `pages`, media/visible coordinates, and extract/fullPdf output | PDF; node retains its all default | `INVALID_CROP_DATA`, `CROP_OUTSIDE_PAGE`, `SIGNED_PDF` |
| [OCR PDF](https://docs.morphopdf.com/api-reference/document-management/ocr-pdf) | `/pdf/ocr` | Multipart PDF only. Optional `pageRange` selects pages to inspect. | Searchable binary PDF, page and recognition counts | `ALREADY_SEARCHABLE`, `OCR_TEXT_NOT_FOUND`, `INVALID_PAGE_RANGE` |
| Edit PDF | `/pdf/edit` | `edits` array of type/page/position/data; `coordinateSpace` media (default) or visible; the API also accepts an optional JSON `originalName` | PDF; Pro or Business | `PRO_REQUIRED`, `INVALID_EDITS`, `EDIT_OUTSIDE_PAGE`, `TEXT_MATCH_UNAVAILABLE` |
| Watermark PDF | `/pdf/watermark` | `watermarkType` and `watermarkOptions`; `pages` all by default; text or public image URL; API also accepts image file/base64 and custom positioning | PDF | `INVALID_WATERMARK_OPTIONS`, `MISSING_WATERMARK_IMAGE`, `UNSUPPORTED_WATERMARK_TEXT` |
| [Redact PDF](https://docs.morphopdf.com/api-reference/security/redact-pdf) | `/pdf/redact` | Multipart PDF and reviewed `redactionPlan` sent as text field `plan` | Verified binary PDF, page and mark counts, output digest | `SOURCE_MISMATCH`, `INVALID_PLAN`, `SIGNED_PDF` |
| Sign PDF | `/pdf/sign` | `signature` object with `signerName`, `signatureData`, `signatures` page placements; node accepts base64 or fetches the signature image without MorphoPDF auth; API also offers `coordinateSpace=relative` and `requireImage` | PDF | `INVALID_POSITION`, `INVALID_SIGNATURE_IMAGE`, `SIGNED_PDF` |
| Protect PDF | `/pdf/protect` | `userPassword`, optional `ownerPassword`, `encryptionLevel` 256 or 128 and permissions; API default printing is full | PDF | `INVALID_PASSWORD`, `INVALID_PERMISSIONS`, `PASSWORD_PROTECTED` |
| Unlock PDF | `/pdf/unlock` | `password` in body | PDF | `PDF_PASSWORD_REQUIRED`, `PDF_INVALID_PASSWORD`, `CORRUPTED_FILE` |
| PDF to Word | `/convert/pdf-to-word` | `ocrForScanned` defaults false; `pageRange` defaults all | DOCX | `INVALID_PAGE_RANGE`, `OCR_UNAVAILABLE`, `NO_TEXT_FOUND` |
| PDF to Excel | `/convert/pdf-to-excel` | `mode` convert (default) or detect; optional `regions`; `outputFormat` defaults xlsx and can be csv | XLSX/CSV for convert; region JSON for detect | `INVALID_REGIONS`, `INVALID_OPTION`, `NO_TABLES_FOUND` |
| PDF to PowerPoint | `/convert/pdf-to-powerpoint` | PDF source; API offers page selection and conversion modes | PPTX | `INVALID_PAGE_RANGE`, `INVALID_OPTIONS`, `PAGE_LIMIT_EXCEEDED` |
| PDF to Image | `/convert/pdf-to-image` | `imageFormat` or body alias `format`, PNG default or JPG; `dpi` 150, `pageRange` all, JPEG `quality` 85 by default | PNG/JPEG for one rendered page, ZIP for multiple | `INVALID_PAGE_RANGE`, `PAGE_LIMIT_EXCEEDED`, `OUTPUT_TOO_LARGE` |
| Word to PDF | `/convert/word-to-pdf` | Word source; optional API `options.includeComments` defaults false | PDF | `INVALID_FILE_TYPE`, `PASSWORD_PROTECTED`, `PROCESSING_TIMEOUT` |
| Excel to PDF | `/convert/excel-to-pdf` | Workbook or CSV; optional API `options` for sheet selection and print layout | PDF | `INVALID_OPTIONS`, `SHEET_LIMIT_EXCEEDED`, `CONVERSION_TIMEOUT` |
| PowerPoint to PDF | `/convert/powerpoint-to-pdf` | Presentation source; optional API `options.includeHiddenSlides` defaults false | PDF | `INVALID_PRESENTATION`, `NO_SLIDES`, `PAGE_LIMIT_EXCEEDED` |
| Image to PDF | `/convert/image-to-pdf` | Repeated multipart `files` or JSON `urls`; `pageSize` Original and `backgroundColor` white by default; API also supports margin, fit and ordering | PDF | `FILE_LIMIT_EXCEEDED`, `IMAGE_PIXEL_LIMIT_EXCEEDED`, `OUTPUT_TOO_LARGE` |
| HTML to PDF | `/convert/html-to-pdf` | JSON `url` or `html`, or multipart `file`; `pdf` settings and `navigation` settings; A4, portrait, print backgrounds, scale 1 by default | PDF | `INVALID_OPTIONS`, `BROWSER_LAUNCH_FAILED`, `CONVERSION_TIMEOUT` |
| Markdown to PDF | `/convert/markdown-to-pdf` | JSON `markdown` or multipart Markdown `file`; A4 and portrait by default. To process a URL, fetch its Markdown before submitting the content | PDF | `INVALID_ENCODING`, `INVALID_OPTIONS`, `CONVERSION_TIMEOUT` |

## Public utility coverage

| Method and path | Availability and scope |
| --- | --- |
| GET `/health`, `/config` and documented operation capability GETs | Live public reads. They do not validate a key. Config and capability reads are documented for workflows that need current limits. |
| POST `/pdf/generate-previews` | Live authenticated gate. One multipart `file` or JSON `url`; returns `numPages` and thumbnail `previews` as JSON. |
| POST `/pdf/scan/excel` | Live authenticated gate. One workbook multipart `file` or JSON `url`; returns `totalSheets` and `sheets` as JSON. |
| POST `/upload` and GET `/pdf/crop?filePath=…` | Live authenticated gates. These two routes support the legacy, instance-scoped upload workflow. The node's file operations accept the binary directly. |
| GET a returned result URL | The link authorizes access. Fetch the exact URL without the bearer key. The retired `/download/{filename}` returned 410. |
| GET `/rate-limit-status` | Credential test with a bearer key. No document is submitted and no monthly processing request is consumed. |

## Delivery and privacy

The two upload-only actions request `format=binary&delivery=inline` and return a single PDF or a structured failure. The node uses a neutral upload filename and retains only response metadata needed to verify the copy and report the outcome. Signed result links from other actions grant access to the corresponding files. Treat them as private data.
