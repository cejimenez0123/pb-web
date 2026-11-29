
import { useState } from "react";
import authRepo from "../../data/authRepo";
import Paths from "../../core/paths";
import { IonContent, useIonRouter } from "@ionic/react";

function ResetPasswordContainer() {
  const router = useIonRouter();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const query = new URLSearchParams(router.routeInfo.search);
  const token = query.get("token");

  const mismatch =
    confirmPassword.length > 0 && password !== confirmPassword;

  const isPasswordValid = password.length >= 7;

  const canSubmit =
    !!token &&
    isPasswordValid &&
    password === confirmPassword &&
    !isSubmitting;

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!token) {
      setError("This password reset link is invalid or has expired.");
      return;
    }

    if (!isPasswordValid) {
      setError("Password must be at least 7 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Your passwords don't match.");
      return;
    }

    setError("");
    setIsSubmitting(true);

    try {
      const data = await authRepo.resetPassword({
        password,
        token,
      });

      if (data?.error) {
        throw new Error(
          data.error.message || "Unable to reset your password."
        );
      }

      router.push(Paths.login);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Something went wrong. Please request a new password reset link."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <IonContent fullscreen>
      <div
        className="
          flex min-h-full items-center justify-center
          bg-plumb-canvas dark:bg-plumb-dark-canvas
          px-4 py-12
          text-plumb-ink dark:text-plumb-darkText
        "
      >
        <div className="w-[100%] max-w-md">
          <div
            className="
              rounded-3xl p-5 sm:p-8
              bg-plumb-paper dark:bg-plumb-dark-surface
              border border-plumb-borderStrong dark:border-plumb-darkBorderStrong
            "
          >
            {/* Header */}
            <div className="mb-7">
              <p className="text-xs font-semibold uppercase tracking-widest text-plumb-mint">
                Account recovery
              </p>

              <h1 className="mt-2 text-2xl font-semibold tracking-tight">
                Create a new password.
              </h1>

              <p className="mt-2 text-sm leading-relaxed text-plumb-muted dark:text-plumb-darkMuted">
                You're almost back in. Choose a new password for
                your Plumbum account.
              </p>
            </div>

            {/* Missing token */}
            {!token ? (
              <div className="space-y-5">
                <div
                  role="alert"
                  className="
                    rounded-2xl p-4
                    border border-amber-500/30
                    bg-amber-500/10
                    text-sm leading-relaxed
                    text-plumb-ink dark:text-plumb-darkText
                  "
                >
                  This password reset link is missing or invalid.
                  Please request a new one.
                </div>

                <button
                  type="button"
                  onClick={() => router.push(Paths.login)}
                  className="
                    min-h-12 w-[100%] rounded-full px-5 py-3
                    bg-plumb-mint text-white
                    text-sm font-semibold
                    hover:bg-plumb-mintHover
                    focus-visible:outline-none
                    focus-visible:ring-2 focus-visible:ring-plumb-focus
                    focus-visible:ring-offset-2
                    transition-colors
                  "
                >
                  Return to login
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Error */}
                {error && (
                  <div
                    role="alert"
                    className="
                      rounded-2xl p-4
                      border border-red-500/30
                      bg-red-500/10
                      text-sm leading-relaxed
                      text-red-700 dark:text-red-300
                    "
                  >
                    {error}
                  </div>
                )}

                {/* New password */}
                <div>
                  <label
                    htmlFor="new-password"
                    className="block mb-2 text-sm font-medium"
                  >
                    New password
                  </label>

                  <input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      setError("");
                    }}
                    placeholder="Enter your new password"
                    required
                    minLength={7}
                    disabled={isSubmitting}
                    className="
                      w-[100%] rounded-xl px-4 py-3
                      bg-plumb-surface dark:bg-plumb-dark-canvas
                      border border-plumb-borderStrong dark:border-plumb-darkBorderStrong
                      text-plumb-ink dark:text-plumb-darkText
                      placeholder:text-plumb-subtle dark:placeholder:text-plumb-darkSubtle
                      outline-none
                      focus:border-plumb-mint focus:ring-2 focus:ring-plumb-focus/30
                      disabled:opacity-60
                      transition-colors
                    "
                  />

                  <p className="mt-2 text-xs text-plumb-subtle dark:text-plumb-darkSubtle">
                    Use at least 7 characters.
                  </p>
                </div>

                {/* Confirm password */}
                <div>
                  <label
                    htmlFor="confirm-password"
                    className="block mb-2 text-sm font-medium"
                  >
                    Confirm password
                  </label>

                  <input
                    id="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(event) => {
                      setConfirmPassword(event.target.value);
                      setError("");
                    }}
                    placeholder="Enter your password again"
                    required
                    minLength={7}
                    disabled={isSubmitting}
                    aria-invalid={!!mismatch}
                    aria-describedby={
                      mismatch ? "password-mismatch" : undefined
                    }
                    className="
                      w-[100%] rounded-xl px-4 py-3
                      bg-plumb-surface dark:bg-plumb-dark-canvas
                      border border-plumb-borderStrong dark:border-plumb-darkBorderStrong
                      text-plumb-ink dark:text-plumb-darkText
                      placeholder:text-plumb-subtle dark:placeholder:text-plumb-darkSubtle
                      outline-none
                      focus:border-plumb-mint focus:ring-2 focus:ring-plumb-focus/30
                      disabled:opacity-60
                      transition-colors
                    "
                  />

                  {mismatch && (
                    <p
                      id="password-mismatch"
                      className="mt-2 text-sm text-red-600 dark:text-red-400"
                    >
                      Your passwords don't match.
                    </p>
                  )}
                </div>

                {/* Submit */}
                <button
                  type="submit"
                  disabled={!canSubmit}
                  className="
                    mt-2 flex min-h-12 w-[100%] items-center justify-center
                    rounded-full px-5 py-3
                    bg-plumb-mint text-white
                    text-sm font-semibold
                    hover:bg-plumb-mintHover
                    focus-visible:outline-none
                    focus-visible:ring-2 focus-visible:ring-plumb-focus
                    focus-visible:ring-offset-2
                    disabled:cursor-not-allowed disabled:opacity-40
                    transition-colors
                  "
                >
                  {isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                      Updating password...
                    </span>
                  ) : (
                    "Update password"
                  )}
                </button>
              </form>
            )}

            {/* Footer */}
            <div className="mt-7 pt-5 border-t border-plumb-borderStrong dark:border-plumb-darkBorderStrong">
              <p className="text-center text-xs leading-relaxed text-plumb-subtle dark:text-plumb-darkSubtle">
                Need help? Contact{" "}
                <a
                  href="mailto:plumbumapp@gmail.com"
                  className="
                    font-medium text-plumb-mint
                    underline-offset-4 hover:underline
                    focus-visible:outline-none focus-visible:ring-2
                    focus-visible:ring-plumb-focus rounded-sm
                  "
                >
                  Plumbum support
                </a>
                .
              </p>
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-plumb-subtle dark:text-plumb-darkSubtle">
            Find a room. Meet people. Keep the connection going.
          </p>
        </div>
      </div>
    </IonContent>
  );
}

export default ResetPasswordContainer;
