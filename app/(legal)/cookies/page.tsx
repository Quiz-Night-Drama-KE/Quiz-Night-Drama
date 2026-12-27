import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/features/legal/LegalPage";
import { PRIVACY_EMAIL } from "@/lib/site/contact";
import { publicPageMetadata } from "@/lib/site/seo";

export const metadata: Metadata = publicPageMetadata("Cookie Policy – Quiz Night Drama", "/cookies");

type StoredItem = { name: string; purpose: string; duration: string };

const NECESSARY_COOKIES: StoredItem[] = [
  { name: "sb-<project>-auth-token", purpose: "Keeps a host signed in. Long values are split into parts ending .0, .1 and so on.", duration: "Up to 400 days, or until you close the browser if you untick “Keep me signed in”. Removed when you sign out." },
  { name: "sb-<project>-auth-token-code-verifier", purpose: "Completes Google sign-in and email links securely.", duration: "Removed once sign-in finishes, otherwise up to 400 days." },
  { name: "qnd-session-only", purpose: "Remembers that a host unticked “Keep me signed in”.", duration: "Until you close the browser or sign out." },
  { name: "tn_org", purpose: "Remembers which organization a host is working in.", duration: "1 year." },
  { name: "tn_device", purpose: "A random code for a player’s phone, used to rejoin a team and to limit PIN guessing.", duration: "1 year." },
  { name: "tn_team", purpose: "Keeps a phone connected to its team during a game.", duration: "12 hours, or until the team leaves the game." },
];

const PREFERENCES: StoredItem[] = [
  { name: "view:<page>", purpose: "List or grid view on a host page.", duration: "Until you clear your browser data." },
  { name: "tn-venue-sound", purpose: "Whether sound is on for the venue screen.", duration: "Until you clear your browser data." },
  // Lights down is switched off for now; nothing stores this.
  // { name: "tn-lights-down", purpose: "Whether the venue screen is dimmed.", duration: "Until you clear your browser data." },
  { name: "qnd:welcome-tour-dismissed:<account id>", purpose: "Stops the welcome tour opening again.", duration: "Until you take the tour again or clear your browser data." },
  { name: "qnd:setup-checklist-later", purpose: "Keeps the setup checklist closed after you close it.", duration: "A copy lasts for the browser tab, and a copy stays until you clear your browser data." },
];

function StorageTable({ items }: Readonly<{ items: StoredItem[] }>) {
  return (
    <table>
      <thead>
        <tr>
          <th>Name</th>
          <th>What for</th>
          <th>How long</th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => (
          <tr key={item.name}>
            <td>
              <code className="break-all">{item.name}</code>
            </td>
            <td>{item.purpose}</td>
            <td>{item.duration}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function CookiesPage() {
  return (
    <LegalPage title="Cookie Policy" updated="25 December 2026">
      <p>
        This page lists what Quiz Night Drama stores in your browser. We set only the cookies the app needs to work. We don’t
        use advertising, analytics or other non-essential cookies, so we don’t show a cookie banner.
      </p>

      <h2>Strictly necessary cookies</h2>
      <p>The app can’t sign you in or keep your team in a game without these.</p>
      <StorageTable items={NECESSARY_COOKIES} />

      <h2>Choices saved on your device</h2>
      <p>
        These are not cookies and are not strictly necessary. They sit in your browser’s local or session storage, remember
        choices you make, and are not sent to us.
      </p>
      <StorageTable items={PREFERENCES} />

      <h2>Offline files</h2>
      <p>
        The installable app keeps its own icons, fonts, images and program files on your device (in a cache called{" "}
        <code className="break-all">quiz-night-drama-static-v2</code>) so it opens quickly. It doesn’t store pages, answers or
        account data.
      </p>

      <h2>Other companies</h2>
      <ul>
        <li>
          <strong>Cloudflare Turnstile</strong> checks that sign-in, sign-up and password forms are used by a person. Cloudflare
          receives your IP address and details about your browser for this check.
        </li>
        <li>
          <strong>YouTube</strong> plays the clips in music questions, in its privacy-enhanced player, on the host’s screen
          only. YouTube may store its own data on that device when a clip is loaded.
        </li>
        <li>
          <strong>Google</strong> sets its own cookies on its sign-in pages if you choose “Continue with Google”.
        </li>
      </ul>

      <h2>Your choices</h2>
      <p>
        You can delete or block cookies and storage in your browser settings. If you block the necessary cookies, you won’t be
        able to sign in or join a game. See our <Link href="/privacy">Privacy Policy</Link> for how we handle personal data, or
        email <a href={`mailto:${PRIVACY_EMAIL}`}>{PRIVACY_EMAIL}</a>.
      </p>
    </LegalPage>
  );
}
