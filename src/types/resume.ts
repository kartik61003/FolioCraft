export type SectionKey =
  | 'summary'
  | 'experience'
  | 'projects'
  | 'skills'
  | 'education'
  | 'achievements';

export interface ResumeLink {
  id: string;
  label: string;
  url: string;
}

export interface ResumeProfile {
  fullName: string;
  headline: string;
  phone: string;
  email: string;
  location: string;
  availability: string[]; // e.g., ['Open to Remote', 'Open to Relocate']
  links: ResumeLink[];
}

export interface ExperienceEntry {
  id: string;
  role: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  bullets: string[];
}

export interface ProjectEntry {
  id: string;
  title: string;
  linkLabel: string;
  linkUrl: string;
  bullets: string[];
}

export interface SkillCategory {
  id: string;
  category: string;
  items: string;
}

export interface EducationEntry {
  id: string;
  institution: string;
  location: string;
  degree: string;
  gpa: string;
  startDate: string;
  endDate: string;
}

export interface AchievementEntry {
  id: string;
  text: string;
}

export interface ResumeData {
  profile: ResumeProfile;
  summary: string;
  experience: ExperienceEntry[];
  projects: ProjectEntry[];
  skills: SkillCategory[];
  education: EducationEntry[];
  achievements: AchievementEntry[];
  sectionOrder: SectionKey[];
  hiddenSections: SectionKey[];
}

export interface ResumeTemplateConfig {
  style: 'classic-serif' | 'modern-sans' | 'compact-academic';
  paperSize: 'A4' | 'LETTER';
  fontSizePt: number; // 9.5 to 11
  lineHeight: number; // 1.25 to 1.45
  marginMm: number; // 10 to 18
  accentLinks: boolean;
}

export type TailoringStrategy = 'conservative' | 'balanced' | 'targeted';
export type ThinkingDepth = 'LOW' | 'MEDIUM' | 'HIGH';

export interface TailorConfig {
  model: string;
  customModel: string;
  thinkingLevel: ThinkingDepth;
  strategy: TailoringStrategy;
  pageLimit: 1 | 2;
  customInstructions: string;
  autoRepairOnFail: boolean;
}

export interface ChangeLogItem {
  section: string;
  target: string;
  rationale: string;
}

export interface ResumeVersion {
  id: string;
  name: string;
  companyName: string;
  targetRole: string;
  jobDescription: string;
  createdAt: string;
  updatedAt: string;
  modelUsed: string;
  strategy: TailoringStrategy;
  data: ResumeData;
  matchedKeywords: string[];
  missingKeywords: string[];
  changeLog: ChangeLogItem[];
  isBase?: boolean;
}

export type CheckSeverity = 'pass' | 'warn' | 'fail';

export interface AtsCheckItem {
  id: string;
  category: string;
  title: string;
  severity: CheckSeverity;
  detail: string;
  affectedItems?: string[];
}

export interface AtsAuditReport {
  passed: boolean;
  passCount: number;
  warnCount: number;
  failCount: number;
  checks: AtsCheckItem[];
  matchedKeywords: string[];
  missingKeywords: string[];
  keywordCoveragePct: number | null;
  wordCount: number;
  estimatedPages: number;
}

export interface AiReviewResult {
  overallVerdict: 'PASS' | 'NEEDS_ATTENTION' | string;
  strengths: string[];
  improvements: Array<{
    section: string;
    issue: string;
    suggestion: string;
  }>;
  jdKeywordsMissing: string[];
}

export const DEFAULT_TEMPLATE_CONFIG: ResumeTemplateConfig = {
  style: 'classic-serif',
  paperSize: 'A4',
  fontSizePt: 10,
  lineHeight: 1.32,
  marginMm: 12,
  accentLinks: true,
};

export const DEFAULT_TAILOR_CONFIG: TailorConfig = {
  model: 'gemini-4-hydrogen',
  customModel: '',
  thinkingLevel: 'MEDIUM',
  strategy: 'balanced',
  pageLimit: 1,
  customInstructions: '',
  autoRepairOnFail: true,
};

export const EMPTY_RESUME: ResumeData = {
  profile: {
    fullName: '',
    headline: '',
    phone: '',
    email: '',
    location: '',
    availability: [],
    links: [{ id: 'lnk-1', label: 'LinkedIn', url: '' }],
  },
  summary: '',
  experience: [],
  projects: [],
  skills: [],
  education: [],
  achievements: [],
  sectionOrder: ['summary', 'experience', 'projects', 'skills', 'education', 'achievements'],
  hiddenSections: [],
};

export const SAMPLE_RESUME: ResumeData = {
  profile: {
    fullName: 'Kartik Sharma',
    headline: 'Software Engineer / Software Developer',
    phone: '+918700872339',
    email: 'kartik61003@gmail.com',
    location: 'India',
    availability: ['Open to Remote', 'Open to Relocate'],
    links: [
      { id: 'lnk-linkedin', label: 'LinkedIn', url: 'https://linkedin.com/in/kartik-sharma' },
      { id: 'lnk-github', label: 'GitHub', url: 'https://github.com/kartik-sharma' },
    ],
  },
  summary:
    'Software Developer experienced in building custom enterprise solutions with **Workday Extend**, REST APIs, and workflow automation. Transitioned into **AI/ML and backend engineering**, applying **Machine Learning, Deep Learning, Python, PyTorch, OpenCV, and NLTK** to build intelligent, data-driven applications. Proficient in full-stack backend development with **Node.js, Express, and MongoDB**, delivering scalable APIs and reliable end-to-end systems.',
  experience: [
    {
      id: 'exp-1',
      role: 'Associate Software Developer',
      company: 'Makse Group',
      location: 'Gurugram, India',
      startDate: 'Sep 2025',
      endDate: 'Present',
      bullets: [
        'Developed and deployed **Workday Extend applications**, enhancing internal HR and finance workflows with scalable, user-centric solutions.',
        'Utilized **JavaScript and JSON** to implement custom UI logic, business rules, and data handling across Workday Extend components.',
        'Integrated **REST APIs** within Workday, enabling secure data exchange and streamlining process automation across enterprise systems.',
        'Built optimized data models and queries using **Workday Query Language (WQL)** to accelerate reporting pipelines.',
      ],
    },
    {
      id: 'exp-2',
      role: 'Software Developer Intern',
      company: 'Algoritt Consulting',
      location: 'Gurugram, India',
      startDate: 'Apr 2025',
      endDate: 'Aug 2025',
      bullets: [
        'Led development of **AI-driven eKYC** and document verification systems, integrating **YOLO & NLP AI** models with **microservices architecture** to automate identity checks.',
        'Engineered scalable **backend** infrastructure with **Flask-based RESTful APIs**, optimizing client onboarding workflows to achieve **sub-1 minute onboarding**.',
      ],
    },
    {
      id: 'exp-3',
      role: 'Software Developer Intern',
      company: 'Allied Engineering Works Pvt. Ltd.',
      location: 'Delhi, India',
      startDate: 'Feb 2025',
      endDate: 'Mar 2025',
      bullets: [
        'Developed and maintained **cross-platform (Android, iOS, Web)** CRM applications using **React (React Native), Node.js, and MongoDB**.',
        'Automated data synchronization between front-end and backend systems via **REST APIs**, **reducing manual errors by 50%**.',
      ],
    },
  ],
  projects: [
    {
      id: 'proj-1',
      title: 'Real-Time Traffic Sign Detection',
      linkLabel: 'Link',
      linkUrl: 'https://github.com/kartik-sharma/traffic-sign-detection',
      bullets: [
        'Achieved **95% accuracy on GTSRB dataset** with real-time detection at **30 FPS** for autonomous driving vision pipelines.',
        'Implemented **YOLOv8 and Canny Edge Detection** for high-precision, low-latency traffic sign recognition.',
      ],
    },
    {
      id: 'proj-2',
      title: 'AI-Powered News Research Assistant',
      linkLabel: 'Link',
      linkUrl: 'https://github.com/kartik-sharma/news-research-assistant',
      bullets: [
        'Architected **LLM-integrated automation** pipelines achieving **95% precision** in structured financial news extraction.',
        'Reduced manual research and reporting time by **60% using advanced natural language processing** and vector retrieval.',
      ],
    },
    {
      id: 'proj-3',
      title: 'Real-Time Chat Application',
      linkLabel: 'Link',
      linkUrl: 'https://github.com/kartik-sharma/realtime-chat',
      bullets: [
        'Developed a **scalable, real-time chat platform** using **MongoDB, Express.js, React, Node.js, and Socket.IO**.',
        'Enabled **secure file sharing** (PDFs, images, videos up to 100MB) for **50+ concurrent users** with low latency.',
        'Engineered persistent **WebSocket connections, REST APIs, and client-server state synchronization**.',
      ],
    },
  ],
  skills: [
    {
      id: 'sk-1',
      category: 'Programming',
      items: 'Python, JavaScript (ES6+), C++, SQL, Java, Workday Extend',
    },
    {
      id: 'sk-2',
      category: 'Databases',
      items: 'MySQL, MongoDB, PostgreSQL, Redis',
    },
    {
      id: 'sk-3',
      category: 'Tools & Frameworks',
      items: 'Git, GitHub, ReactJS, Node.js',
    },
    {
      id: 'sk-4',
      category: 'Backend Development',
      items: 'Express.js, Flask, FastAPI, Django, REST APIs, Postman',
    },
    {
      id: 'sk-5',
      category: 'AI & ML',
      items: 'FAISS, RAG, YOLO, Computer Vision, NLP, PyTorch, OpenCV',
    },
    {
      id: 'sk-6',
      category: 'Cloud & Design',
      items: 'AWS, Docker, Socket.IO, Microservices',
    },
  ],
  education: [
    {
      id: 'edu-1',
      institution: 'Guru Gobind Singh Indraprastha University',
      location: 'Delhi, India',
      degree: 'Bachelor of Technology, CSE',
      gpa: 'CGPA: 8.4/10',
      startDate: 'Jan 2021',
      endDate: 'Dec 2025',
    },
  ],
  achievements: [
    {
      id: 'ach-1',
      text: 'Scored **96.27 percentile** in eLitmus pH Test demonstrating analytical problem solving and engineering aptitude.',
    },
    {
      id: 'ach-2',
      text: 'Ranked **top 10** among college peers on GeeksforGeeks with **200+ LeetCode problems** solved.',
    },
  ],
  sectionOrder: ['summary', 'experience', 'projects', 'skills', 'education', 'achievements'],
  hiddenSections: [],
};
