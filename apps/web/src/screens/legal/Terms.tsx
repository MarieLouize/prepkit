import LegalPage from './LegalPage'

export default function Terms() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Terms of use"
      updated="13 December 2026"
      intro="These terms govern your use of PrepKit. By creating an account or using the app, you agree to them. Please read them carefully."
      sections={[
        {
          title: 'Acceptance',
          body: (
            <p>By using PrepKit you confirm that you can form a binding agreement and that the information you provide is accurate. If you use PrepKit on behalf of a school or guardian, you confirm you have authority to do so.</p>
          ),
        },
        {
          title: 'Accounts',
          body: (
            <p>Keep your login details safe. You are responsible for activity on your account. Tell us promptly if you suspect unauthorised access.</p>
          ),
        },
        {
          title: 'Subscriptions and payments',
          body: (
            <>
              <p>Free features are available without payment. Premium plans are billed in Naira through supported methods such as bank transfer, USSD or mobile money.</p>
              <p>Subscriptions renew for the period shown at checkout unless cancelled. Cancelling stops future charges; you keep access until the end of the paid period.</p>
            </>
          ),
        },
        {
          title: 'Acceptable use',
          body: (
            <>
              <p>Do not misuse PrepKit. This includes attempting to break security, scraping content at scale, sharing accounts, or uploading harmful material.</p>
              <p>Do not use PrepKit to cheat in an exam or to impersonate another person.</p>
            </>
          ),
        },
        {
          title: 'Content and intellectual property',
          body: (
            <>
              <p>PrepKit lessons, questions, explanations, design and code are protected. You may use them for personal study only.</p>
              <p>Past questions are used for analysis and practice. We aim to respect the rights of exam bodies and third parties.</p>
            </>
          ),
        },
        {
          title: 'Disclaimers',
          body: (
            <>
              <p>PrepKit is an independent study tool. It is not affiliated with, endorsed by, or connected to JAMB, WAEC or NECO.</p>
              <p>Predicted scores are estimates and are not guarantees of exam performance or admission.</p>
            </>
          ),
        },
        {
          title: 'Limitation of liability',
          body: (
            <p>To the extent permitted by law, PrepKit is not liable for indirect or consequential losses, or for exam outcomes. Nothing here limits rights you have under Nigerian law.</p>
          ),
        },
        {
          title: 'Termination',
          body: (
            <p>You may delete your account at any time. We may suspend accounts that break these terms or put other users at risk.</p>
          ),
        },
        {
          title: 'Changes',
          body: (
            <p>We may update these terms as the product evolves. We will show the latest version and date here, and significant changes will be communicated in the app.</p>
          ),
        },
      ]}
      contact="Questions about these terms? Email support@prepkit.app."
    />
  )
}
