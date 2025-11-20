import { GoogleGenAI, Type } from "@google/genai";
import { Job, JobSource } from "../types";

// Initialize Gemini API
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Helper: Get domain for source to help with Google Search context
const getSourceDomain = (source: string): string => {
  const s = source.toLowerCase();
  if (s.includes('linkedin')) return 'linkedin.com';
  if (s.includes('indeed')) return 'indeed.com';
  if (s.includes('naukri')) return 'naukrigulf.com';
  if (s.includes('gulf') && s.includes('talent')) return 'gulftalent.com';
  if (s.includes('khaleej')) return 'khaleejtimes.com';
  if (s.includes('bayt')) return 'bayt.com';
  if (s.includes('wuzzuf')) return 'wuzzuf.net';
  if (s.includes('tanqeeb')) return 'tanqeeb.com';
  if (s.includes('monster')) return 'monster.com';
  if (s.includes('glassdoor')) return 'glassdoor.com';
  return '';
}

// Helper: Generate specific search URLs for the major platforms.
const generatePlatformSearchUrl = (source: string, title: string, company: string, location: string): string => {
  const s = (source || "").toLowerCase().trim();
  
  // Clean inputs to avoid breaking search URLs with special characters
  const cleanTitle = (title || "").replace(/[^\w\s]/gi, ' ').replace(/\s+/g, ' ').trim();
  let cleanCompany = (company || "").replace(/[^\w\s]/gi, ' ').replace(/\s+/g, ' ').trim();
  const cleanLocation = (location || "").replace(/[^\w\s]/gi, ' ').replace(/\s+/g, ' ').trim();
  
  // DETECT CONFIDENTIAL/GENERIC COMPANIES
  // If company is "Confidential", "Private Company", etc., do NOT include it in the strict search query.
  const isConfidential = /confidential|private company|hidden|undisclosed/i.test(cleanCompany) || cleanCompany.length < 3;
  
  const queryParts = [cleanTitle];
  if (!isConfidential) {
    queryParts.push(cleanCompany);
  }
  
  const combinedQuery = encodeURIComponent(queryParts.join(' '));
  const safeLocation = encodeURIComponent(cleanLocation);
  const safeTitle = encodeURIComponent(cleanTitle);
  const safeCompany = encodeURIComponent(cleanCompany);

  // 1. LinkedIn
  if (s.includes('linkedin')) {
    return `https://www.linkedin.com/jobs/search/?keywords=${combinedQuery}&location=${safeLocation}&f_TPR=r86400&sortBy=DD`;
  } 
  
  // 2. Indeed
  if (s.includes('indeed')) {
    let domain = "www.indeed.com";
    const locLower = cleanLocation.toLowerCase();
    if (locLower.includes('dubai') || locLower.includes('uae') || locLower.includes('abu dhabi') || locLower.includes('sharjah')) {
      domain = "ae.indeed.com";
    } else if (locLower.includes('uk') || locLower.includes('london')) {
        domain = "uk.indeed.com";
    } else if (locLower.includes('india')) {
        domain = "in.indeed.com";
    }
    return `https://${domain}/jobs?q=${combinedQuery}&l=${safeLocation}&fromage=1&sort=date`;
  }
  
  // 3. Naukri Gulf
  if (s.includes('naukri')) {
    return `https://www.naukrigulf.com/search-jobs?k=${combinedQuery}&loc=${safeLocation}`;
  }
  
  // 4. GulfTalent
  if (s.includes('gulf') && s.includes('talent')) {
    const params = [`pos_ref=${safeTitle}`, `locations=${safeLocation}`];
    if (!isConfidential) {
      params.push(`co_ref=${safeCompany}`);
    }
    return `https://www.gulftalent.com/jobs/search?${params.join('&')}`;
  }
  
  // 5. Khaleej Times
  if (s.includes('khaleej')) {
     return `https://www.khaleejtimes.com/jobs?q=${safeTitle}`;
  }

  // 6. Bayt
  if (s.includes('bayt')) {
      return `https://www.bayt.com/en/international/jobs/?keyword=${combinedQuery}`;
  }

  // 7. Wuzzuf (Added specific support)
  if (s.includes('wuzzuf')) {
      return `https://wuzzuf.net/search/jobs/?q=${combinedQuery}&a=hpb`;
  }

  // --- Fallback: Smart Domain Search ---
  // If we know the domain (e.g. Wuzzuf, Tanqeeb), we force Google to search ONLY that site.
  // This avoids generic aggregators and sitemaps.
  const domain = getSourceDomain(source);
  
  if (domain) {
    let siteQuery = `site:${domain} ${cleanTitle}`;
    if (!isConfidential) {
      // Quote the company to be very specific inside that site
      siteQuery += ` "${cleanCompany}"`;
    }
    siteQuery += ` ${cleanLocation}`;
    return `https://www.google.com/search?q=${encodeURIComponent(siteQuery)}&tbs=qdr:d`;
  }

  // --- Final Fallback: High-Intent General Search ---
  let googleQuery = `${cleanTitle}`;
  if (!isConfidential) {
    googleQuery += ` "${cleanCompany}"`;
  }
  googleQuery += ` ${cleanLocation}`;

  // Append source name if it's not a generic word
  if (s && !['other', 'web', 'internet'].includes(s)) {
     googleQuery += ` ${source}`; 
  }
  
  googleQuery += ` jobs`;
  return `https://www.google.com/search?q=${encodeURIComponent(googleQuery)}&tbs=qdr:d`;
};

const normalizeSource = (rawSource: string): any => {
  const lower = rawSource.toLowerCase();
  if (lower.includes('linkedin')) return JobSource.LINKEDIN;
  if (lower.includes('indeed')) return JobSource.INDEED;
  if (lower.includes('naukri')) return JobSource.NAUKRI;
  if (lower.includes('gulf') && lower.includes('talent')) return JobSource.GULF_TALENT;
  if (lower.includes('khaleej')) return JobSource.KHALEEJ;
  return JobSource.OTHER;
};

const checkIsFresh = (timeStr: string): boolean => {
  if (!timeStr) return false;
  const lower = timeStr.toLowerCase();
  if (lower.includes('min') || lower.includes('just now') || lower.includes('moment') || lower.includes('sec') || lower.includes('today')) return true;
  if (lower.includes('hour')) {
    const match = lower.match(/(\d+)\s*hour/);
    if (match) {
       const hours = parseInt(match[1], 10);
       return hours <= 24;
    }
    return true; 
  }
  return false;
};

const timeoutPromise = (ms: number): Promise<Job[]> => new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), ms));

const FALLBACK_JOBS: Job[] = [
  {
    id: 'fallback-1',
    title: 'Software Developer',
    company: 'Tech Solutions Dubai',
    location: 'Dubai',
    source: JobSource.LINKEDIN,
    description: 'Urgent requirement for Developer. This is a placeholder as live search is busy.',
    postedTime: '1 hour ago',
    applyLink: 'https://www.linkedin.com/jobs/search/?keywords=Software%20Developer%20Tech%20Solutions&location=Dubai&f_TPR=r86400',
    tags: ['Development', 'Software'],
    isFresh: true,
    fetchedAt: Date.now()
  }
];

export const fetchAggregatedJobs = async (keyword: string, location: string, page: number = 1, specificSource?: string): Promise<Job[]> => {
  try {
    return await Promise.race([
      fetchRealJobsViaSearch(keyword, location, page, specificSource),
      timeoutPromise(25000)
    ]);
  } catch (e) {
    console.warn("Live search timed out or failed, falling back to simulation.", e);
    try {
      return await fetchSimulatedJobs(keyword, location, page, specificSource);
    } catch (simError) {
      return FALLBACK_JOBS;
    }
  }
};

const fetchRealJobsViaSearch = async (keyword: string, location: string, page: number, specificSource?: string): Promise<Job[]> => {
  const model = "gemini-2.5-flash";
  
  const sourcePrompt = specificSource 
    ? `specifically from ${specificSource}` 
    : `from LinkedIn, Indeed, Naukri Gulf, GulfTalent, Khaleej Times, Wuzzuf`;

  const prompt = `
    Search for "${keyword}" jobs in "${location}" ${sourcePrompt} posted in the LAST 24 HOURS.
    
    Role: Job Aggregator.
    Target Source: ${specificSource || "All Major Platforms"}.
    
    Instructions:
    1. Find 4-6 fresh job listings.
    2. Extract Title, Company, Location, Posted Time.
    3. IMPORTANT: Ignore sitemaps, index pages, or tag pages. Focus on individual job listings.
    4. If a direct URL is found in search results, try to map it.
    5. Return as JSON.
    
    JSON Format:
    [{
      "title": "...",
      "company": "...",
      "location": "...",
      "source": "${specificSource || "LinkedIn"}",
      "postedTime": "...", 
      "description": "Short snippet...",
      "tags": ["Tag1", "Tag2"]
    }]
  `;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
    }
  });

  const text = response.text || "";
  let jsonStr = "";
  const codeBlockMatch = text.match(/```json\s*([\s\S]*?)\s*```/);
  if (codeBlockMatch) {
    jsonStr = codeBlockMatch[1];
  } else {
    const arrayMatch = text.match(/\[\s*\{[\s\S]*\}\s*\]/);
    if (arrayMatch) jsonStr = arrayMatch[0];
  }

  if (!jsonStr) throw new Error("No JSON found");

  const rawJobs = JSON.parse(jsonStr);
  if (!Array.isArray(rawJobs) || rawJobs.length === 0) throw new Error("Empty job list");

  const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
  
  // Filter out bad URLs (sitemaps, login pages, generic search pages)
  const realUrls: Array<{uri: string, title: string}> = groundingChunks
    .map((chunk: any) => chunk.web)
    .filter((web: any) => {
      if (!web || !web.uri || !web.title) return false;
      const u = web.uri.toLowerCase();
      const t = web.title.toLowerCase();
      return !u.includes('login') && 
             !u.includes('signup') && 
             !u.includes('google.com') &&
             !u.includes('sitemap') && // Block sitemaps
             !u.includes('/tags/') &&  // Block tag pages
             !u.includes('/search/') && // Block internal search pages
             !t.includes('sitemap');
    });

  const fetchedTime = Date.now();

  return rawJobs.map((job: any, index: number) => {
    // Use the specificSource if available to ensure alignment, or normalize the AI's returned source
    const rawSource = specificSource || job.source || "Web";
    const sourceEnum = normalizeSource(rawSource);
    const jCompany = (job.company || "").trim();
    const isConfidential = /confidential|private|undisclosed/i.test(jCompany) || jCompany.length < 3;

    let bestLink = "";
    let maxScore = 0;
    
    realUrls.forEach(candidate => {
        let score = 0;
        const cTitle = candidate.title.toLowerCase();
        const cUri = candidate.uri.toLowerCase();
        const jTitle = (job.title || "").toLowerCase();
        const jSourceLower = (job.source || "").toLowerCase();

        // 1. Exact Source Match Boost
        if (jSourceLower.includes('linkedin') && cUri.includes('linkedin.com/jobs/view')) score += 50;
        if (jSourceLower.includes('indeed') && cUri.includes('indeed.com') && cUri.includes('viewjob')) score += 50;
        if (jSourceLower.includes('naukri') && cUri.includes('naukrigulf.com') && cUri.includes('job-listings')) score += 50;
        if (jSourceLower.includes('gulf') && cUri.includes('gulftalent.com')) score += 50;
        if (jSourceLower.includes('wuzzuf') && cUri.includes('wuzzuf.net/jobs/p/')) score += 50;

        // 2. Title Match
        if (cTitle.includes(jTitle)) score += 20;
        // Split title to match partials
        if (cUri.includes(jTitle.split(' ')[0])) score += 10;

        // 3. Company Match (Only if company is NOT confidential)
        if (!isConfidential) {
           const cleanCompany = jCompany.toLowerCase().replace(/[^\w\s]/gi, '').split(' ')[0];
           if (cTitle.includes(cleanCompany) || cUri.includes(cleanCompany)) {
             score += 30;
           }
        }

        if (score > maxScore) {
            maxScore = score;
            bestLink = candidate.uri;
        }
    });

    // Strict Threshold: If we aren't fairly confident (score < 40), use the smart fallback search URL.
    // This prevents linking to random blog posts or generic pages.
    if (maxScore < 40 || !bestLink) {
      // Pass the raw source string (e.g., "JobLeads") to generate a proper search query
      bestLink = generatePlatformSearchUrl(job.source || specificSource || "", job.title, job.company, job.location);
    }

    const safeTags = Array.isArray(job.tags) ? job.tags : [];

    return {
      id: `live-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      title: job.title || "Job Opening",
      company: job.company || "Confidential",
      location: job.location || location,
      source: sourceEnum,
      description: job.description || "Click Apply to view full details on the partner site.",
      postedTime: job.postedTime || "Recently",
      applyLink: bestLink,
      salary: job.salary,
      tags: safeTags,
      isFresh: checkIsFresh(job.postedTime || ""),
      fetchedAt: fetchedTime
    };
  });
};

const fetchSimulatedJobs = async (keyword: string, location: string, page: number, specificSource?: string): Promise<Job[]> => {
  const model = "gemini-2.5-flash";
  const prompt = `
    Generate 5 realistic job listings for "${keyword}" in "${location}" ${specificSource ? `specifically for ${specificSource}` : ''}.
    PostedTime: < 24h.
    Return JSON.
  `;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: { responseMimeType: "application/json" }
  });

  const jobs = JSON.parse(response.text || "[]");
  const fetchedTime = Date.now();

  return jobs.map((job: any, index: number) => ({
    ...job,
    id: `sim-${Date.now()}-${index}`,
    source: normalizeSource(job.source || specificSource || "Other"),
    isFresh: true,
    applyLink: generatePlatformSearchUrl(job.source || specificSource, job.title, job.company, job.location),
    tags: Array.isArray(job.tags) ? job.tags : [],
    fetchedAt: fetchedTime
  }));
};

export const analyzeJobTrends = async (jobs: Job[]): Promise<string> => {
  const model = "gemini-2.5-flash";
  if(jobs.length === 0) return "";
  const jobSummaries = jobs.slice(0, 10).map(j => `${j.title} at ${j.company} (${j.salary || 'No Salary'})`).join('\n');
  const prompt = `Analyze these jobs:\n${jobSummaries}\nProvide 3 distinct bullet points: 1. Salary Insight 2. Top Skill 3. Quick Tip. Keep it under 80 words total.`;

  try {
    const response = await ai.models.generateContent({ model, contents: prompt });
    return response.text || "No analysis available.";
  } catch (e) {
    return "Market analysis currently unavailable.";
  }
};