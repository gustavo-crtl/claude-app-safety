---
id: S15
group: security
name_pt: Arquivos de todo mundo abertos
name_en: Everyone's files left open
technical_pt: Armazenamento de arquivos sem controle de acesso
technical_en: File storage without access control
severity: high
severity_rule: critical when the files are identity documents, contracts, invoices, health data or backups
stacks: [supabase, firebase, all]
reviewer: access-reviewer
explained_link: null
---

## What to look for

- `database.schema.buckets[]` (Supabase buckets created in SQL) and the policies
  of `storage.objects` in `database.schema.tables[]`, with `alwaysTrue` or a
  condition that only compares `bucket_id`.
- `database.firebaseRules[]` of the file `storage.rules`. The kind `auth-check`
  is not enough: `request.auth != null` lets any signed-in user in.
- `storage.calls[]`: `getPublicUrl`, uploads with a public ACL
  (`public-read`), `makePublic()`, signed URLs and their lifetime, folders that
  the server publishes (`static-folder`, `write-to-public-folder`).
- Folders served as static files (`express.static("uploads")`, `StaticFiles`,
  `public/uploads`) that receive private files.
- What the files are: read the form or route that sends them. Avatars, product
  photos and logos are public by nature; invoices, documents, contracts,
  exports, medical files and chat attachments are not.

## Exposed when

Private files can be read, listed, replaced or deleted by someone who is not
their owner:
- the bucket is public (or the object gets a public ACL) and holds private files; or
- the policy or rule lets anyone, or any signed-in user, read or write files of
  other people (no comparison between the folder or the owner and the user id); or
- a private file is saved in a folder the server publishes.

Cite the bucket, policy or rule line. In `also`, cite the line that sends the
private file there. A long random file name is not access control.

## Protected when

Private buckets with policies that compare the owner
(`(storage.foldername(name))[1] = auth.uid()::text`), Storage rules that compare
`request.auth.uid` with the path, or files delivered by a route that checks the
owner and creates a short signed URL. A public bucket that only holds public
images is fine: say so.

## Could not tell when

The code uses a bucket that is not created in the repository, or the policies
are missing from it. Give a read-only check for the person's own dashboard:
Supabase → Storage → the bucket (the "Public" label) and Policies; Firebase →
Storage → Rules; S3 or R2 → Permissions → public access.

## Not applicable when

The app does not store files from users, and generates no private files.

## Standard fix

- Keep private files in a private bucket, inside a folder with the user id, and
  write policies that compare that folder with the signed-in user.
- Deliver them with signed URLs that last minutes, created on the server after
  checking the owner.
- Use one bucket for public images and another for private files.
- Firebase: `match /documents/{uid}/{file} { allow read, write: if request.auth.uid == uid; }`.

## Do not confuse with

- S14 (tables and Firestore documents): S15 is only about files.
- S19 (what may be uploaded, and how big): S15 is about who may open the file.
