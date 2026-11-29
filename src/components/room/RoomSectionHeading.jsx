function RoomSectionHeading({
  eyebrow,
  title,
  description,
}) {
  return (
    <div>
      {eyebrow && (
        <p className="mb-2 text-xs uppercase tracking-[0.18em] text-text-secondary">
          {eyebrow}
        </p>
      )}

      <h2 className="font-serif text-2xl text-text-primary dark:text-cream sm:text-3xl">
        {title}
      </h2>

      {description && (
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-text-secondary dark:text-gray-300">
          {description}
        </p>
      )}
    </div>
  );
}
export default RoomSectionHeading