import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { useIonRouter } from "@ionic/react";

import SectionHeader from "../pieces/SectionHeader.jsx";
import EmptyState from "../general/EmptyState.jsx";

import PromptCard from "./PromptCard.jsx";

import styles from "../../styles/style.js";
import Paths from "../../core/paths.js";

import {
  getPrompts,
  createStory,
} from "../../actions/StoryActions.jsx";

import {
  setEditingPage,
  setPageInView,
} from "../../actions/PageActions.jsx";

function RecommendedPromptsSection({
  profile,
}) {
  const dispatch = useDispatch();
  const router = useIonRouter();

  const [prompts, setPrompts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creatingId, setCreatingId] = useState(null);
  const [error, setError] = useState("");

  // Load recommendations for the current profile.
  useEffect(() => {
    if (!profile?.id) {
      setPrompts([]);
      setLoading(false);
      return;
    }

    let cancelled = false;

    const loadPrompts = async () => {
      setLoading(true);
      setError("");

      try {
        const result = await dispatch(
          getPrompts({
            take: 4,
            slotId: "morning",
          })
        );

        if (cancelled) return;

        if (getPrompts.fulfilled.match(result)) {
          setPrompts(result.payload?.prompts || []);
        } else {
          setPrompts([]);
          setError(
            result.payload?.message ||
              "Couldn't load prompts."
          );
        }
      } catch (err) {
        if (cancelled) return;

        console.error("Unable to load prompts:", err);

        setPrompts([]);
        setError("Couldn't load prompts.");
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadPrompts();

    return () => {
      cancelled = true;
    };
  }, [profile?.id, dispatch]);

  // Open the original community prompt.
  const handleViewResponses = (prompt) => {
    if (!prompt?.id) return;

    router.push(
      Paths.page.createRoute(prompt.id)
    );
  };

  // Create a private story using the prompt as its title.
  const handleWriteFromPrompt = async (prompt) => {
    if (!prompt?.id || !profile?.id || creatingId) {
      return;
    }

    setCreatingId(prompt.id);

    try {
      const result = await dispatch(
        createStory({
          profileId: profile.id,
          title: prompt.title || "Untitled",
          data: "",
          isPrivate: true,
          type: "html",
          commentable: true,
        })
      );

      if (!createStory.fulfilled.match(result)) {
        throw new Error(
          result.payload?.message ||
            "Couldn't create your story."
        );
      }

      const story = result.payload?.story;

      if (!story?.id) {
        throw new Error(
          "Your story was created, but its ID wasn't returned."
        );
      }

      // Set the newly created story as the active editing page.
      dispatch(setPageInView({ page: story }));
      dispatch(setEditingPage({ page: story }));

      // Open the editor.
      if (Paths.editor?.createRoute) {
        router.push(
          Paths.editor.createRoute(story.id)
        );
      } else {
        throw new Error("Editor route is unavailable.");
      }
    } catch (err) {
      console.error("Unable to create prompt story:", err);

      setError(
        err.message || "Couldn't create your story."
      );
    } finally {
      setCreatingId(null);
    }
  };

  return (
    <>
      <SectionHeader
        title="A little inspiration"
        description="A thought, a question, a different perspective. See where it takes you."
      />
      {error && prompts.length > 0 && (
  <p className="mb-3 text-sm text-red-600 dark:text-red-400">
    {error}
  </p>
)}

      {loading ? (
        <div className={styles.prompt.grid}>
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className={styles.prompt.skeleton}
            />
          ))}
        </div>
      ) : prompts.length > 0 ? (
        <div className={styles.prompt.grid}>
          {prompts.map((prompt) => (
            <PromptCard
              key={prompt.id}
              prompt={prompt}
              onViewResponses={handleViewResponses}
              onWriteFromPrompt={handleWriteFromPrompt}
              creating={creatingId === prompt.id}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title="Nothing to explore just yet."
          description={
            error ||
            "New prompts will find their way here. In the meantime, start with an idea of your own."
          }
        />
      )}
    </>
  );
}

export default RecommendedPromptsSection;