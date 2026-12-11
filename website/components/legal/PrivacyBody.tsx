import type { ReactNode } from "react";

/** Text of the Privacy Policy. Used by the website page and by the in-app page (inApp=true renders no links). */

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="text-2xl font-bold text-text-primary mb-4">{title}</h2>
      {children}
    </div>
  );
}

function Sub({ title }: { title: string }) {
  return <h3 className="text-xl font-semibold text-text-primary mt-4 mb-2">{title}</h3>;
}

function P({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`text-text-secondary mb-4 ${className}`}>{children}</p>;
}

function List({ items }: { items: ReactNode[] }) {
  return (
    <ul className="list-disc list-inside text-text-secondary space-y-2 mb-4">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

export function PrivacyBody({ inApp = false }: { inApp?: boolean }) {
  const deleteUrl = "https://shrota.in/delete-account";
  return (
    <div className={`bg-bg-card rounded-2xl border border-white/5 space-y-8 ${inApp ? "p-5" : "p-8"}`}>
      <div>
        <P>
          Shravanam Soft Solutions LLP (&quot;we&quot;, &quot;our&quot;, &quot;us&quot;) operates the website Shrota.in and the Shrota Mobile Application (collectively referred to as &quot;Service&quot;). This Privacy Policy explains what information we collect, why we collect it, who handles it, and the choices you have.
        </P>
        <P className="mb-0">
          By using Shrota.in or the Shrota Mobile Application, you agree to the collection and use of information in accordance with this policy.
        </P>
      </div>

      <Section title="1. Information We Collect">
        <Sub title="a) Information you give us" />
        <List
          items={[
            "Name, WhatsApp or phone number (with country code) and date of birth when you register. You must be at least 13 years old. We send a one-time password (OTP) to your WhatsApp number to sign you in.",
            "Email address: optional. It is kept for older accounts; new accounts use only the phone number.",
            "Address details (street, village or landmark, tahsil or city, district, state, pin code): optional, used only for account management. You can edit or remove them in Profile.",
            "Your language and genre preferences.",
            "Ratings and reviews you write, and messages you send to our support team through the app.",
          ]}
        />

        <Sub title="b) Information collected automatically" />
        <List
          items={[
            "Listening activity: which books and chapters you play, your position and progress, the books you like, and how many seconds you listen. We use this to resume your listening, to personalise the app, and to calculate royalties for authors and artists.",
            "App usage events: screens and actions in the app, and when a session starts and ends.",
            "Device information: device model, operating system version, app version, and a randomly generated install ID that identifies this installation of the app (it is not your phone's hardware identity).",
            "Crash reports: if the app crashes, a report (device model, OS version, the state of the app at the time and, if you are signed in, your account ID) is sent to Firebase Crashlytics so we can fix the problem.",
            "Push notifications: the app uses Firebase Cloud Messaging to send you notifications. You can turn notifications off in your phone's settings.",
            "Server logs: our servers record technical details of each request, such as IP address, time, and the page or API called, for security and fault-finding.",
            "Website: pages visited, browser type, IP address, and cookies as described in Section 6.",
          ]}
        />

        <Sub title="c) Purchase information" />
        <P className="mb-2">
          In-app purchases and subscriptions are paid through Google Play. Google processes the payment; we never see or store your card, UPI or bank details. We keep:
        </P>
        <List
          items={[
            "Which audiobooks you have bought",
            "Your subscription plan, its status and renewal or end date",
            "The Google Play order ID and purchase record, so we can confirm the purchase with Google",
          ]}
        />

        <Sub title="d) What we do not collect" />
        <P className="mb-0">
          We do not collect your location, contacts, photos, files or microphone recordings, and we do not use an advertising ID.
        </P>
      </Section>

      <Section title="2. How We Use Your Information">
        <P>We use the collected data for the following purposes:</P>
        <List
          items={[
            "To create and manage your account and sign you in",
            "To play audiobooks and remember where you stopped",
            "To confirm purchases and subscriptions with Google Play and give you access to what you paid for",
            "To personalise content and recommendations",
            "To answer your support messages and show your reviews on book pages",
            "To send notifications about new books, updates, offers or important notices",
            "To measure and improve the Service, find and fix crashes, and calculate royalties for authors and artists",
            "To keep the Service secure and prevent fraud and misuse",
            "To meet legal obligations",
          ]}
        />
      </Section>

      <Section title="3. Who Handles Your Information">
        <P>We do not sell, trade, or rent your personal information. We use the following service providers, who process data only to provide their service to us:</P>
        <List
          items={[
            <>
              <strong className="text-text-primary">Meta (WhatsApp Business Cloud API):</strong> delivers sign-in OTP messages. Receives your WhatsApp number and the OTP message.
            </>,
            <>
              <strong className="text-text-primary">Google (Firebase Cloud Messaging):</strong> delivers push notifications.
            </>,
            <>
              <strong className="text-text-primary">Google (Firebase Crashlytics):</strong> crash reports. Receives device model, OS version, the app state and your account ID.
            </>,
            <>
              <strong className="text-text-primary">Google Play (Billing and in-app review):</strong> payments, subscriptions and the rating prompt.
            </>,
            <>
              <strong className="text-text-primary">Hostinger:</strong> hosts our servers and database. Our servers are in India.
            </>,
          ]}
        />
        <P className="mb-2">We may also disclose information:</P>
        <List
          items={[
            "If required by law or government authorities",
            "To protect the rights, safety, or property of users or our firm",
          ]}
        />
      </Section>

      <Section title="4. Reviews and Public Content">
        <P className="mb-0">
          Your rating and review text appear on the book&apos;s page together with your first name only. Please do not include personal details in a review. You can edit or delete your review at any time.
        </P>
      </Section>

      <Section title="5. Promotions and Rating Prompt">
        <P>
          The app may show a welcome image when it opens. These are our own promotional images; we do not use third-party advertising networks.
        </P>
        <P className="mb-0">
          After you finish your first chapter we may ask you to rate Shrota. If you tap a star, Google Play&apos;s own review sheet opens. We keep only that you answered and the star count you chose. Anything you post on Google Play is handled by Google under its own policy.
        </P>
      </Section>

      <Section title="6. Cookies and Tracking Technologies">
        <P>Shrota.in may use cookies and similar technologies to:</P>
        <List items={["Improve user experience", "Analyze traffic and usage", "Remember user preferences"]} />
        <P className="mb-0">You can disable cookies in your browser settings if you prefer.</P>
      </Section>

      <Section title="7. How Long We Keep Your Data">
        <List
          items={[
            "Account details, preferences, likes and listening history: until you delete your account (see Section 9).",
            "Support messages: up to 2 years after the ticket is closed.",
            "Purchase records: up to 7 years, as required for tax and legal compliance.",
            "Crash reports: up to 90 days.",
            "Usage events and server logs: up to 12 months, after which they are removed or kept only in anonymised, aggregated form.",
          ]}
        />
      </Section>

      <Section title="8. Data Security">
        <P>We use HTTPS to protect data in transit and apply reasonable technical and organizational measures to protect your data against:</P>
        <List items={["Unauthorized access", "Data loss", "Misuse or alteration"]} />
        <P className="mb-0">However, no method of transmission or storage is 100% secure.</P>
      </Section>

      <Section title="9. Your Rights and Account Deletion">
        <P>You have the right to:</P>
        <List
          items={[
            "Access and correct your personal data (in Profile in the app)",
            "Request deletion of your account and data",
            "Withdraw consent at any time, for example for notifications or for optional details such as your address",
          ]}
        />
        <P className="mb-2">
          To delete your account, use <strong className="text-text-primary">Profile → Delete my account</strong> in the app, or write to us at the email below{inApp ? <> or see {deleteUrl}</> : <> or use our <a href="/delete-account" className="text-brand-blue hover:underline">account deletion page</a></>}. Your account is deactivated straight away, so you can no longer sign in, and we permanently delete your personal information, preferences, listening history, likes and reviews within 90 days. We may keep anonymised usage statistics and records we must keep by law, such as purchase records.
        </P>
      </Section>

      <Section title="10. Children's Privacy">
        <P>Shrota does not knowingly collect personal information from children under the age of 13.</P>
        <P className="mb-0">If you believe your child has provided personal data, please contact us and we will remove it.</P>
      </Section>

      <Section title="11. Third-Party Links">
        <P className="mb-0">
          Our app or website may contain links to third-party services. We are not responsible for their privacy practices or content. We recommend reviewing their privacy policies separately.
        </P>
      </Section>

      <Section title="12. Changes to This Privacy Policy">
        <P>
          We may update this Privacy Policy from time to time. Any changes will be posted on this page with a revised effective date, and we will tell you in the app about material changes.
        </P>
        <P className="mb-0">We encourage users to review this policy periodically.</P>
      </Section>

      <Section title="13. Contact Us and Grievance Officer">
        <P>If you have any questions or complaints about this Privacy Policy or your data, you can contact us at:</P>
        <div className="text-text-secondary space-y-2">
          <p><strong className="text-text-primary">Firm Name:</strong> Shravanam Soft Solutions LLP</p>
          <p><strong className="text-text-primary">Grievance Officer:</strong> Shravanam Soft Solutions LLP</p>
          <p><strong className="text-text-primary">Address:</strong> Jijau Colony, Hanuman Nagar, Daund Road, Ahilyanagar, Maharashtra, India, Pin 414005</p>
          <p><strong className="text-text-primary">Email:</strong> <span className="text-brand-blue">myshrota@gmail.com</span></p>
          <p><strong className="text-text-primary">Website:</strong> <span className="text-brand-blue">https://shrota.in</span></p>
        </div>
        <P className="mt-4 mb-0">We acknowledge complaints within 48 hours and resolve them within 30 days.</P>
      </Section>
    </div>
  );
}
