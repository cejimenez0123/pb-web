
export const IMPORT_FORMATS = [
  {
    extension: ".pdf",
    mimeType: "application/pdf",
  },
  {
    extension: ".txt",
    mimeType: "text/plain",
  },
  {
    extension: ".doc",
    mimeType: "application/msword",
  },
  {
    extension: ".docx",
    mimeType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  },
];

export const ACCEPTED_FILE_TYPES = IMPORT_FORMATS
  .map(({ extension }) => extension)
  .join(",");

export const ACCEPTED_MIME_TYPES = IMPORT_FORMATS
  .map(({ mimeType }) => mimeType);

export const ACCEPTED_EXTENSIONS = IMPORT_FORMATS
  .map(({ extension }) => extension);

export function isSupportedFile(file) {
  if (!file?.name) return false;

  const extension = `.${file.name.split(".").pop()?.toLowerCase()}`;

  return (
    ACCEPTED_EXTENSIONS.includes(extension) ||
    ACCEPTED_MIME_TYPES.includes(file.type)
  );
}
