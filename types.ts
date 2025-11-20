export interface Job {
  id: string;
  title: string;
  company: string;
  location: string;
  source: 'LinkedIn' | 'Indeed' | 'Naukri Gulf' | 'GulfTalent' | 'Khaleej' | 'Other';
  description: string;
  postedTime: string; // e.g. "2 hours ago" (Source time)
  applyLink: string;
  salary?: string;
  tags: string[];
  isFresh?: boolean; // Derived from postedTime < 24h
  fetchedAt: number; // Timestamp when fetched by JobNexus
}

export interface FilterState {
  sources: string[];
  onlyLast24Hours: boolean;
  keyword: string;
  location: string;
}

export enum JobSource {
  LINKEDIN = 'LinkedIn',
  INDEED = 'Indeed',
  NAUKRI = 'Naukri Gulf',
  GULF_TALENT = 'GulfTalent',
  KHALEEJ = 'Khaleej',
  OTHER = 'Other'
}