export interface FaqEntry { readonly question: string; readonly answer: string; readonly keywords?: string; }
export interface FaqGroup { readonly category: string; readonly entries: readonly FaqEntry[]; }

export const themeFaq: FaqEntry = {
  question: 'Can I switch themes?',
  answer: 'Choose Light, Dark, or System in the header. NexusUI remembers your choice when browser storage is available.'
};

export const faqGroups: readonly FaqGroup[] = [
  { category: 'Getting started', entries: [
    { question: 'What is NexusUI?', answer: 'NexusUI is an independent frontend portfolio demonstration of enterprise project delivery and reporting.' },
    { question: 'Can I explore without signing in?', answer: 'Yes. The public task board, product previews, and guided delivery walkthrough work without a demo profile.' },
    { question: 'Where do I begin?', answer: 'Visit How It Works, then use a preset fictional identity or register a sample profile to try workspace setup.', keywords: 'quick start onboarding' }
  ] },
  { category: 'Workspace setup', entries: [
    { question: 'Can I configure a workspace?', answer: 'Yes. Onboarding saves demo configuration in this browser and displays it in the workspace overview.' },
    { question: 'What does setup collect?', answer: 'Set a workspace name, methodology, project template, team preferences, and appearance for your fictional workspace.' },
    { question: 'Does setup create a live project?', answer: 'Finishing the setup makes the protected demo overview available. It creates a local configuration only.' }
  ] },
  { category: 'Account', entries: [
    { question: 'How does demo sign-in work?', answer: 'Choose a preset identity or create a fictional profile. The demo keeps the session in browser storage.' },
    { question: 'Does password recovery send an email?', answer: 'Recovery shows a simulated confirmation. The browser sends no email and creates no reset token.' },
    { question: 'Do demo roles enforce server authorization?', answer: 'Roles control frontend visibility. Server-side permissions and production authentication are outside the demo.' }
  ] },
  { category: 'Projects', entries: [
    { question: 'Can I create or edit a project?', answer: 'Project editing is planned. Explore public portfolio cards and the signed-in synthetic overview today.' },
    { question: 'What does project health indicate?', answer: 'Health summarizes schedule risk independently of whether a project is planned, active, on hold, or completed.' },
    { question: 'Where can I see a schedule?', answer: 'The Features page has an illustrative timeline and calendar. Editing a real schedule is planned.' }
  ] },
  { category: 'Tasks', entries: [
    { question: 'Can I try a Kanban board?', answer: 'Yes. The Features page lets you filter urgent sample tasks, inspect cards, and move tasks between stages.' },
    { question: 'Do public task moves persist?', answer: 'Task moves reset after you leave the Features page. Workspace records keep their original values.' },
    { question: 'What makes a task overdue?', answer: 'The dashboard counts open tasks whose due day precedes the UTC snapshot day.' }
  ] },
  { category: 'Collaboration', entries: [
    { question: 'Can I invite teammates?', answer: 'You can enter fictional teammate examples during setup. The demo sends no invitations.' },
    { question: 'How can I explore team responsibilities?', answer: 'The Solutions role explorer shows an illustrative engineering, design, quality, delivery, and operations handoff.' },
    { question: 'Is there live messaging?', answer: 'The workspace offers local welcome and setup notices. Live messaging is outside this demonstration.' }
  ] },
  { category: 'Reporting', entries: [
    { question: 'Which charts are available?', answer: 'The signed-in Overview shows a delivery trend, a project health breakdown, and department workload.' },
    { question: 'How is capacity utilization calculated?', answer: 'Allocated hours are divided by eligible capacity over the same window. A zero denominator yields zero.' },
    { question: 'Can I read chart values as text?', answer: 'Every dashboard chart has a keyboard-accessible data table with the same values.' }
  ] },
  { category: 'Accessibility and themes', entries: [
    themeFaq,
    { question: 'What opens the workspace command palette?', answer: 'Press Ctrl+K on Windows or Command+K on macOS, or activate Search in the signed-in header.', keywords: 'keyboard shortcut' },
    { question: 'Does NexusUI honor reduced motion?', answer: 'Yes. The system preference reduces entrance effects and disables automatic motion in the shared controls where applicable.' }
  ] },
  { category: 'Data and privacy', entries: [
    { question: 'Is the portfolio data real?', answer: 'The projects, tasks, and people are deterministic fictional records shared across demo identities.' },
    { question: 'What is stored in my browser?', answer: 'The demo can retain workspace configuration, appearance, session preferences, and per-identity history and notification state.' },
    { question: 'Does the contact form save my message?', answer: 'The contact form validates inputs in memory. It sends and stores no enquiry data.' }
  ] },
  { category: 'Demo limits', entries: [
    { question: 'Is this a commercial service?', answer: 'NexusUI is a portfolio project. It offers no subscriptions, live support, or commercial service commitments.' },
    { question: 'Can I use the historical stack for deployment?', answer: 'Public deployment is blocked pending dependency remediation and modernization of Angular and Node.js.' },
    { question: 'Is a backend planned?', answer: 'JSON Server is planned for mock API work. Current setup and previews run locally in the browser.' }
  ] }
];
