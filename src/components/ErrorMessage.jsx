
function ErrorMessage({ error }) {
  if (!error) return null;

  return (
    <p
      role="alert"
      aria-live="polite"
      className="
        rounded-xl bg-red-50/80 px-4 py-3
        text-sm leading-relaxed text-red-800
        dark:bg-red-950/30 dark:text-red-200
      "
    >
      {typeof error === "string"
        ? error
        : error?.message || "Something went wrong while creating the Room."}
    </p>
  );
}

export default ErrorMessage;