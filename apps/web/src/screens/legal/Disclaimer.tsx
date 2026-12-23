import LegalPage from './LegalPage'

export default function Disclaimer() {
  return (
    <LegalPage
      eyebrow="Notice"
      title="Disclaimer"
      updated="13 December 2026"
      intro="PrepKit is an independent study tool. This page explains what that means for exam facts, predicted scores and content."
      sections={[
        {
          title: 'Independence',
          body: (
            <p>PrepKit is not affiliated with, endorsed by, or connected to the Joint Admissions and Matriculation Board (JAMB), WAEC, NECO or any government body. Names are used only to describe exam preparation.</p>
          ),
        },
        {
          title: 'Exam facts',
          body: (
            <p>We verify exam dates, syllabus references and formats carefully before release. Exam rules can change; always confirm official requirements with JAMB or your school before making decisions.</p>
          ),
        },
        {
          title: 'No guarantee',
          body: (
            <p>Predicted scores, percentiles and readiness estimates are statistical guides, not promises. Your actual result depends on many factors, including exam-day conditions.</p>
          ),
        },
        {
          title: 'Content accuracy',
          body: (
            <p>We review lessons and explanations with subject specialists, but mistakes can happen. If you spot an error, report it through Feedback and we will review it.</p>
          ),
        },
        {
          title: 'Third-party links',
          body: (
            <p>Some screens may link to external resources. We are not responsible for the content or practices of third-party sites.</p>
          ),
        },
      ]}
      contact="Spotted an issue? Use Feedback in the app or email support@prepkit.app."
    />
  )
}
