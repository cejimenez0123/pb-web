

import { useCallback, useEffect, useState } from "react";
import { SocialLogin } from "@capgo/capacitor-social-login";
import { IonText } from "@ionic/react";
import { Preferences } from "@capacitor/preferences";
import { useMediaQuery } from "react-responsive";

import Googlelogo from "../images/logo/googlelogo.png";
import { useDialog } from "../domain/usecases/useDialog";
import Enviroment from "../core/Enviroment";
import styles from "../styles/style";
import initSocialLogin from "./initSocialLogin";

const DRIVE_TOKEN_KEY = "googledrivetoken";
const TOKEN_EXPIRY_KEY = "googledrivetoken_expiry";

const GOOGLE_DOCS_MIME_TYPE =
  "application/vnd.google-apps.document";

const EXPORTED_MIME_TYPE = "text/html";

export default function GoogleDrivePicker({
  onFilePicked,
  onReauthenticateNeeded,
}) {
  const isPhone = useMediaQuery({
    query: "(max-width: 750px)",
  });

  const [files, setFiles] = useState([]);
  const [accessToken, setAccessToken] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [exportingId, setExportingId] = useState(null);
  const [error, setError] = useState("");

  const { openDialog, closeDialog } = useDialog();

  /* -------------------------------------------------------
     Token management
  ------------------------------------------------------- */

  const clearToken = useCallback(async () => {
    await Preferences.remove({ key: DRIVE_TOKEN_KEY });
    await Preferences.remove({ key: TOKEN_EXPIRY_KEY });

    setAccessToken(null);
    setFiles([]);
    onReauthenticateNeeded?.();
  }, [onReauthenticateNeeded]);

  useEffect(() => {
    let active = true;

    const restoreToken = async () => {
      try {
        const [{ value: token }, { value: expiry }] =
          await Promise.all([
            Preferences.get({ key: DRIVE_TOKEN_KEY }),
            Preferences.get({ key: TOKEN_EXPIRY_KEY }),
          ]);

        const valid =
          token &&
          expiry &&
          Date.now() < Number(expiry);

        if (!active) return;

        if (valid) {
          setAccessToken(token);
        } else if (token) {
          await Preferences.remove({
            key: DRIVE_TOKEN_KEY,
          });

          await Preferences.remove({
            key: TOKEN_EXPIRY_KEY,
          });
        }
      } catch (err) {
        console.error("Unable to restore Google Drive token:", err);
      }
    };

    restoreToken();

    return () => {
      active = false;
    };
  }, []);

  /* -------------------------------------------------------
     Google authentication
  ------------------------------------------------------- */

const nativeGoogleSignIn = async () => {
  


  try {
    await initSocialLogin();
const GOOGLE_SCOPES = [
  "https://www.googleapis.com/auth/drive.file",

];
    const { result } = await SocialLogin.login({
      provider: "google",
      options: {
        scopes: [
          "email",
          "profile",
        [...GOOGLE_SCOPES]
        ],
      },
    });

    if (!result?.idToken || !result.profile?.email || !result.profile?.id) {
      throw new Error("Google returned incomplete profile information.");
    }

    const accessToken =
      typeof result.accessToken === "string"
        ? result.accessToken
        : result.accessToken?.token;


await Preferences.set({key:DRIVE_TOKEN_KEY,value:accessToken})
  } catch (err) {
    console.error("GOOGLE NATIVE LOGIN ERROR:", err);
    setError(err?.message || "Google Sign-In failed.");
  } finally {

  }
};
  /* -------------------------------------------------------
     Fetch Google Docs
  ------------------------------------------------------- */

  const fetchFiles = useCallback(async (token) => {
    if (!token) return;

    setIsLoading(true);
    setError("");

    try {
      const query = [
        `mimeType='${GOOGLE_DOCS_MIME_TYPE}'`,
        "trashed=false",
      ].join(" and ");

      const params = new URLSearchParams({
        q: query,
        pageSize: "100",
        orderBy: "modifiedTime desc",
        fields: "files(id,name,mimeType,modifiedTime)",
      });

      const response = await fetch(
        `https://www.googleapis.com/drive/v3/files?${params}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }
      );

      if (response.status === 401) {
        await clearToken();
        throw new Error("Google authorization expired.");
      }

      if (!response.ok) {
        throw new Error("Unable to retrieve Google Drive files.");
      }

      const result = await response.json();

      setFiles(result.files || []);
    } catch (err) {
      console.error("Google Drive fetch failed:", err);
      setError(
        err.message === "Google authorization expired."
          ? "Reconnect your Google Drive account."
          : "Unable to load your Google Docs."
      );
    } finally {
      setIsLoading(false);
    }
  }, [clearToken]);

  useEffect(() => {
    if (accessToken) {
      fetchFiles(accessToken);
    }
  }, [accessToken, fetchFiles]);

  /* -------------------------------------------------------
     Export Google Doc as HTML
  ------------------------------------------------------- */

  const handleSelectFile = async (file) => {
    if (!file?.id || !accessToken || exportingId) return;

    closeDialog();
    setError("");
    setExportingId(file.id);

    try {
      const params = new URLSearchParams({
        mimeType: EXPORTED_MIME_TYPE,
      });

      const response = await fetch(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
          file.id
        )}/export?${params}`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            Accept: EXPORTED_MIME_TYPE,
          },
        }
      );

      if (response.status === 401) {
        await clearToken();
        throw new Error("Google authorization expired.");
      }

      if (!response.ok) {
        throw new Error("Unable to export this Google Doc.");
      }

      const html = await response.text();

      if (!html.trim()) {
        throw new Error("The selected document is empty.");
      }
const importedFile = new File(
  [html],
  `${file.name}.html`,
  { type: "text/html" }
);

await onFilePicked?.(importedFile);
      // await onFilePicked?.({
      //   source: "google-drive",
      //   name: file.name,
      //   mimeType: EXPORTED_MIME_TYPE,
      //   extension: ".html",
      //   data: html,
      // });
    } catch (err) {
      console.error("Google Drive import failed:", err);

      setError(
        err.message === "Google authorization expired."
          ? "Reconnect your Google Drive account."
          : "We couldn't import that document. Please try again."
      );
    } finally {
      setExportingId(null);
    }
  };

  /* -------------------------------------------------------
     File dialog
  ------------------------------------------------------- */

  const open = () => {
    if (isLoading || exportingId) return;

    openDialog({
      title: "Your Google Docs",
      text: (
        <div
          style={{
            "--background": Enviroment.palette.cream,
          }}
          className="bg-cream"
        >
          <div
            className={`overflow-y-auto ${
              isPhone
                ? "grid grid-cols-2 gap-2"
                : "grid gap-2"
            }`}
            style={{ maxHeight: "70vh" }}
          >
            {files.length > 0 ? (
              files.map((file) => (
                <button
                  key={file.id}
                  type="button"
                  disabled={Boolean(exportingId)}
                  onClick={() => handleSelectFile(file)}
                  className="
                    flex w-[100%] items-center
                    rounded-box border border-blueSea
                    border-opacity-20 px-3 py-3
                    text-left text-sm
                    hover:border-blueSea
                    disabled:opacity-50
                  "
                >
                  <span className="w-[100%] truncate text-center">
                    {file.name}
                  </span>
                </button>
              ))
            ) : (
              <p className="py-8 text-center text-sm text-soft/60">
                No Google Docs found.
              </p>
            )}
          </div>
        </div>
      ),
      breakpoint: 1,
      disagreeText: "Close",
    });
  };

  /* -------------------------------------------------------
     Main action
  ------------------------------------------------------- */

  const handleClick = () => {
    if (accessToken) {
      open();
    } else {
      nativeGoogleSignIn();
    }
  };
return (
  <div className="w-fit max-w-full">
    <button
      type="button"
      onClick={handleClick}
      disabled={Boolean(exportingId) || isLoading}
      className={`
        ${styles.button.base}
   
        inline-flex min-h-0 items-center gap-2
        rounded-full px-3 py-2
        text-sm font-medium
        transition-all duration-200
        hover:-translate-y-px
        active:translate-y-0
        disabled:cursor-wait disabled:opacity-60
      `}
    >
      <img
        src={Googlelogo}
        alt=""
        className="h-4 w-4 object-contain"
      />

      <span className="whitespace-nowrap">
        {!accessToken
          ? "Connect Google Drive"
          : exportingId
            ? "Importing…"
            : isLoading
              ? "Loading documents…"
              : "Choose from Google Drive"}
      </span>

      {!isLoading && !exportingId && (
        <span
          aria-hidden="true"
          className="text-xs opacity-60 transition-transform group-hover:translate-x-0.5"
        >
          →
        </span>
      )}
    </button>

    {error && (
      <p role="alert" className="mt-2 text-xs text-red-600">
        {error}
      </p>
    )}
  </div>
);}
