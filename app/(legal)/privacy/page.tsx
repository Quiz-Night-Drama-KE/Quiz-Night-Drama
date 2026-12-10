import type { Metadata } from "next";
import { LegalPage } from "@/features/legal/LegalPage";
import { OPERATOR_NAME, PRIVACY_EMAIL, SUPPORT_EMAIL, SUPPORT_WHATSAPP_DISPLAY, whatsAppSupportUrl } from "@/lib/site/contact";
import { publicPageMetadata } from "@/lib/site/seo";

export const metadata: Metadata = publicPageMetadata("Privacy Policy – Quiz Night Drama", "/privacy");

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="6 December 2026">
      <p>
        Quiz Night Drama (“we”, “us”) is run by {OPERATOR_NAME}, Kenya. This policy explains what personal data we handle when
        hosts use Quiz Night Drama to plan and run quiz nights, and when teams play
        on their phones. We act under the Kenya Data Protection Act, 2019.
        Quiz Night Drama is not a commercial service and currently serves a
        single host, so we are not registered with the Office of the Data
        Protection Commissioner.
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
          hashed by our authentication provider) or Google sign-in details, and
          the organization you belong to.
        </li>
        <li>
          <strong>Quiz content</strong>: questions, answers, rounds, venue
          names, dates, info slides and images you upload or import (including
          past quiz exports such as Quiz.com files).
        </li>
        <li>
          <strong>Players</strong>: the team name you type, your answers,
          scores, and any marks you flag. We keep a random device token so you
          can rejoin the same team. We don’t ask for names, phone numbers or
          email addresses.
        </li>
        <li>
          <strong>Technical data</strong>: IP address, browser type and error
          logs, kept for security and fixing faults.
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
        When a host asks the AI to write or check questions, we send the round
        topic, the night’s existing questions and recent rejection feedback to
        Anthropic. We don’t send player data. Anthropic processes this under its
        commercial terms, which say it doesn’t train its models on this data, and
        keeps it only for a limited period for safety and abuse monitoring.
      </p>

      <h2>Who we share it with</h2>
      <table>
        <thead>
          <tr>
            <th>Provider</th>
            <th>What for</th>
            <th>Where</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Supabase</td>
            <td>Database, sign-in, file storage</td>
            <td>[Region, e.g. EU (Frankfurt)]</td>
          </tr>
          <tr>
            <td>Vercel</td>
            <td>Hosting the app</td>
            <td>Global edge network</td>
          </tr>
          <tr>
            <td>Anthropic</td>
            <td>AI question writing</td>
            <td>United States</td>
          </tr>
          <tr>
            <td>Google</td>
            <td>“Continue with Google” sign-in, if you choose it</td>
            <td>Global</td>
          </tr>
        </tbody>
      </table>
      <p>
        Some of these providers store data outside Kenya. We rely on their
        contractual safeguards and [the appropriate safeguards required by
        section 48–50 of the Act]. Your organization’s quiz data is never
        visible to other organizations.
      </p>

      <h2 id="retention">How long we keep it</h2>
      <table>
        <thead>
          <tr>
            <th>Data</th>
            <th>Kept for</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Team names, answers, scores and device tokens</td>
            <td>
              Deleted automatically 90 days after the night closes, by a daily
              clean-up job.
            </td>
          </tr>
          <tr>
            <td>Questions, rounds and venue history</td>
            <td>
              While the organization’s account is active, so repeats can be
              avoided.
            </td>
          </tr>
          <tr>
            <td>Rejection feedback for the AI</td>
            <td>Deleted automatically after 2 years.</td>
          </tr>
          <tr>
            <td>Host accounts</td>
            <td>
              While active. Deleted straight away when removed from their only
              organization, or within 30 days of an account deletion request.
            </td>
          </tr>
          <tr>
            <td>Everything in an organization, and the accounts of members in no other organization, when the owner deletes it</td>
            <td>
              Deleted straight away. Copies in backups are overwritten within
              the backup cycle below.
            </td>
          </tr>
          <tr>
            <td>Security and error logs</td>
            <td>Up to 90 days.</td>
          </tr>
          <tr>
            <td>Backups</td>
            <td>Overwritten on a rolling cycle of up to [7–30] days.</td>
          </tr>
          <tr>
            <td>Billing records (once paid plans exist)</td>
            <td>7 years, as Kenyan tax law requires.</td>
          </tr>
        </tbody>
      </table>

      <h2>Your rights</h2>
      <p>
        You can ask to see, correct, delete or move your personal data, object
        to or restrict how we use it, and withdraw consent where we rely on it.
        Players can ask the host to rename or remove their team, or contact us
        with the game code and team name. Email{" "}
        <a href={`mailto:${PRIVACY_EMAIL}`}>{PRIVACY_EMAIL}</a>; we reply within
        [21] days. You can also complain to the Office of the Data Protection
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
        separated at the database level, and staff access is limited and logged.
        If a breach puts your data at risk, we’ll tell the Commissioner within
        72 hours and tell you without undue delay.
      </p>

      <h2>Cookies and offline storage</h2>
      <p>
        We use only essential cookies to keep you signed in. The installable app
        stores the page shell on your device so it opens quickly; it doesn’t
        store answers or account data offline.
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
