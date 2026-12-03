// Central, editable public-site content. Facts not yet supplied by the organisers are
// `null` and render as "To be announced". Nothing here is invented: fill these in when approved.
export const siteContent = {
  name: 'ITYPLC 2027',
  fullName: 'International Teens, Youth, Pastors and Leaders Conference',
  dates: null as string | null,
  venue: null as string | null,
  contact: {
    email: null as string | null,
    phone: null as string | null,
    kingschat: null as string | null,
  },
} as const

export const registrationRequirements = [
  'Name and surname',
  'Email address and phone number',
  'KingsChat username (with or without the @)',
  'Country, zone, and church or branch',
  'Designation and title',
  'Age range',
  'Workshop interests',
  'Parent or guardian email and phone number',
] as const

export const faqs = [
  {
    question: 'Who can register?',
    answer: 'Participants fall into three age ranges: 13–18, 19–25 and 26–35. Pastors, Teens Coordinators, Youth Pastors and Tevoo Club Leaders register with their designation.',
  },
  {
    question: 'How do I register?',
    answer: 'Use the form on the Register page. You choose your zone, give your church or branch, and add a parent or guardian’s contact details.',
  },
  {
    question: 'Do I pay on this website?',
    answer: 'No. Payment happens through your Zone. Your Zonal Manager submits payment evidence to the Super Admin, who verifies the payment before it is confirmed.',
  },
  {
    question: 'If I register, does that mean I have paid?',
    answer: 'No. Registration only confirms that your details were received. Your payment must be submitted by your Zone and verified by the Super Admin before it is confirmed or a QR code is issued.',
  },
  {
    question: 'What is my KingsChat username?',
    answer: 'It is the username on your KingsChat account. Enter it with or without the @ symbol.',
  },
  {
    question: 'Why do you need my parent or guardian’s details?',
    answer: 'Yes. A parent or guardian’s email address and phone number are required for every delegate under 18. During registration, delegates can also indicate whether they would like their Zonal Manager to contact their parent or guardian to assist with obtaining parental consent.',
  },
  {
    question: 'When and where is the conference?',
    answer: 'The dates and venue will be announced on this website.',
  },
] as const

// PLACEHOLDER: the official consent wording has not been supplied or approved.
// Replace this one string once the ministry approves the final text.
export const consentStatement =
  'I confirm that the information I have given is correct and that the conference team may contact my parent or guardian using the details above.'

