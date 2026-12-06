
function FieldLabel({ htmlFor, eyebrow, description }) {
  return (
    <div className="mb-3">
      <label
        htmlFor={htmlFor}
        className="
          block text-xs font-semibold uppercase
          tracking-[0.12em] text-plumb-muted
          dark:text-plumb-darkMuted
        "
      >
        {eyebrow}
      </label>

      {description && (
        <p
          id={`${htmlFor}-description`}
          className="
            mt-1.5 max-w-xl text-sm leading-relaxed
            text-plumb-muted dark:text-plumb-darkMuted
          "
        >
          {description}
        </p>
      )}
    </div>
  );
}

export default FieldLabel;