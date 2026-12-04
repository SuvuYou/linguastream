import Link from "next/link";

const SECTIONS: { title: string; items: string[] }[] = [
  {
    title: "What is stored",
    items: [
      "Your account: email address, display name, the languages you chose and your level.",
      "Your settings, such as subtitle style, word colours and playback options.",
      "The videos you add: their YouTube ID, title, channel and the subtitle track the extension copied from the player, with the translations and word analysis made from it.",
      "Your words, their status, meanings and notes, the places you saved them from, your lists, flashcards and review history.",
      "Counters of what you used today (video minutes, AI lookups), to keep everyone within the limits.",
    ],
  },
  {
    title: "What is never stored",
    items: [
      "Video or audio. Videos play from YouTube in its own player; this server never downloads anything from YouTube.",
      "Your password. Sign-in is handled by Firebase.",
    ],
  },
  {
    title: "Where it is stored",
    items: [
      "On a private server in Germany, in a database that only this app uses.",
      "Nightly backups are kept off the server and expire after at most 30 days.",
    ],
  },
  {
    title: "Who processes it",
    items: [
      "Firebase (Google): sign-in with your email address.",
      "Gemini (Google): subtitle lines are sent to translate them, add punctuation and explain words. Only the text is sent, not who you are.",
      "Sentry: error reports, without subtitle text or personal data.",
      "The server and database host in Germany.",
    ],
  },
  {
    title: "Who can see it",
    items: [
      "Only you. Your videos, subtitles and words are not shared with other users, and no admin screen shows them.",
      "Dictionary translations and AI explanations of single words are cached and reused for everyone; they contain no personal data.",
    ],
  },
  {
    title: "Deleting your data",
    items: [
      "You can delete single words, lists and videos at any time.",
      "To delete your whole account, use Delete my account on the Account page. Everything listed above is removed within 30 days; backups expire within another 30.",
    ],
  },
];

export default function PrivacyNote() {
  return (
    <article className="mx-auto flex w-full max-w-[720px] flex-col gap-6 p-6 max-[560px]:p-4">
      <header className="flex flex-col gap-2">
        <h1 className="text-[26px] leading-tight font-bold tracking-[-0.01em]">Privacy note</h1>
        <p className="text-sm text-text-2">
          LinguaStream is a private project for a few friends. This page says what it keeps about you and why.
        </p>
      </header>
      {SECTIONS.map((section) => (
        <section key={section.title} className="flex flex-col gap-2">
          <h2 className="text-base font-semibold">{section.title}</h2>
          <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm text-text-2">
            {section.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ))}
      <Link href="/account" className="self-start text-sm text-accent-text underline underline-offset-4">
        Back to your account
      </Link>
    </article>
  );
}
