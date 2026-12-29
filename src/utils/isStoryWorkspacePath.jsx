import Paths from "../core/paths";

export const isStoryWorkspacePath = (pathname = "") => {
  return (
    pathname.startsWith(`${Paths.editor.pre}/`) ||
    pathname.startsWith(`${Paths.workshop.pre}/`) ||
    pathname.startsWith(`${Paths.page.pre}/`)
  );
};