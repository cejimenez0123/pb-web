
import { useCallback, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";

export default function useFetchResource({
  id,
  fetchAction,
  enabled = true,
}) {
  const dispatch = useDispatch();

  const resource = useSelector(
    (state) => state.pages.pageInView
  );

  const request = useSelector(
    (state) => state.pages.storyRequest
  );

  const fetch = useCallback(
    (force = false) => {
      if (!enabled || !id) return;

      // Don't duplicate an active request for this story.
      if (
        !force &&
        request?.id === id &&
        request.loading
      ) {
        return;
      }

      return dispatch(fetchAction({ id }));
    },
    [dispatch, enabled, id, fetchAction, request?.id, request?.loading]
  );

  // Fetch the story when the resource ID becomes available.
  useEffect(() => {
    if (!enabled || !id) return;

    fetch();
  }, [enabled, id, fetch]);

  const isCurrentRequest =
    String(request?.id) === String(id);

  const currentResource =
    resource && String(resource.id) === String(id)
      ? resource
      : null;

  const refresh = useCallback(() => {
    return fetch(true);
  }, [fetch]);

  return {
    resource: currentResource,
    loading:
      Boolean(id) &&
      (!isCurrentRequest || request.loading),
    error: isCurrentRequest ? request.error : null,
    refresh,
  };
}
