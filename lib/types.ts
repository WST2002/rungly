export type Level = "Beginner" | "Intermediate" | "Advanced" | string;

export interface CareerPath {
  title: string;
  summary: string;
  demand: string;
}

export interface SkillAssessment {
  level: Level;
  existingSkills: string[];
  strengths: string[];
}

export interface SkillToDevelop {
  skill: string;
  reason: string;
}

export interface SkillGap {
  skillsToDevelop: SkillToDevelop[];
  identifiedGap: string;
  nextStep: string;
}

export interface RoadmapWeek {
  week: number;
  focus: string;
  activities: string[];
  milestone: string;
}

export interface ProjectRec {
  title: string;
  description: string;
  skills: string[];
  difficulty: string;
}

export interface CareerPlan {
  careerPath: CareerPath;
  skillAssessment: SkillAssessment;
  skillGap: SkillGap;
  roadmap: RoadmapWeek[];
  projects: ProjectRec[];
}

export interface PlanMeta {
  generatedInMs: number;
  model: string;
}

export interface QuizQuestion {
  id: number;
  skill: string;
  question: string;
  options: string[];
  answer: number;
}

export interface QuizResult {
  score: number;
  total: number;
  weakSkills: string[];
  strongSkills: string[];
}

export interface ProfileInput {
  targetRole: string;
  currentSkills: string;
  interests: string;
  weeklyHours: number;
  timelineWeeks: number;
}

/** Preset technology career paths for the Career Exploration step. */
export const CAREER_PATHS: { title: string; blurb: string; icon: string }[] = [
  { title: "Frontend Developer", blurb: "Build user interfaces with React, TypeScript and modern CSS.", icon: "🎨" },
  { title: "Backend Developer", blurb: "Design APIs, databases and server logic that power apps.", icon: "⚙️" },
  { title: "Full Stack Developer", blurb: "Own features end to end, from UI to database.", icon: "🧩" },
  { title: "AI / ML Engineer", blurb: "Build and ship machine-learning and LLM-powered systems.", icon: "🤖" },
  { title: "Data Analyst", blurb: "Turn raw data into dashboards, insights and decisions.", icon: "📊" },
  { title: "Data Scientist", blurb: "Model data, run experiments and predict outcomes.", icon: "🔬" },
  { title: "DevOps Engineer", blurb: "Automate CI/CD, cloud infra and reliable deployments.", icon: "🚀" },
  { title: "Mobile App Developer", blurb: "Ship Android/iOS apps with React Native or Flutter.", icon: "📱" },
  { title: "Cloud Engineer", blurb: "Design and run scalable systems on AWS / GCP / Azure.", icon: "☁️" },
  { title: "Cybersecurity Analyst", blurb: "Find vulnerabilities and defend systems and data.", icon: "🛡️" },
];

/** Compute completion as a 0-100 integer from a set of done keys over a total. */
export function computeProgress(doneCount: number, total: number): number {
  if (total <= 0) return 0;
  const pct = Math.round((doneCount / total) * 100);
  return Math.max(0, Math.min(100, pct));
}

/** Stable key for a plan so progress persists per target role + timeline. */
export function planKey(plan: CareerPlan): string {
  const base = `${plan.careerPath.title}|${plan.roadmap.length}`;
  return "rungly_progress_" + base.toLowerCase().replace(/[^a-z0-9]+/g, "_");
}
