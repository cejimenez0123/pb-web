
import { useRef, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { FilePicker } from "@capawesome/capacitor-file-picker";

import styles from "../../styles/style";
import GoogleDrivePicker from "../GoogleDrivePicker";

import {
  ACCEPTED_FILE_TYPES,
  ACCEPTED_MIME_TYPES,
  isSupportedFile,
} from "../../utils/importConfig"

async function nativeFileToFile(pickedFile) {
  let blob;

  if (pickedFile.path) {
    const response = await fetch(
      Capacitor.convertFileSrc(pickedFile.path)
    );

    if (!response.ok) {
      throw new Error("Unable to read selected file.");
    }

    blob = await response.blob();
  } else if (pickedFile.blob) {
    blob = pickedFile.blob;
  } else {
    throw new Error("The selected file could not be read.");
  }

  return new File([blob], pickedFile.name, {
    type:
      pickedFile.mimeType ||
      blob.type ||
      "application/octet-stream",
  });
}

function isPickerCancellation(error) {
  const message = error?.message?.toLowerCase() || "";

  return (
    message.includes("cancel") ||
    message.includes("dismiss") ||
    message.includes("canceled")
  );
}

export default function ImportWorkSection({ onImport }) {
  const inputRef = useRef(null);

  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [isPicking, setIsPicking] = useState(false);

  const handleFiles = async (fileList) => {
    const file = fileList?.[0];

    if (!file) return;

    if (!isSupportedFile(file)) {
      setError("Choose a PDF, TXT, DOC, or DOCX file.");
      return;
    }

    setError("");

    try {
      await onImport?.(file);
    } catch (err) {
      console.error("Document import failed:", err);
      setError("We couldn't import that document. Please try again.");
    }
  };

  const handleChooseFile = async () => {
    setError("");

    if (!Capacitor.isNativePlatform()) {
      inputRef.current?.click();
      return;
    }

    if (isPicking) return;

    setIsPicking(true);

    try {
      const result = await FilePicker.pickFiles({
        types: ACCEPTED_MIME_TYPES,
        limit: 1,
      });

      const pickedFile = result.files?.[0];

      if (!pickedFile) return;

      const file = await nativeFileToFile(pickedFile);

      await handleFiles([file]);
    } catch (err) {
      if (isPickerCancellation(err)) return;

      console.error("Unable to import selected file:", err);

      setError("We couldn't open that file. Please try another one.");
    } finally {
      setIsPicking(false);
    }
  };

  const handleInputChange = async (event) => {
    await handleFiles(event.target.files);
    event.target.value = "";
  };

  const handleDrop = async (event) => {
    event.preventDefault();
    setDragging(false);

    await handleFiles(event.dataTransfer.files);
  };

  const cardClassName = [
    styles.importWork.card,
    dragging ? styles.importWork.cardDragging : "",
    isPicking ? "cursor-wait opacity-70" : "",
  ].join(" ");

  return (
    <section className={styles.importWork.section}>
      <div className={styles.importWork.intro}>
        <p className={styles.importWork.label}>
          Bring something in
        </p>

        <p className={styles.importWork.description}>
          Have something you've already written? Bring it with you.
        </p>
      </div>

      <div className={"flex flex-row space-x-4"}>
<button
  type="button"
  onClick={handleChooseFile}
  disabled={isPicking}
  onDragOver={(event) => {
    event.preventDefault();
    setDragging(true);
  }}
  onDragLeave={() => setDragging(false)}
  onDrop={handleDrop}
  className={`
    ${styles.button.base}
    ${styles.button.secondary}
    group inline-flex min-h-0 w-fit max-w-full
    items-center gap-2 rounded-full px-3 py-2
    text-sm font-medium
    transition-all duration-200
    hover:-translate-y-px
    active:translate-y-0
    ${dragging ? "border-emerald-600 bg-emerald-50" : ""}
    disabled:cursor-wait disabled:opacity-60
  `}
>
  <span
    aria-hidden="true"
    className="text-base leading-none"
  >
    {dragging ? "↓" : "＋"}
  </span>

  <span className="whitespace-nowrap">
    {dragging
      ? "Drop your document"
      : isPicking
        ? "Opening files…"
        : "From your device"}
  </span>

  {!dragging && !isPicking && (
    <span
      aria-hidden="true"
      className="text-xs opacity-60"
    >
      →
    </span>
  )}
</button>
        <GoogleDrivePicker onFilePicked={onImport} />
      </div>

      {error && (
        <p
          id="import-file-error"
          role="alert"
          className={styles.importWork.error}
        >
          {error}
        </p>
      )}
    </section>
  );
}
