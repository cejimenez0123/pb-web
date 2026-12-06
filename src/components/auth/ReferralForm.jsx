
import React, { useContext, useEffect, useRef, useState } from "react";

import Context from "../../context";
import authRepo from "../../data/authRepo";
import { useDialog } from "../../domain/usecases/useDialog";
import styles from "../../styles/style";

export default function ReferralForm({ onClose }) {
  const { setSuccess } = useContext(Context);
  const { closeDialog } = useDialog();

  const [referralLink, setReferralLink] = useState("");
  const [loading, setLoading] = useState(true);
  const [linkError, setLinkError] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);

  const [inviteError, setInviteError] = useState("");
  const [copied, setCopied] = useState(false);
  const [sent, setSent] = useState(false);

  const requestRef = useRef(0);

  const loadReferralLink = async () => {
    const requestId = ++requestRef.current;

    setLoading(true);
    setLinkError("");

    try {
      const data = await authRepo.generateReferral();

      if (requestRef.current !== requestId) return;

      if (!data?.referralLink) {
        throw new Error("Unable to prepare your invitation link.");
      }

      setReferralLink(data.referralLink);
    } catch (err) {
      if (requestRef.current !== requestId) return;

      setReferralLink("");
      setLinkError(
        err?.message || "Something went wrong preparing your link."
      );
    } finally {
      if (requestRef.current === requestId) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    loadReferralLink();

    return () => {
      requestRef.current += 1;
    };
  }, []);

  const handleClose = () => {
    onClose ? onClose() : closeDialog();
  };

  const copyLink = async () => {
    if (!referralLink) return false;

    try {
      await navigator.clipboard.writeText(referralLink);

      setCopied(true);
      setSuccess("Your invitation link has been copied.");

      return true;
    } catch {
      setCopied(false);
      setLinkError(
        "We couldn't copy the link automatically. You can select and copy it instead."
      );

      return false;
    }
  };

  const shareLink = async () => {
    if (!referralLink) return;

    try {
      if (navigator.share) {
        await navigator.share({
          title: "Join Plumbum",
          text: "I'd love for you to join me on Plumbum. Find your people, share your work, and connect through creativity.",
          url: referralLink,
        });
      } else {
        await copyLink();
      }
    } catch (err) {
      if (err?.name !== "AbortError") {
        setLinkError("Unable to share your invitation. Try copying the link instead.");
      }
    }
  };

  const sendInvite = async (e) => {
    e.preventDefault();

    if (sending) return;

    const cleanName = name.trim();
    const cleanEmail = email.trim();

    if (!cleanName || !cleanEmail) {
      setInviteError("Please enter their name and email.");
      return;
    }

    setSending(true);
    setInviteError("");
    setSent(false);

    try {
      await authRepo.referral({
        name: cleanName,
        email: cleanEmail,
      });

      setName("");
      setEmail("");
      setSent(true);

      setSuccess("Your invitation has been sent.");
    } catch (err) {
      setInviteError(
        err?.response?.data?.message ||
        err?.message ||
        "Unable to send your invitation."
      );
    } finally {
      setSending(false);
    }
  };

  const inputClass = `
    ${styles.input.base}
    w-[100%] min-h-12 rounded-xl px-4 py-3
    border border-plumb-borderStrong
    dark:border-plumb-darkBorderStrong
    focus-visible:ring-2 focus-visible:ring-plumb-focus
  `;

  const primaryButton = `
    ${styles.button.base}
    ${styles.button.primary}
    min-h-12 w-[100%] justify-center
    disabled:cursor-not-allowed disabled:opacity-50
  `;

  const secondaryButton = `
    ${styles.button.base}
    ${styles.button.secondary}
    min-h-12 w-[100%] justify-center
    disabled:cursor-not-allowed disabled:opacity-50
  `;

  return (
    <div
      className="
        w-[100%] max-w-xl
        max-h-[85vh] overflow-y-auto
        p-4 sm:p-6 md:p-7
        text-plumb-ink dark:text-plumb-darkText
      "
    >
      {/* Header */}
      <div className="mb-7 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-plumb-mint">
            Grow the community
          </p>

          <h2 className="mt-2 font-serif text-2xl font-semibold sm:text-3xl">
            Invite someone to Plumbum.
          </h2>

          <p className="mt-2 max-w-lg text-sm leading-relaxed text-plumb-muted dark:text-plumb-darkMuted">
            Know someone who would enjoy being here? Send them an
            invitation or share your personal link.
          </p>
        </div>

        <button
          type="button"
          onClick={handleClose}
          aria-label="Close invitation form"
          className="
            shrink-0 rounded-full p-2
            text-plumb-muted
            transition-colors
            hover:bg-plumb-surface
            dark:text-plumb-darkMuted
            dark:hover:bg-plumb-dark-surface
            focus-visible:outline-none
            focus-visible:ring-2 focus-visible:ring-plumb-focus
          "
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="h-5 w-5"
            aria-hidden="true"
          >
            <path d="m18 6-12 12M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Direct email invitation */}
      <section>
        <div className="mb-4">
          <h3 className="text-base font-semibold">
            Send an invitation by email
          </h3>

          <p className="mt-1 text-sm leading-relaxed text-plumb-muted dark:text-plumb-darkMuted">
            Add their details and we'll email them an invitation to
            Plumbum.
          </p>
        </div>

        {sent ? (
          <div
            role="status"
            aria-live="polite"
            className="
              rounded-2xl bg-plumb-mint/10 p-4
              dark:bg-plumb-mint/10
            "
          >
            <p className="font-medium text-plumb-ink dark:text-plumb-darkText">
              Invitation sent.
            </p>

            <p className="mt-1 text-sm leading-relaxed text-plumb-muted dark:text-plumb-darkMuted">
              Your invitation is on its way. You can invite someone
              else or share your link below.
            </p>

            <button
              type="button"
              onClick={() => setSent(false)}
              className="mt-3 text-sm font-semibold text-plumb-ink underline underline-offset-4 dark:text-plumb-darkText"
            >
              Invite someone else
            </button>
          </div>
        ) : (
          <form onSubmit={sendInvite} className="space-y-4">
            <div>
              <label
                htmlFor="referral-name"
                className="mb-2 block text-sm font-medium"
              >
                Their name
              </label>

              <input
                id="referral-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setInviteError("");
                }}
                placeholder="Enter their name"
                autoComplete="off"
                required
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="referral-email"
                className="mb-2 block text-sm font-medium"
              >
                Their email address
              </label>

              <input
                id="referral-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setInviteError("");
                }}
                placeholder="name@example.com"
                autoComplete="off"
                required
                className={inputClass}
              />
            </div>

            {inviteError && (
              <p
                role="alert"
                aria-live="polite"
                className="text-sm leading-relaxed text-red-700 dark:text-red-300"
              >
                {inviteError}
              </p>
            )}

            <button
              type="submit"
              disabled={sending || !name.trim() || !email.trim()}
              aria-busy={sending}
              className={primaryButton}
            >
              {sending ? "Sending invitation..." : "Send invitation"}
            </button>
          </form>
        )}
      </section>

      {/* Divider */}
      <div className="my-7 flex items-center gap-3">
        <div className="h-px flex-1 bg-plumb-borderStrong dark:bg-plumb-darkBorderStrong" />
        <span className="text-xs font-medium uppercase tracking-[0.12em] text-plumb-subtle dark:text-plumb-darkSubtle">
          Or share your link
        </span>
        <div className="h-px flex-1 bg-plumb-borderStrong dark:bg-plumb-darkBorderStrong" />
      </div>

      {/* Personal referral link */}
      <section>
        <h3 className="text-base font-semibold">
          Your personal invitation link
        </h3>

        <p className="mt-1 text-sm leading-relaxed text-plumb-muted dark:text-plumb-darkMuted">
          Share this wherever you like. Anyone with the link can use
          your invitation.
        </p>

        <div className="mt-4">
          {loading ? (
            <div
              role="status"
              className="
                flex min-h-14 items-center gap-3
                rounded-xl bg-plumb-surface px-4 py-3
                dark:bg-plumb-dark-surface
              "
            >
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-plumb-mint border-t-transparent" />
              <span className="text-sm text-plumb-muted dark:text-plumb-darkMuted">
                Preparing your invitation link...
              </span>
            </div>
          ) : !referralLink ? (
            <div className="rounded-xl bg-plumb-surface p-4 dark:bg-plumb-dark-surface">
              <p className="text-sm leading-relaxed text-plumb-muted dark:text-plumb-darkMuted">
                We couldn't prepare your invitation link.
              </p>

              {linkError && (
                <p
                  role="alert"
                  className="mt-2 text-sm text-red-700 dark:text-red-300"
                >
                  {linkError}
                </p>
              )}

              <button
                type="button"
                onClick={loadReferralLink}
                className="mt-3 text-sm font-semibold text-plumb-ink underline underline-offset-4 dark:text-plumb-darkText"
              >
                Try again
              </button>
            </div>
          ) : (
            <>
              <div
                className="
                  flex flex-col gap-2 rounded-xl
                  bg-plumb-surface p-2
                  dark:bg-plumb-dark-surface
                  sm:flex-row sm:items-center
                "
              >
                <input
                  value={referralLink}
                  readOnly
                  aria-label="Your personal invitation link"
                  onFocus={(e) => e.target.select()}
                  className="
                    min-w-0 w-[100%] flex-1
                    rounded-lg bg-transparent px-3 py-3
                    text-sm text-plumb-ink
                    outline-none
                    dark:text-plumb-darkText
                    focus-visible:ring-2 focus-visible:ring-plumb-focus
                  "
                />

                <button
                  type="button"
                  onClick={copyLink}
                  className="
                    flex min-h-11 w-[100%] shrink-0
                    items-center justify-center gap-2
                    rounded-lg px-5 py-3
                    bg-plumb-mint/15
                    text-sm font-semibold text-plumb-ink
                    transition-colors hover:bg-plumb-mint/25
                    dark:text-plumb-darkText
                    focus-visible:outline-none
                    focus-visible:ring-2 focus-visible:ring-plumb-focus
                    sm:w-auto
                  "
                >
                  {copied ? (
                    <>
                      <span aria-hidden="true">✓</span>
                      Copied
                    </>
                  ) : (
                    <>
                      <span aria-hidden="true">▢</span>
                      Copy link
                    </>
                  )}
                </button>
              </div>

              {linkError && (
                <p
                  role="alert"
                  className="mt-2 text-sm leading-relaxed text-red-700 dark:text-red-300"
                >
                  {linkError}
                </p>
              )}

              {copied && (
                <p
                  role="status"
                  aria-live="polite"
                  className="mt-2 text-sm font-medium text-plumb-mint"
                >
                  Link copied. It's ready to share.
                </p>
              )}

              <div className="mt-3">
                <button
                  type="button"
                  onClick={shareLink}
                  className={secondaryButton}
                >
                  Share invitation
                </button>
              </div>
            </>
          )}
        </div>
      </section>

      <p className="mt-7 text-center text-xs leading-relaxed text-plumb-subtle dark:text-plumb-darkSubtle">
        Good connections grow when they're shared.
      </p>
    </div>
  );
}

// import React, { useContext, useEffect, useState } from "react";

// import Context from "../../context";
// import authRepo from "../../data/authRepo";
// import { useDialog } from "../../domain/usecases/useDialog";

// export default function ReferralForm({ onClose }) {
//   const { setSuccess } = useContext(Context);
//   const { closeDialog } = useDialog();

//   const [referralLink, setReferralLink] = useState("");
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState("");

//   const [name, setName] = useState("");
//   const [email, setEmail] = useState("");
//   const [sending, setSending] = useState(false);

//   useEffect(() => {
//     let active = true;

//     const generateLink = async () => {
//       try {
//         const data = await authRepo.generateReferral();

//         if (!active) return;

//         if (!data?.referralLink) {
//           throw new Error("Unable to generate your invitation.");
//         }

//         setReferralLink(data.referralLink);
//       } catch (err) {
//         if (active) {
//           setError(err?.message || "Something went wrong.");
//         }
//       } finally {
//         if (active) setLoading(false);
//       }
//     };

//     generateLink();

//     return () => {
//       active = false;
//     };
//   }, []);

//   const handleClose = () => {
//     onClose ? onClose() : closeDialog();
//   };

//   const copyLink = async () => {
//     try {
//       await navigator.clipboard.writeText(referralLink);
//       setSuccess("Your invitation link has been copied.");
//     } catch {
//       setError("Unable to copy your link.");
//     }
//   };

//   const shareLink = async () => {
//     try {
//       if (navigator.share) {
//         await navigator.share({
//           title: "Join Plumbum",
//           text: "I'd love for you to join me on Plumbum. Find your people, share your work, and connect through creativity.",
//           url: referralLink,
//         });
//       } else {
//         await copyLink();
//       }
//     } catch (err) {
//       if (err?.name !== "AbortError") {
//         setError("Unable to share your invitation.");
//       }
//     }
//   };

//   const retry = async () => {
//     setLoading(true);
//     setError("");

//     try {
//       const data = await authRepo.generateReferral();

//       if (!data?.referralLink) {
//         throw new Error("Unable to generate your invitation.");
//       }

//       setReferralLink(data.referralLink);
//     } catch (err) {
//       setError(err?.message || "Something went wrong.");
//     } finally {
//       setLoading(false);
//     }
//   };

//   const sendInvite = async (e) => {
//     e.preventDefault();

//     if (!name.trim() || !email.trim()) {
//       setError("Please enter their name and email.");
//       return;
//     }

//     setSending(true);
//     setError("");

//     try {
//       await authRepo.referral({
//         name: name.trim(),
//         email: email.trim(),
//       });

//       setName("");
//       setEmail("");
//       setSuccess("Your invitation has been sent.");
//     } catch (err) {
//       setError(
//         err?.response?.data?.message ||
//         err?.message ||
//         "Unable to send your invitation."
//       );
//     } finally {
//       setSending(false);
//     }
//   };

//   return (
//     <div
//       className="
//         w-[100%] md:min-w-[28em]
//         rounded-3xl p-5 sm:p-7
//         text-plumb-ink dark:text-plumb-darkText
//       "
//     >
//       {/* Header */}
//       <div className="flex justify-between gap-4 mb-6">
//         <div>
//           <p className="text-xs font-semibold uppercase tracking-widest text-plumb-mint">
//             Grow the community
//           </p>

//           <h2 className="mt-2 text-2xl font-semibold">
//             Bring someone in.
//           </h2>

//           <p className="mt-2 text-sm leading-relaxed text-plumb-muted dark:text-plumb-darkMuted">
//             Know someone who would enjoy being part of Plumbum?
//             Send them an invitation.
//           </p>
//         </div>

//         <button
//           type="button"
//           onClick={handleClose}
//           aria-label="Close"
//           className="shrink-0 rounded-full p-2 hover:bg-plumb-surface dark:hover:bg-plumb-dark-surface"
//         >
//           <svg
//             viewBox="0 0 24 24"
//             fill="none"
//             stroke="currentColor"
//             strokeWidth="1.8"
//             className="w-5 h-5"
//           >
//             <path d="m18 6-12 12M6 6l12 12" />
//           </svg>
//         </button>
//       </div>

//       {/* Email invitation */}
//       <form onSubmit={sendInvite}>
//         <div className="
//           rounded-2xl p-4
//           bg-plumb-surface dark:bg-plumb-dark-surface
//           border border-plumb-borderStrong dark:border-plumb-darkBorderStrong
//         ">
//           <p className="text-sm font-semibold">
//             Send a personal invitation
//           </p>

//           <p className="mt-2 text-sm leading-relaxed text-plumb-muted dark:text-plumb-darkMuted">
//             Invite someone directly. We'll send them an email with a link to join.
//           </p>

//           <div className="mt-4 space-y-3">
//             <div>
//               <label
//                 htmlFor="referral-name"
//                 className="block mb-2 text-sm font-medium"
//               >
//                 Their name
//               </label>

//               <input
//                 id="referral-name"
//                 type="text"
//                 value={name}
//                 onChange={(e) => setName(e.target.value)}
//                 placeholder="Enter their name"
//                 autoComplete="name"
//                 required
//                 className="
//                   w-[100%] rounded-xl px-4 py-3
//                   bg-plumb-canvas dark:bg-plumb-dark-canvas
//                   border border-plumb-borderStrong dark:border-plumb-darkBorderStrong
//                   text-plumb-ink dark:text-plumb-darkText
//                   placeholder:text-plumb-subtle
//                   focus:outline-none focus:ring-2 focus:ring-plumb-mint
//                 "
//               />
//             </div>

//             <div>
//               <label
//                 htmlFor="referral-email"
//                 className="block mb-2 text-sm font-medium"
//               >
//                 Their email
//               </label>

//               <input
//                 id="referral-email"
//                 type="email"
//                 value={email}
//                 onChange={(e) => setEmail(e.target.value)}
//                 placeholder="name@example.com"
//                 autoComplete="email"
//                 required
//                 className="
//                   w-[100%] rounded-xl px-4 py-3
//                   bg-plumb-canvas dark:bg-plumb-dark-canvas
//                   border border-plumb-borderStrong dark:border-plumb-darkBorderStrong
//                   text-plumb-ink dark:text-plumb-darkText
//                   placeholder:text-plumb-subtle
//                   focus:outline-none focus:ring-2 focus:ring-plumb-mint
//                 "
//               />
//             </div>

//             <button
//               type="submit"
//               disabled={sending || !name.trim() || !email.trim()}
//               className="
//                 min-h-12 w-[100%] rounded-full px-5 py-3
//                 bg-plumb-mint text-white
//                 text-sm font-semibold
//                 hover:bg-plumb-mintHover
//                 disabled:opacity-40
//                 transition-colors
//               "
//             >
//               {sending ? "Sending invitation..." : "Send invitation"}
//             </button>
//           </div>
//         </div>
//       </form>

//       {/* Error */}
//       {error && (
//         <p className="mt-3 text-sm text-red-600 dark:text-red-300">
//           {error}
//         </p>
//       )}

//       {/* Divider */}
//       <div className="flex items-center gap-3 my-6">
//         <div className="h-px flex-1 bg-plumb-borderStrong dark:bg-plumb-darkBorderStrong" />
//         <span className="text-xs text-plumb-subtle dark:text-plumb-darkSubtle">
//           OR SHARE YOUR LINK
//         </span>
//         <div className="h-px flex-1 bg-plumb-borderStrong dark:bg-plumb-darkBorderStrong" />
//       </div>

//       {/* Referral link */}
//       <div>
//         <label className="block mb-2 text-sm font-medium">
//           Your referral link
//         </label>

//         {loading ? (
//           <p className="text-sm text-plumb-muted dark:text-plumb-darkMuted">
//             Preparing your invitation...
//           </p>
//         ) : !referralLink ? (
//           <div>
//             <p className="text-sm text-plumb-muted dark:text-plumb-darkMuted">
//               Unable to prepare your referral link.
//             </p>

//             <button
//               type="button"
//               onClick={retry}
//               className="mt-3 text-sm font-semibold text-plumb-mint"
//             >
//               Try again
//             </button>
//           </div>
//         ) : (
//           <div className="
//             flex items-center gap-2 rounded-xl p-2
//             bg-plumb-surface dark:bg-plumb-dark-surface
//             border border-plumb-borderStrong dark:border-plumb-darkBorderStrong
//           ">
//             <input
//               value={referralLink}
//               readOnly
//               aria-label="Referral link"
//               onFocus={(e) => e.target.select()}
//               className="
//                 min-w-0 flex-1 bg-transparent px-2
//                 text-sm outline-none
//                 text-plumb-ink dark:text-plumb-darkText
//               "
//             />

//             <button
//               type="button"
//               onClick={copyLink}
//               aria-label="Copy referral link"
//               className="
//                 rounded-lg p-3
//                 bg-plumb-mint/10 text-plumb-mint
//                 hover:bg-plumb-mint/20
//               "
//             >
//               Copy
//             </button>
//           </div>
//         )}
//       </div>

//       {/* Share actions */}
//       <div className="mt-4 flex flex-col gap-3">
//         <button
//           type="button"
//           onClick={shareLink}
//           disabled={!referralLink || loading}
//           className="
//             min-h-12 w-[100%] rounded-full px-5 py-3
//             bg-plumb-mint text-white
//             text-sm font-semibold
//             hover:bg-plumb-mintHover
//             disabled:opacity-40
//             transition-colors
//           "
//         >
//           Share invitation
//         </button>

//         <button
//           type="button"
//           onClick={copyLink}
//           disabled={!referralLink || loading}
//           className="
//             min-h-11 rounded-full px-5 py-2
//             text-sm font-medium
//             text-plumb-ink dark:text-plumb-darkText
//             hover:bg-plumb-surface dark:hover:bg-plumb-dark-surface
//             disabled:opacity-40
//           "
//         >
//           Copy link instead
//         </button>
//       </div>

//       <p className="mt-5 text-center text-xs text-plumb-subtle dark:text-plumb-darkSubtle">
//         Good connections grow when they're shared.
//       </p>
//     </div>
//   );
// }
