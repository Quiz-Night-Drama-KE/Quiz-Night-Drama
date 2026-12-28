import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/features/legal/LegalPage";
import { LegalTable } from "@/features/legal/LegalTable";
import { OPERATOR_NAME, PRIVACY_EMAIL, SUPPORT_EMAIL, SUPPORT_WHATSAPP_DISPLAY, whatsAppSupportUrl } from "@/lib/site/contact";
import { publicPageMetadata } from "@/lib/site/seo";

export const metadata: Metadata = publicPageMetadata("Privacy Policy – Quiz Night Drama", "/privacy");

const PROVIDERS = [
  ["Supabase", "Database, sign-in, file storage", "Germany (Frankfurt)"],
  ["Vercel", "Hosting the app", "Global edge network"],
  ["Sentry", "Error and speed reports, without screen recording", "Germany"],
  ["Cloudflare", "Turnstile bot check on sign-in, sign-up and password forms", "Global"],
  ["Google", "Gemini AI, “Continue with Google” sign-in if you choose it, and YouTube clips and titles for music questions", "Global"],
  ["Resend", "Sending invitation, confirmation and password emails", "United States (storage) and Ireland (sending)"],
];

const RETENTION = [
  ["Team names, answers and scores", "Kept with the night’s results while the organization’s account is active. A team’s device token stops working when the night closes."],
  ["Join attempts (IP address and device code)", "Deleted by the daily clean-up once a day old."],
  ["Invitations", "Removed when accepted, declined or cancelled. An unanswered one stops working after 7 days and is deleted by the daily clean-up 30 days after that."],
  ["AI use records", "Deleted automatically after 90 days."],
  ["Questions, rounds and venue history", "While the organization’s account is active, so repeats can be avoided."],
  ["Rejection feedback for the AI", "Deleted automatically after 2 years."],
  ["Host accounts", "While active. Deleted straight away when removed from their only organization, or within 30 days of an account deletion request."],
  ["Everything in an organization, and the accounts of members in no other organization, when the owner deletes it", "Deleted straight away. Copies in backups are overwritten within the backup cycle below."],
  ["Security and error logs", "Up to 90 days, depending on the provider: error reports up to 90 days, server and database logs up to 30 days."],
  ["Backups", "Copies in our database backups are deleted within 7 days."],
  ["Billing records (once paid plans exist)", "7 years, as Kenyan tax law requires."],
];

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="28 December 2026">
      <p>
        {OPERATOR_NAME} (“we”, “us”) is based in Kenya. This policy explains what personal data we handle when
        hosts use Quiz Night Drama to plan and run quiz nights, and when teams play
        on their phones. We act under the Kenya Data Protection Act, 2019.
      </p>
      <p>
        Legal business name: Quiz Night Drama. For anything about your personal data,
        email <a href={`mailto:${PRIVACY_EMAIL}`}>{PRIVACY_EMAIL}</a>.
      </p>

      <h2>Who this covers</h2>
      <ul>
        <li>
          <strong>Hosts</strong>: people with a Quiz Night Drama account who plan
          and run nights for an organization (for example a venue or quiz
          company).
        </li>
        <li>
          <strong>Players</strong>: teams who join a night with a game code.
          Players don’t create an account.
        </li>
      </ul>
      <p>
        For data hosts add about their own quiz nights (questions, venues, team
        names), the host’s organization is the data controller and we process it
        on their behalf. For host accounts, we are the controller.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Host accounts</strong>: name, email address, password (stored
          hashed by our authentication provider) or Google sign-in details, the
          organization you belong to and your role in it.
        </li>
        <li>
          <strong>Invitations</strong>: the email address of a person you invite,
          their role and who invited them.
        </li>
        <li>
          <strong>AI use</strong>: who used an AI feature, which one, when and how
          much, so we can apply limits; and the reasons hosts give when they
          reject a suggestion.
        </li>
        <li>
          <strong>Quiz content</strong>: questions, answers, rounds, venue
          names, dates and anything you import (including past quiz exports
          such as Quiz.com files).
        </li>
        <li>
          <strong>Players</strong>: the team name you type, your team’s colour
          and avatar, answers and how quickly they were sent, scores, check-in
          votes, and any marks you flag with your note. We keep a random device
          code so you can rejoin the same team. We don’t ask for names, phone
          numbers or email addresses.
        </li>
        <li>
          <strong>Technical data</strong>: IP address, browser type, page
          addresses and error reports, used for security and fixing faults. When
          a team joins, we record the IP address and device code to stop PIN
          guessing.
        </li>
      </ul>

      <h2>How we use it</h2>
      <ul>
        <li>
          To run the service: sign-in, planning nights, showing questions on the
          venue screen and phones, scoring and leaderboards (contract).
        </li>
        <li>
          To stop repeated questions at the same venue and to improve AI
          suggestions using the reasons hosts give when they reject one
          (legitimate interest).
        </li>
        <li>
          To keep the service secure, limit abuse and fix problems (legitimate
          interest).
        </li>
        <li>
          To meet legal obligations, such as tax records for paid plans (legal
          obligation).
        </li>
      </ul>
      <p>We don’t sell personal data and don’t use it for advertising.</p>

      <h2>AI features</h2>
      <p>
        When a host asks the AI to write, check or sort questions, we send
        Google’s Gemini service what it needs for that task: the round topic and
        notes, questions and answers (including ones being imported), questions
        already asked at the venue and recent rejection feedback. To check
        whether an answer is out of date, Gemini may also search Google. We don’t
        send player data. We use the paid Gemini API. Under{" "}
        <a href="https://ai.google.dev/gemini-api/terms">Google’s terms</a> for
        paid use, Google doesn’t use what we send, or the AI’s replies, to
        improve its products, which includes training its models. It keeps them
        for a limited time to detect misuse and meet legal duties, and for 30
        days when Gemini searches Google.
      </p>

      <h2>Who we share it with</h2>
      <LegalTable label="Who we share data with" columns={["Provider", "What for", "Where"]} rows={PROVIDERS.map((cells) => ({ key: cells[0], cells }))} />
      <p>
        Some of these providers store data outside Kenya. We rely on their
        contractual safeguards. Your organization’s quiz data is never
        visible to other organizations.
      </p>

      <h2 id="retention">How long we keep it</h2>
      <LegalTable label="How long we keep data" columns={["Data", "Kept for"]} rows={RETENTION.map((cells) => ({ key: cells[0], cells }))} />

      <h2>Your rights</h2>
      <p>
        You can ask to see, correct, delete or move your personal data, object
        to or restrict how we use it, and withdraw consent where we rely on it.
        Players can ask the host to rename or remove their team, or contact us
        with the game code and team name. Email{" "}
        <a href={`mailto:${PRIVACY_EMAIL}`}>{PRIVACY_EMAIL}</a>. You can also complain to the Office of the Data Protection
        Commissioner (odpc.go.ke).
      </p>

      <h2>Children</h2>
      <p>
        Host accounts are for people aged 18 and over. Players under 18 should
        only take part with a parent’s or guardian’s permission, and should not
        use their real name as a team name.
      </p>

      <h2>Security</h2>
      <p>
        Data is encrypted in transit and at rest, each organization’s data is
        separated at the database level, and access by our staff is limited.
        If a breach puts your data at risk, we’ll tell the Commissioner within
        72 hours and tell you without undue delay.
      </p>

      <h2>Cookies and offline storage</h2>
      <p>
        We use only the cookies the app needs to work, and no advertising or
        analytics cookies. Our <Link href="/cookies">Cookie Policy</Link> lists
        them and what else is stored on your device.
      </p>

      <h2>Changes</h2>
      <p>
        We’ll inform the host by email at least 30 days before significant
        changes take effect. Questions? Email{" "}
        <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> or WhatsApp{" "}
        <a href={whatsAppSupportUrl()} target="_blank" rel="noopener noreferrer">
          {SUPPORT_WHATSAPP_DISPLAY}
        </a>
        .
      </p>
    </LegalPage>
  );
}
