
import { IonContent, useIonRouter } from "@ionic/react";
import Paths from "../core/paths";
import useScrollTracking from "../core/useScrollTracking";
import styles from "../styles/style";
import { Capacitor } from "@capacitor/core";

// Replace with your published App Store URL.
const APP_STORE_URL = "https://apps.apple.com/us/app/plumbum-writers/id6751230895"

export default function AboutContainer() {
  const router = useIonRouter();

  useScrollTracking({ name: "About" });

  const isNative = Capacitor.isNativePlatform();

  return (
    <IonContent scrollY={true} fullscreen={true}>
      <main
        className={[
          styles.pageShell.base,
          isNative ? styles.pageShell.body : styles.pageShell.padded,
          "w-[100%] max-w-6xl mx-auto",
          "px-4 sm:px-6 lg:px-10",
        ].join(" ")}
      >
        {/* INTRODUCTION */}
        <header className="max-w-3xl mx-auto w-[100%]">
          <p className={styles.about.eyebrow + " dark:bg-transparent"}>
            About Plumbum
          </p>

          <h1
            className={[
              styles.about.welcome,
              "dark:bg-transparent",
              "text-balance",
            ].join(" ")}
          >
        
            Meet people. <br />
            Cultivate the creative connection.
          </h1>

          <p className="font-open-sans px-2 sm:px-4 pb-8 text-pretty leading-relaxed">
        Plumbum is about helping foster creativity amongst creative people, outside of the creative event circuit.
        Work together in a room, we make it easy to try again to find the right space for you!
        Maintain connections, in smaller spaces, with people who you appreciate and appreciate you.
          </p>
        </header>

        {/* 01. APP STORE */}
        <section className={styles.about.start + " mt-8 sm:mt-12"}>
          <div className={[
            styles.about.section,
            "max-w-3xl mx-auto w-[100%]",
          ].join(" ")}>
            <p className={styles.pageShell.sectionLabel}>
              01 / Take us with you
            </p>

            <h2 className={styles.about.sectionTitle}>
              Plumbum is now on the App Store.
            </h2>

            <p className={styles.about.sectionBody}>
              Your creative community, your rooms, and the things
              you're working on — a little closer. Download Plumbum
              for iPhone, or keep exploring right here in your browser.
            </p>

            {!isNative && (
              <div className="flex flex-wrap justify-center gap-3 mt-6">
                <a
                  href={APP_STORE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={[
                    styles.button.base,
                    styles.button.primary,
                    "w-full sm:w-auto text-center min-h-11",
                  ].join(" ")}
                >
                  Download on the App Store
                </a>
              </div>
            )}

            {isNative && (
              <p className="text-xs text-center opacity-70 mt-5">
                You're already using Plumbum. Welcome.
              </p>
            )}
          </div>
        </section>

        {/* 02. EVENTS */}
        <section className={styles.about.start + " mt-8 sm:mt-12"}>
          <div className={[
            styles.about.section,
            "max-w-3xl mx-auto w-[100%]",
          ].join(" ")}>
            <p className={styles.pageShell.sectionLabel}>
              02 / See what's happening
            </p>

            <h2 className={styles.about.sectionTitle}>
              Start with a gathering.
            </h2>

            <p className={styles.about.sectionBody}>
             A creative life needs more than time in the studio or at the writing desk. 
             It needs music, movement, conversation, new places, and unexpected encounters.
             From dance nights, exhbitions, performances and workshops,
            We curate the events that we'd go too. Come to experience a life that is creative
            </p>

            <p className={styles.about.sectionBody + " mt-3"}>
              The calendar is free to browse. No account needed.
            </p>

            <div className="flex flex-wrap justify-center gap-3 mt-6">
              <button
                type="button"
                onClick={() => router.push(Paths.calendar())}
                className={[
                  styles.button.base,
                  styles.button.primary,
                  "w-full sm:w-auto text-center min-h-11",
                ].join(" ")}
              >
                Explore events
              </button>
            </div>
          </div>
        </section>

        {/* WHAT MAKES PLUMBUM DIFFERENT */}
      <section
          className="
            w-[100%] max-w-5xl mx-auto
            grid grid-cols-1 sm:grid-cols-2
            pt-12 sm:pt-16
            pb-12
            gap-x-8 lg:gap-x-12
            gap-y-8 lg:gap-y-12
          "
        >
          <FeatureBlock title="Rooms, not feeds">
            A room is a place for your work and the things you're
            collecting along the way. It's a place to curate,
            inspired by workshops, it can be a library, it can be a place for feedback. 
            It's what you decide to do with your room to create and share!
        
          </FeatureBlock>

          <FeatureBlock title="Work at your own pace">
            Not everything needs to be finished, not everything needs to be public, private, or close friends.
            A select group to share how you want to share yourself. No over exposure!
          </FeatureBlock>

          <FeatureBlock title="Roles, not followers">
            No artist's suc
            Bring people into your collections as editors, writers,
            commenters, or readers. Collaboration is about having
            people who can actually participate in your work, not
            collecting another number on a profile.
          </FeatureBlock>

          <FeatureBlock title="Connections that continue">
       Our goal is helping you cultivate the connection the creative life that you want. 
       It means not missing out on a connection, when you were already close. 
       Continue the conversations after events. Hear from organziers what's next!
          </FeatureBlock>
        </section>


        {/* 03. REQUEST TO JOIN */}
        <section className={styles.about.start + " mt-4 sm:mt-8"}>
          <div className={[
            styles.about.section,
            "max-w-3xl mx-auto w-[100%]",
          ].join(" ")}>
            <p className={styles.pageShell.sectionLabel}>
              03 / Find your people
            </p>

            <h2 className={styles.about.sectionTitle}>
              There's room for you here.
            </h2>

            <p className={styles.about.sectionBody}>
              Plumbum is a community built around creative work,
              shared interests, and the people who make things
              happen together.
            </p>

            <p className={styles.about.sectionBody + " mt-4"}>
              To become a member and participate, submit a request
              to join.
            </p>

            <p className={styles.about.sectionBody + " mt-4"}>
              We're growing intentionally, making room for new
              perspectives while caring for the culture we're
              building together. It's not about exclusivity.
              It's about creating the space we need!
            </p>

            <div className="flex flex-wrap justify-center gap-3 mt-6">
              <button
                type="button"
                onClick={() => router.push(Paths.onboard)}
                className={[
                  styles.button.base,
                  styles.button.primary,
                  "w-full sm:w-auto text-center min-h-11",
                ].join(" ")}
              >
                Request to join
              </button>
            </div>

            <p className="text-xs text-center opacity-70 mt-4">
              Submitting a request is the first step toward membership.
            </p>
          </div>
        </section>

        {/* FOOTER */}
        <div className="pt-8 justify-center flex flex-row sm:pt-12">
          <AboutLegalFooter />
        </div>
      </main>
    </IonContent>
  );
}




function FeatureBlock({ title, children }) {
  return (
    <div className={[
      styles.about.section,
      "min-w-0",
    ].join(" ")}>
      <h3 className={styles.about.featureTitle}>
        {title}
      </h3>

      <p className={styles.about.featureBody}>
        {children}
      </p>
    </div>
  );
}

function AboutLegalFooter() {
  const legalLinks = [
    { label: "Terms of Service", href: Paths.terms },
  ];

  return (
    <footer className="
      mt-12 border-t
       max-w-3xl mx-auto
      flex flex-col
      dark:text-plumb-darkText
      border-current/15
      pt-12 sm:pt-16
      pb-8
    ">
      <div className="flex flex-col gap-5 text-center sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-sm mx-auto sm:mx-0">
          <p className="text-sm font-medium">
            Plumbum
          </p>

          <p className="mt-1 text-xs leading-relaxed opacity-70">
            A place to find your people, make room for your work,
            and keep the connection going.
          </p>

          <br />

          <p className="mt-4 text-xs opacity-60">
            © {new Date().getFullYear()} Plumbum.
            <br />
            All rights reserved.
          </p>

          {legalLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="
                inline-block mt-3
                underline-offset-4 hover:underline
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-offset-2
                rounded-sm
              "
            >
              {link.label}
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}


const aboutQuotes = [
  {
    text: "Few artists thrive in solitude and nothing is more stimulating than the conflict of minds with similar interests.",
    author: "Arthur C. Clarke",
    source: "Childhood's End (1953)",
  },
  {
    text: "No one creates alone, of and by himself.",
    author: "Henry Miller",
  },
  {
    text: "Alone we can do so little; together we can do so much.",
    author: "Helen Keller",
  },
  {
    text: "To be successful and to grow as an artist you really have to open up. You have to let people in.",
    author: "Maisie Williams",
  },
  {
    text: "You can't play a symphony alone, it takes an orchestra to play it.",
    author: "Navjot Singh Sidhu",
  },
];

function AboutQuote() {
  const [quoteIndex, setQuoteIndex] = useState(() =>
    Math.floor(Math.random() * aboutQuotes.length)
  );
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    let fadeTimer;
    let nextTimer;

    const interval = window.setInterval(() => {
      if (document.hidden) return;

      setVisible(false);

      fadeTimer = window.setTimeout(() => {
        setQuoteIndex((current) =>
          (current + 1) % aboutQuotes.length
        );

        setVisible(true);
      }, 660);
    }, 4000);

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(fadeTimer);
      window.clearTimeout(nextTimer);
    };
  }, []);

  const quote = aboutQuotes[quoteIndex];

  return (
    <div
      className="
        max-w-3xl mx-auto w-[100%]
        min-h-[190px] sm:min-h-[210px]
        flex flex-col items-center justify-center
        text-center px-4 sm:px-8
      "
    >
      <blockquote
        aria-live="polite"
        aria-atomic="true"
        className={[
          "transition-opacity duration-[900ms] ease-in-out",
          visible ? "opacity-100" : "opacity-0",
        ].join(" ")}
      >
        <p className="
          font-serif italic
          text-xl sm:text-2xl lg:text-3xl
          leading-relaxed tracking-tight
          text-balance
        ">
          “{quote.text}”
        </p>

        <footer className="mt-5 text-xs tracking-wide opacity-60">
          {quote.author}
          {quote.source && (
            <> · <em>{quote.source}</em></>
          )}
        </footer>
      </blockquote>
    </div>
  );
}
