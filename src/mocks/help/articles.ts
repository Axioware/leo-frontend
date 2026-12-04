export interface HelpArticle { id: string; section: string; title: string; body: string; to: string }
export const helpArticles: HelpArticle[] = [
  { id: 'a1', section: 'Getting started', title: 'Finish setting up your workspace', body: 'Work through the Setup checklist: business info, team, phone numbers and pipelines. Each step marks itself done when you save it.', to: '/setup' },
  { id: 'a2', section: 'Getting started', title: 'Invite your team', body: 'Open Settings → Team, enter an email and an access level, and send the invite. In this demo no email is sent.', to: '/settings/team' },
  { id: 'a3', section: 'Leads', title: 'Work the Acquisitions board', body: 'Drag a lead between columns to change its stage. Open a lead to see the deal, the conversation and its tools.', to: '/pipeline' },
  { id: 'a4', section: 'Leads', title: 'Send a deal to buyers', body: 'Use Buyer Blast to pick a deal, choose a buyer list and preview the message before sending. Sends are simulated.', to: '/buyer-blast' },
  { id: 'a5', section: 'Calls and texts', title: 'Make calls from the Dialer', body: 'Pick a list in the Dialer, press start, and Atlas rings the next lead. Calls are simulated and no carrier is used.', to: '/dialer' },
  { id: 'a6', section: 'Calls and texts', title: 'Reply from the Inbox', body: 'Every text and email thread is in the Inbox. Type / to insert a saved template.', to: '/inbox' },
  { id: 'a7', section: 'Automations', title: 'Build a drip campaign', body: 'Automations → Drips lets you chain texts, emails, tasks and stage moves. Turning a drip Active runs nothing in the demo.', to: '/automations/drips' },
  { id: 'a8', section: 'Reports', title: 'Read the Leaderboard and My KPIs', body: 'The Leaderboard ranks reps by contracts and revenue for the chosen range. My KPIs shows your own numbers against your goals.', to: '/leaderboard' },
  { id: 'a9', section: 'Account', title: 'Change your profile and notifications', body: 'Profile Settings holds your contact card, signature and availability. My Notifications controls alerts per event.', to: '/profile' },
  { id: 'a10', section: 'Account', title: 'Ask Atlas', body: 'Atlas Chat answers questions about your data and SOPs. Turn the assistant off in AI Settings.', to: '/atlas-chat' },
]
