---
id: S19
group: security
name_pt: Upload de qualquer coisa
name_en: Uploading anything at all
technical_pt: Upload sem restrição de tipo e tamanho
technical_en: Unrestricted file upload
severity: medium
severity_rule: high when an HTML or SVG file opens on the app's own domain, or when the upload needs no login
stacks: [all]
reviewer: money-input-reviewer
explained_link: null
---

## What to look for

- `uploads[]`: where files arrive (`formData()`, `multer`, `busboy`,
  `formidable`, `UploadFile`, `storage.upload`, `uploadBytes`, signed upload
  URLs) with `typeChecks`, `sizeChecks` and `side`.
- Limits outside the code: `database.schema.buckets[]` with `sizeLimit` and
  `typeLimit`, and Storage rules with `request.resource.size` and
  `contentType`.
- Where the file is opened later: the app's domain (`public/uploads`,
  `express.static`) or another domain (Supabase Storage, S3, a CDN).
- How the name is made: the original name of the file, or one created by the server.

## Exposed when

The **server side** (route, bucket or rules) accepts a file from a user and one
of these is missing:
- a list of allowed types; or
- a maximum size.

`accept="image/*"` and checks only in the browser do not count. Say which one is
missing. Cite the line that receives or stores the file.

## Protected when

Type and size are limited on the server, in the bucket or in the Storage rules.
Cite the lines. The type sent by the browser is a weak check: accept it as
protected when the file is delivered from another domain or as a download, and
suggest reading the first bytes of the file.

## Could not tell when

The upload goes straight from the browser to a bucket whose limits are not in
the repository. Explain where to see them (Supabase → Storage → bucket settings).

## Not applicable when

The app receives no files.

## Standard fix

- Set a maximum size and a short list of types (for photos: JPEG, PNG, WebP).
  Leave out SVG and HTML, because they may carry code.
- Create the file name on the server and ignore the original one.
- Deliver uploads from another domain, or with `Content-Disposition: attachment`
  and `X-Content-Type-Options: nosniff`.
- Limit how many files each person sends (see S10).

## Do not confuse with

- S15 (who may open the file) and S05 (invalid values in form fields).
- S12 (text shown as HTML): a file opened by its address is S19.
