export interface StageGroup {
  name: string
  stages: string[]
}

export const acqStageGroups: StageGroup[] = [
  { name: 'Active Leads', stages: ['New Leads', 'Discovery', 'Contact Made', 'Due Diligence', 'Offer Ready', 'Offers Made', 'Under Contract', 'Pre Dispo'] },
  { name: 'On Market', stages: ['On Market: New Leads', 'On Market: No Contact Made', 'On Market: Contact Made'] },
  { name: 'Cold Leads', stages: ['Unresponsive', 'Nurture', 'Responding', 'Resurfaced', 'Offer Made Cold'] },
  { name: 'Dead Leads', stages: ['Sold', 'Not Selling', 'Dead'] },
]

export const dispoStageGroups: StageGroup[] = [
  {
    name: 'Deals',
    stages: [
      'Under Contract', 'Agent Needed', 'Found Agent', 'Agent Hired', 'Marketing / On Market', 'Evaluating Offers',
      'Accepted Offer / Pending Deposit', 'In Escrow', 'Contingent (Inspection)', 'Contingent (Loan)', 'Clear To Close',
      'On Hold', 'Flip/Acquisition', 'Pending Price Adjustment', 'Cancel',
    ],
  },
  { name: 'Canceled & Stuck', stages: ['Canceled', 'Stuck'] },
]

export const coldStages = ['Unresponsive', 'Nurture', 'Responding', 'Resurfaced', 'Offer Made Cold']
export const deadStages = ['Not Selling', 'Dead']
export const activeDispoStages = [
  'Under Contract', 'Agent Needed', 'Found Agent', 'Agent Hired', 'Marketing / On Market', 'Evaluating Offers',
  'Accepted Offer / Pending Deposit', 'Contingent (Inspection)', 'Contingent (Loan)', 'Clear To Close', 'On Hold',
]

export const deadReasons = ['Not interested', 'Sold elsewhere', 'Wrong number', 'Price too high', 'Listed with an agent', 'Foreclosure resolved']
export const coldReasons = ['Stopped responding', 'Timeline too long', 'Waiting on family', 'Still deciding']
export const cancelReasons = ['Seller backed out', 'Buyer fell through', 'Title issue', 'Financing', 'Inspection findings']
export const dealTypes = ['Wholesale', 'Novation', 'Cash'] as const
