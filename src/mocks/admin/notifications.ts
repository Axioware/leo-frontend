import type { NotificationEvent } from '@/types/admin'

const e = (id: string, tab: string, title: string, description: string, goesTo: string, app: boolean | null, email: boolean | null, sms: boolean | null): NotificationEvent => ({ id, tab, title, description, goesTo, channels: { app, email, sms } })
export const notificationTabs = ['General', 'Acquisitions', 'Dispositions / TC', 'Underwriting', 'Management']
export const seedNotifications = (): NotificationEvent[] => [
  e('n1', 'General', 'Text to you', 'A seller or buyer texts a conversation you own.', 'Goes to you', true, false, true), e('n2', 'General', 'Email from your contacts', 'A contact emails a thread you own.', 'Goes to you', true, true, null),
  e('n3', 'General', 'All email', 'Every email on your leads, owned or not.', 'Goes to you', false, false, null), e('n4', 'General', 'Mentions', 'Someone @mentions you in a note.', 'Goes to you', true, true, false),
  e('n5', 'General', 'Atlas Chat shared with you', 'A teammate shares a chat.', 'Goes to you', true, false, null), e('n6', 'General', 'Seller photos', 'A seller sends photos of the property.', 'Goes to the lead owner', true, false, false),
  e('n7', 'General', 'Missed call', 'A call to your line goes unanswered.', 'Goes to you', true, true, true), e('n8', 'General', 'Voicemail', 'Someone leaves you a voicemail.', 'Goes to you', true, false, false),
  e('n9', 'Acquisitions', 'New lead', 'A new lead lands on a column you own.', 'Goes to the assigned rep', true, true, true), e('n10', 'Acquisitions', 'Lead moved to you', 'A lead is reassigned to you.', 'Goes to you', true, false, false),
  e('n11', 'Acquisitions', 'Appointment booked', 'The bot or a teammate books a seller appointment.', 'Goes to the rep', true, true, true), e('n12', 'Acquisitions', 'Offer accepted', 'A seller accepts an offer.', 'Goes to the rep and managers', true, true, true),
  e('n13', 'Acquisitions', 'Task overdue', 'One of your tasks passes its due time.', 'Goes to you', true, false, false), e('n14', 'Acquisitions', 'Bot hand-off', 'The bot hands a seller to you.', 'Goes to the next rep', true, false, true),
  e('n15', 'Dispositions / TC', 'Contract signed', 'Every signer has signed.', 'Goes to dispo and the TC', true, true, false), e('n16', 'Dispositions / TC', 'Buyer replied', 'A buyer replies to a blast.', 'Goes to dispo', true, false, false), e('n17', 'Dispositions / TC', 'Stuck deal', 'A deal sits in a column too long.', 'Goes to the TC', true, true, false),
  e('n18', 'Underwriting', 'Deal ready for review', 'A deal needs underwriting sign-off.', 'Goes to the underwriter', true, true, false),
  e('n19', 'Management', 'Missed lead', 'A lead goes uncontacted past your threshold.', 'Goes to managers', true, true, false), e('n20', 'Management', 'Daily summary', 'A summary of yesterday.', 'Goes to managers', null, true, null),
  e('n21', 'Management', 'New teammate joined', 'Someone accepts an invite.', 'Goes to admins', true, true, null), e('n22', 'Management', 'Low calling credit', 'Your credit balance is low.', 'Goes to admins', true, true, true),
]
