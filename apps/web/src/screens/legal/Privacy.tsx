import LegalPage from './LegalPage'

export default function Privacy() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Privacy policy"
      updated="13 December 2026"
      intro="PrepKit is built for Nigerian exam candidates. This policy explains what we collect, why we collect it, and the controls you have. We follow the Nigeria Data Protection Act (NDPA) 2023."
      sections={[
        {
          title: 'Data we collect',
          body: (
            <>
              <p>Account details such as your name, email or phone number, exam year, state and subject choices.</p>
              <p>Study activity such as lessons completed, answers, mock scores, streaks and review progress.</p>
              <p>Device and usage data such as app version, device type and anonymous product analytics.</p>
            </>
          ),
        },
        {
          title: 'How we use your data',
          body: (
            <>
              <p>To run your account, personalise your study priorities, calculate predicted scores and sync progress across sessions.</p>
              <p>To send reminders and updates you request, and to improve the product using aggregated, anonymous data.</p>
            </>
          ),
        },
        {
          title: 'Lawful basis and consent',
          body: (
            <>
              <p>We process account and study data to provide the service you request. Marketing and optional analytics rely on your consent, which you can withdraw in Settings → Privacy & data.</p>
              <p>We collect data at the point of registration and through the app with clear notices. We do not buy third-party lists.</p>
            </>
          ),
        },
        {
          title: 'Sharing',
          body: (
            <>
              <p>We share data with service providers who help us run PrepKit (for example, hosting and payments), under contracts that protect your data.</p>
              <p>We do not sell your personal data. We may disclose information where the law requires it.</p>
            </>
          ),
        },
        {
          title: 'Storage and security',
          body: (
            <>
              <p>Data is stored securely, and sensitive traffic is encrypted in transit. Offline packs are cached on your device so study can continue without data.</p>
              <p>No system is perfectly secure, but we work to protect your information and limit access to those who need it.</p>
            </>
          ),
        },
        {
          title: 'Your rights',
          body: (
            <>
              <p>You can access, correct or delete your data, request an export, and object to certain processing. Use Settings → Privacy & data or contact us.</p>
              <p>You can also lodge a complaint with the Nigeria Data Protection Commission.</p>
            </>
          ),
        },
        {
          title: 'Children and parents',
          body: (
            <p>Candidates under 18 should use PrepKit with the involvement of a parent or guardian. Parent view is designed to give guardians a clear, limited report of progress.</p>
          ),
        },
      ]}
      contact="Questions about privacy? Email privacy@prepkit.app."
    />
  )
}
