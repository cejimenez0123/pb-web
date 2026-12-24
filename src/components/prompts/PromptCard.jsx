import styles from "../../styles/style";

function PromptCard({
  prompt,
  onViewResponses,
  onWriteFromPrompt,
  creating = false,
}) {
  if (!prompt?.id) return null;

  const author =
    prompt.author?.firstName ||
    prompt.author?.first_name ||
    prompt.author?.username ||
    null;

  return (
    <article className={styles.prompt.card}>
      <div className={styles.prompt.content}>
        <p className={styles.prompt.metadata}>
          COMMUNITY PROMPT
          {author ? ` · ${author}` : ""}
        </p>

        <h3 className={styles.prompt.title}>
          {prompt.title || "Untitled prompt"}
        </h3>

        <p className={styles.prompt.description}>
          Take a thought somewhere new.
          Read what others have made of it,
          or see where it takes you.
        </p>
      </div>

      <div className={styles.prompt.footer}>
        <button
          type="button"
          className={styles.prompt.action}
          onClick={() => onViewResponses(prompt)}
        >
          See responses
          <span aria-hidden="true">↗</span>
        </button>

        <button
          type="button"
          className={styles.prompt.writeAction}
          disabled={creating}
          onClick={() => onWriteFromPrompt(prompt)}
        >
          {creating ? "Creating..." : "Write from this"}
          {!creating && <span aria-hidden="true">↗</span>}
        </button>
      </div>
    </article>
  );
}

export default PromptCard;