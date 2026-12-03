export type PublicPageId = 'platform' | 'features' | 'solutions' | 'how-it-works' | 'faq' | 'resources' | 'about' | 'contact';

export interface PublicLink {
  readonly id: string;
  readonly label: string;
  readonly route: string;
  readonly fragment?: string;
  readonly description: string;
  readonly icon: string;
  readonly availability: 'available';
}

export interface PublicCategory {
  readonly page: PublicLink;
  readonly groups?: readonly { readonly title: string; readonly links: readonly PublicLink[] }[];
  readonly featured?: { readonly image: string; readonly text: string };
}

const link = (id: string, label: string, route: string, description: string, icon: string, fragment?: string): PublicLink =>
  ({ id, label, route, description, icon, fragment, availability: 'available' });
const page = (id: PublicPageId, label: string, description: string, icon: string): PublicLink =>
  link(id, label, '/' + id, description, icon);

export const publicPages = {
  platform: page('platform', 'Platform', 'Explore the workspace ecosystem, connected delivery, and frontend architecture.', '◈'),
  features: page('features', 'Features', 'Try feature previews and compare what is implemented, illustrative, and planned.', '▦'),
  solutions: page('solutions', 'Solutions', 'Find a workflow by team or responsibility.', '◎'),
  'how-it-works': page('how-it-works', 'How it works', 'Follow the demo from sign-in to the workspace.', '↗'),
  faq: page('faq', 'FAQs', 'Get answers about the portfolio and demo.', '?'),
  resources: page('resources', 'Resources', 'Find demos and product guides.', '▤'),
  about: page('about', 'About NexusUI', 'Learn about this independent portfolio.', '◇'),
  contact: page('contact', 'Contact', 'Find the available contact and help options.', '✉')
} satisfies Record<PublicPageId, PublicLink>;

const section = (owner: PublicPageId, id: string, label: string, description: string): PublicLink =>
  link(owner + '-' + id, label, publicPages[owner].route, description, publicPages[owner].icon, id);

export const publicSections = {
  workspace: section('platform', 'connected-workspace', 'Connected workspace', 'See how onboarding, navigation, and the overview fit together.'),
  collaboration: section('platform', 'collaboration', 'Collaboration and reporting', 'Explore the sample handoff and reporting views.'),
  projects: section('features', 'project-management', 'Projects and tasks', 'Explore sample status, priorities, and filters.'),
  planning: section('features', 'planning', 'Planning and scheduling', 'See how a sample delivery sequence is presented.'),
  analytics: section('features', 'analytics', 'Team and analytics', 'Review what the dashboard and public demo illustrate.'),
  intelligence: section('platform', 'workspace-intelligence', 'Workspace intelligence', 'Explore the workspace capability cards.'),
  architecture: section('platform', 'platform-architecture', 'Platform architecture', 'Explore the layers behind the frontend demo.'),
  experience: section('platform', 'product-experience', 'Product experience', 'Switch between five public preview perspectives.'),
  board: section('features', 'sample-tasks', 'Sample task board', 'Filter, inspect, and move fictional tasks.'),
  productivity: section('features', 'productivity', 'Workspace productivity', 'Explore supported commands, notifications, and theme preferences.'),
  matrix: section('features', 'capability-matrix', 'Capability matrix', 'Compare implemented, illustrative, and planned features.'),
  managers: section('solutions', 'project-managers', 'Project managers', 'Review delivery health and commitments.'),
  designQa: section('solutions', 'design-quality', 'Design and quality assurance', 'Trace acceptance criteria through a fictional review.'),
  scenarios: section('solutions', 'business-scenarios', 'Business scenarios', 'Choose a fictional release, capacity, or risk scenario.'),
  workflow: section('how-it-works', 'workflow-overview', 'Workflow overview', 'Explore the seven delivery stages.'),
  walkthrough: section('how-it-works', 'guided-demo', 'Guided walkthrough', 'Make decisions in a fictional project without signing in.'),
  milestones: section('how-it-works', 'workflow-timeline', 'Pilot milestones', 'Follow the sample release timeline.'),
  engineering: section('solutions', 'engineering', 'Engineering teams', 'Work through a sample release handoff.'),
  operations: section('solutions', 'operations', 'Operations teams', 'Compare workload and readiness.'),
  administrators: section('solutions', 'administrators', 'Business administrators', 'Review setup choices and demo role visibility.'),
  faqLibrary: section('faq', 'faq-library', 'Help topics', 'Search the demo help library.'),
  resourceLibrary: section('resources', 'resource-library', 'Resource library', 'Filter and read the portfolio guides.'),
  principles: section('about', 'principles', 'Design principles', 'Read how the demo approaches delivery, accessibility, and data.'),
  enquiry: section('contact', 'contact-form', 'Demo enquiry form', 'Try local validation with fictional details.'),
  guides: section('resources', 'guides', 'Product guides', 'Find the demo path and useful reference pages.')
};

export const publicNavigation: readonly PublicCategory[] = [
  { page: publicPages.platform, groups: [
    { title: 'Workspace', links: [publicPages.platform, publicSections.workspace, publicSections.intelligence] },
    { title: 'Product experience', links: [publicSections.collaboration, publicSections.architecture, publicSections.experience] }
  ],
    featured: { image: 'assets/workspace/workspace-overview.svg', text: 'From workspace setup to portfolio signals.' } },
  { page: publicPages.features, groups: [
    { title: 'Delivery', links: [publicPages.features, publicSections.projects, publicSections.board, publicSections.planning] },
    { title: 'Workspace tools', links: [publicSections.analytics, publicSections.productivity, publicSections.matrix] }
  ],
    featured: { image: 'assets/landing/delivery.svg', text: 'Follow the work from planning to delivery.' } },
  { page: publicPages.solutions, groups: [
    { title: 'Delivery teams', links: [publicSections.managers, publicSections.engineering, publicSections.designQa] },
    { title: 'Business teams', links: [publicSections.operations, publicSections.administrators, publicSections.scenarios] }
  ], featured: { image: 'assets/landing/people.svg', text: 'See how different teams can use the workspace.' } },
  { page: publicPages['how-it-works'],
    groups: [{ title: 'Product journey', links: [publicPages['how-it-works'], publicSections.workflow, publicSections.walkthrough, publicSections.milestones] }],
    featured: { image: 'assets/public/workflow-route.svg', text: 'Follow a fictional release from setup through review.' } },
  { page: publicPages.faq },
  { page: publicPages.resources, groups: [
    { title: 'Learn', links: [publicPages.resources, publicSections.guides, publicSections.resourceLibrary, publicPages.faq, publicSections.faqLibrary] },
    { title: 'Company', links: [publicPages.about, publicSections.principles, publicPages.contact, publicSections.enquiry] }
  ], featured: { image: 'assets/workspace/knowledge-network.svg', text: 'Find an introduction, guide, or answer.' } }
];

export const publicAccount = {
  signIn: link('sign-in', 'Sign in', '/auth/login', 'Access a fictional demo identity.', '↗'),
  start: link('get-started', 'Get started', '/auth/register', 'Create a fictional demo profile.', '↗')
};

export const publicFooterGroups = [
  { label: 'Product', links: [publicPages.platform, publicPages.features, publicPages['how-it-works']] },
  { label: 'Solutions', links: [publicPages.solutions, publicSections.managers, publicSections.engineering, publicSections.operations] },
  { label: 'Resources', links: [publicPages.resources, publicSections.guides, publicSections.resourceLibrary, publicPages.faq, publicSections.faqLibrary] },
  { label: 'Company', links: [publicPages.about, publicSections.principles, publicPages.contact, publicSections.enquiry] },
  { label: 'Account', links: [publicAccount.signIn, publicAccount.start] }
];
