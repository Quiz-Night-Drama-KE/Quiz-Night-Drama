import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/features/legal/LegalPage";
import { OPERATOR_NAME, SUPPORT_EMAIL, SUPPORT_WHATSAPP_DISPLAY, whatsAppSupportUrl } from "@/lib/site/contact";
import { publicPageMetadata } from "@/lib/site/seo";

export const metadata: Metadata = publicPageMetadata("Terms of Service – Quiz Night Drama", "/terms");

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service" updated="25 December 2026">
      <p>
        These terms are an agreement between you and {OPERATOR_NAME} [legal business name and registration] (“we”, “us”) for using the Quiz Night Drama app. By creating an
        account or joining a game you agree to them. If you use Quiz Night Drama for an organization, you confirm you can agree
        on its behalf.
      </p>

      <h2>The service</h2>
      <p>
        Quiz Night Drama lets hosts plan quiz nights, import and store questions, get AI suggestions, and run live games that
        teams play on their phones. We may change or improve features over time. We’ll give reasonable notice before removing
        something important.
      </p>

      <h2>Accounts</h2>
      <ul>
        <li>You must be 18 or over to create a host account.</li>
        <li>Keep your sign-in details safe and tell us if you think someone else has used your account.</li>
        <li>You are responsible for what happens under your account and for the people you invite to your organization.</li>
      </ul>

      <h2>Your content</h2>
      <ul>
        <li>You own the questions, slides, images and other content you add. You give us a licence to store, copy and show it only to run the service for you.</li>
        <li>You confirm you have the right to use what you upload or import, including past quiz files and images.</li>
        <li>We don’t share your content with other organizations or use it to build questions for anyone else.</li>
      </ul>

      <h2>AI suggestions</h2>
      <p>
        AI-written questions and answers can be wrong. Check them before using them at a live night. You are responsible for
        what you ask on the night, including the accuracy of answers and the outcome of any prizes.
      </p>

      <h2>Music questions</h2>
      <p>Music clips play from YouTube, so YouTube’s Terms of Service apply to them. A clip can stop working if YouTube or its uploader removes it.</p>

      <h2>Players</h2>
      <p>
        Players join with a game code and a team name. Team names must not be offensive, impersonate someone or include other
        people’s personal details. Hosts may rename or remove a team. Scores and results are decided by the host.
      </p>

      <h2>Acceptable use</h2>
      <p>Don’t use Quiz Night Drama to break the law, upload harmful or infringing material, try to reach other organizations’ data, overload or reverse-engineer the service, or get around usage limits, including AI limits.</p>

      <h2>Fees</h2>
      <p>During the pilot the service is free. If paid plans apply, prices, billing periods and refunds will be shown before you pay.</p>

      <h2>Data protection</h2>
      <p>
        Our <Link href="/privacy">Privacy Policy</Link> explains how we handle
        personal data, including how long we keep it, and our{" "}
        <Link href="/cookies">Cookie Policy</Link> lists what we store in your browser. Where we process players’ data for your organization, we do so on your
        instructions as your data processor, under [a data processing agreement].
      </p>

      <h2>Availability</h2>
      <p>We aim to keep Quiz Night Drama running, especially during live nights, but can’t promise it will always be available or error-free. Keep a backup plan for important events.</p>

      <h2>Ending your use</h2>
      <p>
        You can stop using Quiz Night Drama at any time. Only an organization’s owner can delete it, from Account settings.
        This deletes its quiz nights, questions, venue history, games, teams, answers and images straight away, and
        deletes the accounts of members (the owner included) who aren’t in any other organization. It can’t be undone, so
        keep copies of anything you need first. When an owner or admin removes someone from an organization, that
        person’s account is deleted too if it was their only organization. We may suspend accounts that break these terms.
      </p>

      <h2>Liability</h2>
      <p>
        Quiz Night Drama is free to use during the pilot. Even so, a night can go wrong (an outage mid-game, a wrong AI answer
        decides a prize), so these limits apply whether or not you pay. To the extent the law allows, the service is
        provided “as is”. Our total liability to you is limited to [the fees you paid in the 12 months before the claim or,
        if you haven’t paid anything, KES 10,000]. We aren’t liable for indirect losses such as lost profits, prizes or a
        cancelled event. Nothing here limits liability that the law, including the Consumer Protection Act, 2012, doesn’t allow us to limit.
      </p>

      <h2>Law and disputes</h2>
      <p>These terms are governed by the laws of Kenya. We’ll first try to settle any dispute informally; if that fails, the courts of Kenya [or arbitration in Nairobi] will decide it.</p>

      <h2>Changes and contact</h2>
      <p>
        We’ll tell you by email at least 30 days before significant changes take effect. Questions? Email{" "}
        <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> or WhatsApp{" "}
        <a href={whatsAppSupportUrl()} target="_blank" rel="noopener noreferrer">
          {SUPPORT_WHATSAPP_DISPLAY}
        </a>.
      </p>
    </LegalPage>
  );
}
