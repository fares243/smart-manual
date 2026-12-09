// Curated short-video suggestions for Focus Mode.
// Each topic has search terms and an optional verified YouTube id for inline playback.
// When no id is set we show a "watch on YouTube" card that opens the search results.

export const VIDEO_TOPICS = [
  {
    tags: ['password', 'authentication', '2fa', 'mfa', 'login', 'passphrase'],
    title: 'Passwords & two-factor authentication',
    query: 'password security and two factor authentication explained short',
    channel: 'Apple Support',
    youtubeId: 'TI7cNT5aSbE'
  },
  {
    tags: ['phishing', 'scam', 'social engineering', 'email', 'sms'],
    title: 'How to spot a phishing attempt',
    query: 'how to recognize phishing emails short video',
    channel: 'GRC Solutions',
    youtubeId: 'o0btqyGWIQw'
  },
  {
    tags: ['encryption', 'metadata', 'privacy', 'confidential'],
    title: 'Encryption in plain English',
    query: 'encryption explained simply short video',
    channel: 'Khan Academy',
    youtubeId: '6-JjHa-qLPk'
  },
  {
    tags: ['malware', 'virus', 'ransomware', 'update', 'software'],
    title: 'Malware and why updates matter',
    query: 'malware explained updates security short video',
    channel: 'Technova Bits',
    youtubeId: '_yul_iaqTKY'
  },
  {
    tags: ['wifi', 'network', 'router', 'vpn'],
    title: 'Securing your wifi network',
    query: 'how to secure wifi network explained short',
    channel: 'All Things Secured',
    youtubeId: 'YiVkbOggOBQ'
  },
  {
    tags: ['device', 'phone', 'computer', 'laptop', 'backup', 'lock'],
    title: 'Locking down your devices',
    query: 'device security phone computer lock backup short video',
    channel: 'Security in 5'
  },
  {
    tags: ['social media', 'browsing', 'website', 'internet', 'online'],
    title: 'Staying safe online',
    query: 'safe browsing social media privacy short video',
    channel: 'Cyber Aware'
  },
  {
    tags: ['safety', 'emergency', 'fire', 'health', 'injury', 'evacuation'],
    title: 'Workplace safety essentials',
    query: 'workplace safety emergency procedures short video',
    channel: 'Work Safe'
  },
  {
    tags: ['communication', 'feedback', 'team', 'meeting', 'email etiquette'],
    title: 'Communicating clearly at work',
    query: 'effective workplace communication short video',
    channel: 'Work Skills'
  },
  {
    tags: ['leave', 'payroll', 'benefits', 'holiday', 'salary', 'insurance'],
    title: 'Understanding your benefits',
    query: 'employee benefits leave payroll explained short video',
    channel: 'HR Basics'
  },
  {
    tags: ['performance', 'career', 'growth', 'review', 'promotion', 'goal'],
    title: 'Growing your career',
    query: 'career growth performance review tips short video',
    channel: 'Work Skills'
  },
  {
    tags: ['conduct', 'harassment', 'ethics', 'respect', 'discrimination'],
    title: 'Respect and conduct at work',
    query: 'workplace respect code of conduct short video',
    channel: 'HR Basics'
  },
  {
    tags: ['onboarding', 'welcome', 'values', 'culture', 'orientation'],
    title: 'Starting strong',
    query: 'new employee onboarding tips short video',
    channel: 'Work Skills'
  },
  {
    tags: ['time', 'productivity', 'focus', 'priority', 'deadline'],
    title: 'Focus and prioritisation',
    query: 'time management focus at work short video',
    channel: 'Work Skills'
  }
]

export function matchVideo(section) {
  const title = (section.title || '').toLowerCase()
  const haystack = `${title} ${section.content || ''}`.toLowerCase()
  let best = null
  let bestScore = 0
  for (const topic of VIDEO_TOPICS) {
    let score = 0
    for (const tag of topic.tags) {
      score += (haystack.split(tag).length - 1)
      if (title.includes(tag)) score += 2
    }
    if (score > bestScore) { best = topic; bestScore = score }
  }
  if (best && bestScore >= 4) return { ...best, matched: true }
  return {
    title: `Watch: ${section.title}`,
    query: `${section.title} explained short video`,
    channel: 'YouTube',
    matched: false
  }
}

export function searchUrl(video) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(video.query)}`
}
