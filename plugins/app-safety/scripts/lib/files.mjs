// Files that people send and the app stores (flaws 15 and 19): where uploads
// arrive, which type and size checks sit near them, and how stored files are
// opened. Bucket and Storage rules come from database.mjs.
import { lineText, linesMatching } from "./text.mjs";

const SKIPPED_SIDES = new Set(["database", "build", "test", "docs"]);

const UPLOADS = [
  { name: "form-data", pattern: /\.formData\(\)/, needsFile: true },
  { name: "form-field", pattern: /\bformData\.get\(\s*["'](file|avatar|image|photo|picture|document|attachment|upload|logo|cover)\w*["']/i },
  { name: "multer", pattern: /\bmulter\(/ },
  { name: "busboy", pattern: /\b[Bb]usboy\(/ },
  { name: "formidable", pattern: /\bformidable\(|\bIncomingForm\(/ },
  { name: "fastapi", pattern: /:\s*(Annotated\[\s*)?(list\[)?UploadFile\b/ },
  { name: "django", pattern: /\brequest\.FILES\b/ },
  { name: "flask", pattern: /\brequest\.files\b/ },
  { name: "supabase-storage", pattern: /\.(upload|uploadToSignedUrl|createSignedUploadUrl)\(/, needs: /\.storage\b/ },
  { name: "firebase-storage", pattern: /\b(uploadBytes|uploadBytesResumable|uploadString)\(/ },
  { name: "s3", pattern: /\bPutObjectCommand\(|\.putObject\(|\bupload_fileobj\(/ },
];
const FILE_VALUE = /\bFile\b|\.arrayBuffer\(\)|\.size\b|["'](file|avatar|image|photo|document|attachment|upload)["']/;
const TYPE_CHECK = /\.(type|mimetype|content_type)\b[^\n]*(===|!==|==|!=|\bin\b|startsWith|startswith|includes|test\()|\b(includes|has|indexOf)\([^)\n]*\.(type|mimetype)\b|\bfileFilter\b|\bfileTypeFrom\w+\(|\bmagic\.from_buffer\(|\ballowedMimeTypes\b|\ballowed_mime_types\b/;
const SIZE_CHECK = /\.size\b\s*(>|<|>=|<=)|\bfileSize\s*:|\bmaxFileSize\b|\bfileSizeLimit\b|\bfile_size_limit\b|\bMAX_\w*(SIZE|BYTES)\b|\bmax_length\b/;

const STORAGE_CALLS = [
  { kind: "public-url", pattern: /\.getPublicUrl\(/ },
  { kind: "signed-url", pattern: /\.createSignedUrls?\(|\bgetSignedUrl\(|\bgenerate_presigned_url\(/ },
  { kind: "public-acl", pattern: /\bpublic-read\b|\.makePublic\(|\bpredefinedAcl\b/ },
  { kind: "create-bucket", pattern: /\.createBucket\(/ },
  { kind: "static-folder", pattern: /\bexpress\.static\(|\bfastifyStatic\b|\bStaticFiles\(/ },
  { kind: "write-to-public-folder", pattern: /\b(writeFile|writeFileSync|createWriteStream|dest|destination|open)\b[^\n]*["'`][^"'`\n]*(public|static|uploads)\b/ },
];

const isComment = (text) => /^\s*(\/\/|#|\*|\/\*|<!--|--)/.test(text);
const entry = (source, line) => ({ line, text: lineText(source, line, 120) });

export function collectFiles(classified, readSource) {
  const uploads = [];
  const calls = [];
  for (const { path: file, side } of classified) {
    if (SKIPPED_SIDES.has(side)) continue;
    const source = readSource(file);
    if (source === null) continue;
    const lines = source.split(/\r?\n/);
    const code = (pattern) => linesMatching(source, pattern).filter((line) => !isComment(lines[line - 1]));

    const hits = UPLOADS
      .filter(({ needsFile, needs }) => (!needsFile || FILE_VALUE.test(source)) && (!needs || needs.test(source)))
      .flatMap(({ name, pattern }) => code(pattern).map((line) => ({ via: name, ...entry(source, line) })));
    if (hits.length) {
      uploads.push({
        file,
        side,
        places: hits.sort((a, b) => a.line - b.line).slice(0, 8),
        typeChecks: code(TYPE_CHECK).slice(0, 5).map((line) => entry(source, line)),
        sizeChecks: code(SIZE_CHECK).slice(0, 5).map((line) => entry(source, line)),
      });
    }
    for (const { kind, pattern } of STORAGE_CALLS) {
      for (const line of code(pattern).slice(0, 5)) calls.push({ file, side, kind, ...entry(source, line) });
    }
  }
  return { uploads, storage: { calls } };
}
