import type { Plan } from "@prisma/client";

export const APP_NAME = "Resumly";
export const APP_TAGLINE = "AI-powered resume intelligence for the modern job seeker";

export const PLAN_LIMITS: Record<Plan, { analysesPerMonth: number; resumeUploads: number }> = {
  FREE: { analysesPerMonth: 3, resumeUploads: 2 },
  PRO: { analysesPerMonth: 200, resumeUploads: 50 },
};

export const PRICING = {
  monthly: {
    label: "Monthly",
    amount: 19,
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO_MONTHLY ?? "",
  },
  yearly: {
    label: "Yearly",
    amount: 15, // billed annually
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO_YEARLY ?? "",
    saveLabel: "Save 20%",
  },
} as const;

export const MAX_RESUME_BYTES = 8 * 1024 * 1024; // 8 MB
export const ACCEPTED_RESUME_TYPES = ["application/pdf"] as const;

// Target roles the user can score against. Drives role-specific keyword
// expectations and weighting tweaks inside the prompt. "General" is the
// default when nothing is selected.
export const TARGET_ROLES = [
  "General",
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "React Developer",
  "AI Engineer",
] as const;

export type TargetRole = (typeof TARGET_ROLES)[number];

// Role-specific keyword expectations the prompt should weight.
// Used purely as guidance for the LLM — not as a hard checklist.
export const ROLE_KEYWORD_HINTS: Record<TargetRole, string> = {
  General:
    "broad full-stack and software-engineering fundamentals (data structures, algorithms, version control, CI/CD, testing, system design basics)",
  "Frontend Developer":
    "React/Vue/Svelte, TypeScript, state management (Redux/Zustand/React Query), accessibility (a11y), performance (Lighthouse, Core Web Vitals), CSS architecture (Tailwind, CSS-in-JS), testing (Jest, RTL, Playwright, Cypress), responsive design",
  "Backend Developer":
    "Node/Go/Java/Python, REST + GraphQL APIs, relational + NoSQL databases, caching (Redis), message queues (Kafka, RabbitMQ, SQS), system design, observability, security (OWASP), Docker, Kubernetes, CI/CD",
  "Full Stack Developer":
    "React + Node/Next.js/Django, REST/GraphQL APIs, Postgres/MongoDB, auth (JWT, OAuth, Clerk), Docker, AWS/GCP/Vercel, testing across the stack, system design",
  "React Developer":
    "React 18/19, hooks, suspense, server components, React Query, Zustand/Redux, Next.js App Router, TypeScript, performance profiling, testing (RTL/Playwright), accessibility",
  "AI Engineer":
    "Python, PyTorch/TensorFlow, transformers, LLM fine-tuning, prompt engineering, vector databases (Pinecone, Chroma, pgvector), RAG, LangChain/LlamaIndex, MLOps (MLflow, W&B), evaluation harnesses, distributed training",
};

export const DASHBOARD_NAV = [
  { href: "/dashboard", label: "Overview", icon: "LayoutDashboard" },
  { href: "/dashboard/upload", label: "Upload Resume", icon: "UploadCloud" },
  { href: "/dashboard/resumes", label: "My Resumes", icon: "FileText" },
  { href: "/dashboard/job-match", label: "JD Match", icon: "Target" },
  { href: "/dashboard/cover-letter", label: "Cover Letter", icon: "PenLine" },
  { href: "/dashboard/compare", label: "Compare Versions", icon: "GitCompare" },
  { href: "/dashboard/billing", label: "Billing", icon: "CreditCard" },
  { href: "/dashboard/settings", label: "Settings", icon: "Settings" },
] as const;
