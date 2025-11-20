import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Job, FilterState, JobSource } from './types';
import { fetchAggregatedJobs, analyzeJobTrends } from './services/geminiService';
import { JobCard } from './components/JobCard';
import { SearchIcon, FilterIcon, SparklesIcon, RefreshIcon } from './components/Icons';

const App: React.FC = () => {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  
  const [analysis, setAnalysis] = useState<string>('');
  const [analyzing, setAnalyzing] = useState(false);
  
  const [filters, setFilters] = useState<FilterState>({
    keyword: 'Information Technology',
    location: 'Dubai',
    sources: Object.values(JobSource),
    onlyLast24Hours: true,
  });

  // Source Rotation State for Auto-Refresh
  const [sourceIndex, setSourceIndex] = useState(0);
  const SOURCES_TO_CHECK = [
    JobSource.LINKEDIN, 
    JobSource.NAUKRI, 
    JobSource.GULF_TALENT, 
    JobSource.INDEED,
    JobSource.KHALEEJ
  ];

  // Infinite scroll observer
  const observer = useRef<IntersectionObserver | null>(null);
  const lastJobElementRef = useCallback((node: HTMLDivElement) => {
    if (loading) return;
    if (observer.current) observer.current.disconnect();
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore) {
        setPage(prevPage => prevPage + 1);
      }
    });
    if (node) observer.current.observe(node);
  }, [loading, hasMore]);

  // BACKGROUND WORKER: Auto-refresh logic to mimic Python script
  // Rotates through sources every minute and prepends new jobs.
  useEffect(() => {
    if (!filters.onlyLast24Hours) return;

    const interval = setInterval(async () => {
      if (loading) return; // Don't interfere with main loading

      const currentSource = SOURCES_TO_CHECK[sourceIndex % SOURCES_TO_CHECK.length];
      console.log(`🔎 Checking ${currentSource} for new jobs posted in last 24 hours...`);

      try {
        // Always fetch page 1 of the specific source
        const newJobs = await fetchAggregatedJobs(filters.keyword, filters.location, 1, currentSource);
        
        setJobs(prevJobs => {
          // Check for duplicates based on Title + Company
          const existingKeys = new Set(prevJobs.map(j => `${j.title}-${j.company}`.toLowerCase()));
          const uniqueNewJobs = newJobs.filter(j => !existingKeys.has(`${j.title}-${j.company}`.toLowerCase()));

          if (uniqueNewJobs.length > 0) {
             console.log(`📌 ${uniqueNewJobs.length} new job(s) found on ${currentSource}.`);
             // Prepend new jobs to the top
             return [...uniqueNewJobs, ...prevJobs];
          } else {
             console.log(`⚠️ No new job openings found on ${currentSource}.`);
             return prevJobs;
          }
        });

        setSourceIndex(prev => prev + 1); // Rotate to next source
      } catch (err) {
        console.error("Background fetch failed", err);
      }

    }, 60000); // 60 seconds

    return () => clearInterval(interval);
  }, [filters, sourceIndex, loading]); // Dependencies

  // Main Data Fetching (Initial Load & Pagination)
  useEffect(() => {
    const loadJobs = async () => {
      setLoading(true);
      if (page === 1) setAnalysis(''); 
      
      try {
        // Generic fetch (all sources) for initial load
        const newJobs = await fetchAggregatedJobs(filters.keyword, filters.location, page);
        
        setJobs(prevJobs => {
          if (page === 1) return newJobs;
          
          const existingIds = new Set(prevJobs.map(j => j.id));
          const uniqueNewJobs = newJobs.filter(j => !existingIds.has(j.id));
          return [...prevJobs, ...uniqueNewJobs];
        });

        if (newJobs.length === 0) {
          setHasMore(false);
        }
      } catch (error) {
        console.error("Failed to fetch jobs", error);
      } finally {
        setLoading(false);
      }
    };

    loadJobs();
  }, [page, filters.keyword, filters.location]); 

  const handleSearch = () => {
    setPage(1);
    setJobs([]);
    setHasMore(true);
    // Triggers useEffect via page/filters change
  };

  const filteredJobs = jobs.filter(job => {
    const matchesSource = filters.sources.includes(job.source);
    const matchesTime = filters.onlyLast24Hours ? job.isFresh : true;
    return matchesSource && matchesTime;
  });

  const handleAnalyze = async () => {
    if (filteredJobs.length === 0) return;
    setAnalyzing(true);
    try {
      const result = await analyzeJobTrends(filteredJobs);
      setAnalysis(result);
    } catch (e) {
      console.error(e);
    } finally {
      setAnalyzing(false);
    }
  };

  const toggleSource = (source: string) => {
    setFilters(prev => ({
      ...prev,
      sources: prev.sources.includes(source)
        ? prev.sources.filter(s => s !== source)
        : [...prev.sources, source]
    }));
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Sticky Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-2">
              <div className="bg-blue-600 text-white p-1.5 rounded-lg">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path></svg>
              </div>
              <span className="text-xl font-bold text-gray-900 tracking-tight">TechHireHub</span>
            </div>
            
            <div className="hidden md:flex items-center space-x-8">
              <nav className="flex gap-6 text-sm font-medium text-gray-600">
                <a href="#" className="hover:text-blue-600 text-blue-600">Find Jobs</a>
                <a href="#" className="hover:text-blue-600">Companies</a>
                <a href="#" className="hover:text-blue-600">Salaries</a>
              </nav>
              <div className="flex items-center gap-3 border-l pl-6 border-gray-200">
                <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-xs">JD</div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-grow bg-gray-50">
        
        {/* Search Hero Section */}
        <div className="bg-white border-b border-gray-200 py-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row gap-4 items-center justify-center max-w-4xl mx-auto">
              <div className="relative flex-grow w-full">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <SearchIcon className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition sm:text-sm shadow-sm"
                  placeholder="Job title, keywords, or company"
                  value={filters.keyword}
                  onChange={(e) => setFilters({...filters, keyword: e.target.value})}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                />
              </div>
              <div className="relative flex-grow w-full md:w-1/3">
                <input
                  type="text"
                  className="block w-full px-3 py-3 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition sm:text-sm shadow-sm"
                  placeholder="City, state, or zip"
                  value={filters.location}
                  onChange={(e) => setFilters({...filters, location: e.target.value})}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                />
              </div>
              <button 
                onClick={handleSearch}
                className="w-full md:w-auto bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-lg shadow-md transition-all duration-200 flex items-center justify-center gap-2"
              >
                 {loading && page === 1 ? 'Scanning...' : 'Find Jobs'}
              </button>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col lg:flex-row gap-8">
            
            {/* Filters Sidebar */}
            <aside className="w-full lg:w-64 flex-shrink-0 space-y-8">
              <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                <div className="flex items-center gap-2 mb-4 text-gray-900 font-bold">
                  <FilterIcon className="w-5 h-5" />
                  <span>Filters</span>
                </div>
                
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-3">
                     <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Date Posted</h4>
                     {filters.onlyLast24Hours && (
                       <span className="flex h-2 w-2" title="Monitoring new jobs">
                         <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-green-400 opacity-75"></span>
                         <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                       </span>
                     )}
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer group">
                    <div className={`w-10 h-6 flex items-center rounded-full p-1 duration-300 ease-in-out ${filters.onlyLast24Hours ? 'bg-blue-600' : 'bg-gray-300'}`} onClick={() => setFilters({...filters, onlyLast24Hours: !filters.onlyLast24Hours})}>
                      <div className={`bg-white w-4 h-4 rounded-full shadow-md transform duration-300 ease-in-out ${filters.onlyLast24Hours ? 'translate-x-4' : ''}`}></div>
                    </div>
                    <span className="text-sm text-gray-700 group-hover:text-gray-900">Last 24 Hours</span>
                  </label>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Platforms</h4>
                  <div className="space-y-2.5">
                    {Object.values(JobSource).map(source => (
                      <label key={source} className="flex items-center gap-3 cursor-pointer">
                        <input 
                          type="checkbox" 
                          checked={filters.sources.includes(source)}
                          onChange={() => toggleSource(source)}
                          className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                        />
                        <span className="text-sm text-gray-700">{source}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              {/* AI Insights CTA */}
              <div className="bg-gradient-to-br from-indigo-600 to-purple-700 rounded-xl p-5 text-white shadow-lg relative overflow-hidden">
                <div className="relative z-10">
                  <div className="flex items-center gap-2 mb-2 font-bold text-lg">
                    <SparklesIcon className="w-5 h-5 text-yellow-300" />
                    <span>Market Insights</span>
                  </div>
                  <p className="text-indigo-100 text-sm mb-4">
                    Get an AI-powered summary of salary trends and skills for these results.
                  </p>
                  <button 
                    onClick={handleAnalyze}
                    disabled={analyzing || filteredJobs.length === 0}
                    className="w-full bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/20 text-white font-semibold py-2 rounded-lg text-sm transition-all"
                  >
                    {analyzing ? 'Analyzing...' : 'Generate Report'}
                  </button>
                </div>
                <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
              </div>
              
              {analysis && (
                <div className="bg-white p-5 rounded-xl border border-indigo-100 shadow-sm animate-fade-in">
                  <h4 className="font-bold text-indigo-900 mb-2 flex items-center gap-2">
                    <SparklesIcon className="w-4 h-4" /> Analysis
                  </h4>
                  <div className="prose prose-sm text-gray-600">
                    <p className="whitespace-pre-line leading-relaxed">{analysis}</p>
                  </div>
                </div>
              )}
            </aside>

            {/* Job List */}
            <div className="flex-grow">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-gray-800">
                  {filteredJobs.length > 0 ? `${filteredJobs.length}+ Jobs Found` : 'Jobs'}
                  <span className="text-gray-400 font-normal text-base ml-2">in {filters.location}</span>
                </h2>
                <button 
                  onClick={handleSearch}
                  className="text-gray-500 hover:text-blue-600 transition-colors p-2 rounded-full hover:bg-blue-50"
                  title="Refresh Listings"
                >
                  <RefreshIcon className={`w-5 h-5 ${loading && page === 1 ? 'animate-spin' : ''}`} />
                </button>
              </div>

              <div className="grid gap-4">
                {filteredJobs.map((job, index) => {
                  if (index === filteredJobs.length - 1) {
                    return (
                      <div ref={lastJobElementRef} key={job.id}>
                         <JobCard job={job} />
                      </div>
                    );
                  }
                  return (
                     <div key={job.id}>
                        <JobCard job={job} />
                     </div>
                  );
                })}
                
                {loading && (
                  <div className="space-y-4 py-4">
                    {[1, 2].map(i => (
                      <div key={i} className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm h-48 animate-pulse">
                        <div className="h-6 bg-gray-200 rounded w-3/4 mb-4"></div>
                        <div className="h-4 bg-gray-200 rounded w-1/4 mb-6"></div>
                        <div className="space-y-2">
                          <div className="h-3 bg-gray-200 rounded w-full"></div>
                          <div className="h-3 bg-gray-200 rounded w-5/6"></div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {!loading && filteredJobs.length === 0 && (
                  <div className="text-center py-20 bg-white rounded-xl border border-gray-200 border-dashed">
                    <div className="bg-gray-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                      <SearchIcon className="w-8 h-8 text-gray-400" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900">No fresh jobs found</h3>
                    <p className="text-gray-500 max-w-sm mx-auto mt-2">
                      Try adjusting your filters or turn off the "Last 24 Hours" toggle to see older listings.
                    </p>
                    <button 
                      onClick={() => setFilters({...filters, onlyLast24Hours: false})}
                      className="mt-4 text-blue-600 font-medium hover:underline"
                    >
                      Show all jobs
                    </button>
                  </div>
                )}
                
                {!loading && filteredJobs.length > 0 && !hasMore && (
                   <div className="text-center py-8 text-gray-500 text-sm">
                     You've reached the end of the list.
                   </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;