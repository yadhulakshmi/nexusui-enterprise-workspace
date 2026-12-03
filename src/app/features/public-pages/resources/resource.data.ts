export type ResourceCategory = 'Workspace' | 'Delivery' | 'Reporting' | 'Accessibility';
export type ResourceType = 'Guide' | 'Concept' | 'Reference';
export interface ResourceSection { readonly id: string; readonly title: string; readonly text: string; }
export interface Resource {
  readonly id: string; readonly slug: string; readonly title: string; readonly summary: string;
  readonly category: ResourceCategory; readonly type: ResourceType; readonly tags: readonly string[];
  readonly minutes: number; readonly image: string; readonly sections: readonly ResourceSection[];
  readonly related: readonly string[]; readonly route: string; readonly fragment?: string;
}

function resource(id: string, slug: string, title: string, summary: string, category: ResourceCategory, type: ResourceType,
  tags: readonly string[], sections: readonly (readonly [string, string, string])[], related: readonly string[],
  route: string, fragment?: string, image = 'guide-library'): Resource {
  return { id, slug, title, summary, category, type, tags, minutes: 1,
    image: 'assets/public/' + image + '.svg', sections: sections.map(([id, title, text]) => ({ id, title, text })), related, route, fragment };
}

export const resources: readonly Resource[] = [
  resource('start', 'getting-started', 'Getting Started with NexusUI', 'Try the public examples and set up a fictional workspace.', 'Workspace', 'Guide', ['demo', 'onboarding'], [
    ['explore', 'Explore the public walkthrough', 'Start with the guided release. Choose a methodology, project and owner to see how a checkpoint decision fits into the workflow. Choices reset when you leave.'],
    ['identity', 'Choose a fictional identity', 'Open the demo sign-in page and use its preset identity picker, or register a fictional profile. Keep real credentials out of the demo.'],
    ['overview', 'Read your first overview', 'Complete setup, then open Overview. Compare project health, recent completions and department workload. The charts use a shared synthetic portfolio.']
  ], ['setup', 'metrics'], '/how-it-works', 'guided-demo'),
  resource('setup', 'workspace-configuration', 'Workspace Configuration Guide', 'Choose identity, methodology, a template and appearance for the browser demo.', 'Workspace', 'Guide', ['preferences', 'setup'], [
    ['identity', 'Name the workspace', 'Choose a fictional organization, workspace name and identifying color. The name carries through to the workspace header.'],
    ['preferences', 'Select working preferences', 'Pick a methodology, project template and view preference. These values appear in the saved configuration and describe how the fictional team would work.'],
    ['review', 'Review the saved choices', 'Check the recap before completing setup. The configuration is stored by demo identity in this browser. Use the workspace switcher to reopen the summary.']
  ], ['start', 'themes'], '/how-it-works', 'configure-workspace'),
  resource('planning', 'project-planning', 'Project Planning Guide', 'Work through scope, priorities and release checkpoints in a conceptual example.', 'Delivery', 'Concept', ['milestones', 'schedule'], [
    ['scope', 'Turn the objective into an outcome', 'For a fictional portal pilot, agree which users can enter, what they need to complete and which acceptance criteria define readiness.'],
    ['schedule', 'Link decisions to milestones', 'Separate build completion from the pilot decision. Identify prerequisites such as keyboard testing and support readiness before assigning the final checkpoint.'],
    ['review', 'Review the plan against capacity', 'Compare the delivery date with the teams expected to review the work. The public timeline illustrates scheduling. Live project editing remains planned.']
  ], ['health', 'teams'], '/features', 'planning', 'delivery-checkpoints'),
  resource('health', 'project-health', 'Understanding Project Health', 'Interpret schedule risk alongside lifecycle state and delivery progress.', 'Reporting', 'Guide', ['risk', 'portfolio'], [
    ['status', 'Separate status from risk', 'Active describes a lifecycle stage. At risk describes schedule health. An active project can be on track, at risk, or delayed.'],
    ['investigate', 'Connect health to the work', 'When a portfolio lists delayed projects, check the delivery trend and open task count before inferring how widespread a delay is.'],
    ['respond', 'Frame the next decision', 'Identify the upcoming milestone and the person who can make a decision. The public cards illustrate this conversation, while the dashboard uses synthetic portfolio values.']
  ], ['metrics', 'planning'], '/features', 'project-management'),
  resource('teams', 'team-collaboration', 'Team Collaboration Guide', 'Trace a fictional handoff across delivery, design, engineering, quality and operations.', 'Delivery', 'Concept', ['handoff', 'capacity'], [
    ['ownership', 'Name the receiving owner', 'An effective handoff defines who receives the work, what evidence they need and what decision they are expected to make.'],
    ['criteria', 'Keep acceptance criteria with the work', 'In the pilot example, design defines expected behavior, engineering prepares a build and quality reviews it against the same criteria.'],
    ['readiness', 'Review capacity before the handoff', 'Check who can review the release before confirming a date. Live messages and real invitations are outside the frontend demonstration.']
  ], ['planning', 'health'], '/solutions', 'cross-team-relay', 'solution-relay'),
  resource('keys', 'keyboard-shortcuts', 'Keyboard Shortcuts Guide', 'Navigate disclosures, tabs, and the signed-in command palette.', 'Accessibility', 'Reference', ['keyboard', 'command palette'], [
    ['palette', 'Open the workspace palette', 'Use Ctrl+K on Windows or Command+K on macOS after entering the workspace. Arrow keys move among executable results. Enter runs the selected command.'],
    ['disclosures', 'Use menus and disclosures', 'Tab to a disclosure button and activate it with Space or Enter. Escape closes the active panel and returns focus to a usable trigger.'],
    ['tabs', 'Move within product tabs', 'Use the arrow keys to move focus between tabs and Enter or Space to activate a tab. Use Tab to continue into its content.']
  ], ['themes', 'start'], '/features', 'productivity'),
  resource('metrics', 'dashboard-metrics', 'Understanding Dashboard Metrics', 'Read task completion, delivery trend, and workload in the synthetic dashboard.', 'Reporting', 'Reference', ['charts', 'completion'], [
    ['completion', 'Read the denominator', 'Task completion is completed tasks divided by all tasks in the selected cohort. Overdue means an open task due before the UTC snapshot day.'],
    ['trend', 'Compare delivery periods', 'Each point represents task completions in seven days. The six intervals end on the snapshot date. Look for sustained patterns before interpreting a change.'],
    ['capacity', 'Compare allocated work and capacity', 'The workload view compares time allocated with eligible weekly capacity over the same window. Open a chart data table to read the exact values.']
  ], ['health', 'keys'], '/features', 'analytics'),
  resource('themes', 'themes-and-accessibility', 'Themes and Accessibility', 'Use appearance preferences, reduced motion, and data alternatives.', 'Accessibility', 'Guide', ['theme', 'motion'], [
    ['appearance', 'Choose an appearance', 'Use the header switcher to choose Light, Dark, or System. System follows the operating system appearance preference.'],
    ['motion', 'Reduce animation', 'Enable reduced motion in the operating system. Product reveals and chart motion adapt to that preference, and the data remains available.'],
    ['reading', 'Use text alternatives', 'Open the chart data tables in Overview. On public pages, use the same disclosure buttons and labelled controls at narrow and wide widths.']
  ], ['keys', 'setup'], '/platform', 'product-experience', 'help-index')
];
export const resourceBySlug = (slug: string | null): Resource | undefined => resources.find(item => item.slug === slug);
