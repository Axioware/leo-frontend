import type { MsgTemplate, NoteTemplate, TaskTemplate } from '@/types/admin'

export const desks = ['General', 'Acquisitions', 'Dispositions', 'Underwriter', 'TC', 'VA', 'Manager']
export const adminMergeFields = ['first_name', 'last_name', 'rep_first_name', 'company', 'property_address', 'offer_amount', 'appointment_time', 'phone']

export const seedMsgTemplates = (): MsgTemplate[] => [
  { id: 'mt1', name: 'Intro text', channel: 'sms', desk: 'Acquisitions', subject: '', body: "Hi {{first_name|there}}, this is {{rep_first_name|our team}} with {{company}}, just got your request about {{property_address}}. When's a good time for a quick call? Reply STOP to opt out.", attachment: null },
  { id: 'mt2', name: 'No answer follow-up', channel: 'sms', desk: 'Acquisitions', subject: '', body: 'Hi {{first_name|there}}, I tried you earlier about {{property_address}}. Is today or tomorrow better? Reply STOP to opt out.', attachment: null },
  { id: 'mt3', name: 'Offer ready', channel: 'sms', desk: 'Acquisitions', subject: '', body: 'Hi {{first_name|there}}, I have a number ready for {{property_address}}. Can we talk at {{appointment_time}}? Reply STOP to opt out.', attachment: null },
  { id: 'mt4', name: 'Offer email', channel: 'email', desk: 'Acquisitions', subject: 'Your offer for {{property_address}}', body: 'Hi {{first_name|there}},\n\nThanks for talking with me. Our written offer for {{property_address}} is {{offer_amount}}.\n\n{{rep_first_name}}', attachment: null },
  { id: 'mt5', name: 'Buyer update', channel: 'sms', desk: 'Dispositions', subject: '', body: 'New deal near you: {{property_address}}. Want the numbers? Reply STOP to opt out.', attachment: null },
  { id: 'mt6', name: 'Closing reminder', channel: 'email', desk: 'TC', subject: 'Closing reminder', body: 'Hi {{first_name|there}}, a reminder that closing on {{property_address}} is coming up.', attachment: null },
]
export const seedNoteTemplates = (): NoteTemplate[] => [
  { id: 'nt1', name: 'Discovery call notes', prompt: 'Why are they selling? Timeline? Condition? Price expectation? Anyone else on title?' },
  { id: 'nt2', name: 'Offer call notes', prompt: 'Offer made, reaction, objections, next step and date.' },
  { id: 'nt3', name: 'Property walkthrough', prompt: 'Roof, HVAC, plumbing, electrical, foundation, occupancy, repairs list.' },
]
export const seedTaskTemplates = (): TaskTemplate[] => [
  { id: 'tt1', title: 'Call back about the offer', dueValue: 1, dueUnit: 'days', assignee: 'Lead owner', notes: '' },
  { id: 'tt2', title: 'Send comps to the seller', dueValue: 4, dueUnit: 'hours', assignee: 'Lead owner', notes: 'Attach 3 recent sales.' },
  { id: 'tt3', title: 'Order title search', dueValue: 1, dueUnit: 'days', assignee: 'TC', notes: '' },
  { id: 'tt4', title: 'Confirm walkthrough', dueValue: 2, dueUnit: 'days', assignee: 'Lead owner', notes: '' },
]
