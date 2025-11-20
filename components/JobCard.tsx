import React, { useState, useEffect } from 'react';
import { Job, JobSource } from '../types';
import { MapPinIcon, ClockIcon, ExternalLinkIcon, BriefcaseIcon, FireIcon } from './Icons';

interface JobCardProps {
  job: Job;
}

const getSourceColor = (source: string) => {
  switch (source) {
    case JobSource.LINKEDIN: return 'bg-blue-100 text-blue-700 border-blue-200';
    case JobSource.INDEED: return 'bg-indigo-100 text-indigo-700 border-indigo-200';
    case JobSource.NAUKRI: return 'bg-yellow-100 text-yellow-700 border-yellow-200';
    case JobSource.GULF_TALENT: return 'bg-orange-100 text-orange-700 border-orange-200';
    case JobSource.KHALEEJ: return 'bg-emerald-100 text-emerald-700 border-emerald-200';
    default: return 'bg-gray-100 text-gray-700 border-gray-200';
  }
};

export const JobCard: React.FC<JobCardProps> = ({ job }) => {
  const [listedTime, setListedTime] = useState('Just now');

  useEffect(() => {
    const calculateTimeAgo = () => {
      if (!job.fetchedAt) return 'Just now';
      const diffSeconds = Math.floor((Date.now() - job.fetchedAt) / 1000);
      
      if (diffSeconds < 60) return 'Just now';
      if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)}m ago`;
      return `${Math.floor(diffSeconds / 3600)}h ago`;
    };

    setListedTime(calculateTimeAgo());
    const interval = setInterval(() => {
      setListedTime(calculateTimeAgo());
    }, 60000);

    return () => clearInterval(interval);
  }, [job.fetchedAt]);

  const applyUrl = job.applyLink;

  const handleCardClick = (e: React.MouseEvent) => {
    // Allow text selection without triggering click
    const selection = window.getSelection();
    if (selection && selection.toString().length > 0) return;
    
    // If clicking a specific button/link, don't trigger card click
    if ((e.target as HTMLElement).closest('a') || (e.target as HTMLElement).closest('button')) return;

    if (applyUrl) {
      window.open(applyUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleApplyClick = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent triggering the card click
    if (!applyUrl) {
      e.preventDefault(); // Prevent navigation if URL is missing
    }
  };

  // Safely handle tags in case they are undefined at runtime
  const tags = Array.isArray(job.tags) ? job.tags : [];

  return (
    <div 
      onClick={handleCardClick}
      className={`group bg-white rounded-xl p-6 shadow-sm border transition-all duration-200 relative overflow-hidden transform hover:scale-[1.02]
        ${applyUrl ? 'cursor-pointer hover:border-blue-300 hover:shadow-md' : 'cursor-default'}
        ${job.isFresh ? 'border-orange-200 ring-1 ring-orange-50 shadow-orange-50/50' : 'border-gray-200'}
      `}
      role="article"
    >
      {job.isFresh && (
        <div className="absolute top-0 right-0 flex items-center gap-1 bg-gradient-to-r from-orange-500 to-red-600 text-white text-[10px] font-bold px-3 py-1 rounded-bl-lg shadow-sm z-10 tracking-wide">
          <FireIcon className="w-3 h-3 animate-pulse" />
          FRESH
        </div>
      )}
      
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-gray-400 border transition-colors
             ${job.isFresh ? 'bg-orange-50 border-orange-100 text-orange-400' : 'bg-gray-50 border-gray-100 group-hover:bg-blue-50 group-hover:border-blue-100 group-hover:text-blue-500'}
          `}>
             <BriefcaseIcon className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-lg text-gray-900 leading-tight group-hover:text-blue-600 transition-colors">
              {job.title}
            </h3>
            <p className="text-gray-500 text-sm font-medium">{job.company}</p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-4 text-sm text-gray-600">
        <div className="flex items-center gap-1 bg-gray-50 px-2 py-1 rounded">
          <MapPinIcon className="w-3.5 h-3.5 text-gray-400" />
          {job.location}
        </div>
        <div className={`flex items-center gap-1 px-2 py-1 rounded border ${getSourceColor(job.source)}`}>
          <span className="text-xs font-semibold">{job.source}</span>
        </div>
        <div className={`flex items-center gap-1 px-2 py-1 rounded border ${job.isFresh ? 'bg-green-50 text-green-700 border-green-100 font-medium' : 'bg-gray-50 border-gray-100 text-gray-500'}`}>
          {job.isFresh ? <ClockIcon className="w-3.5 h-3.5 text-green-600" /> : <ClockIcon className="w-3.5 h-3.5 text-gray-400" />}
          {job.postedTime}
        </div>
        {job.salary && (
           <div className="flex items-center gap-1 bg-green-50 text-green-700 px-2 py-1 rounded border border-green-100">
             <span className="text-xs font-bold">{job.salary}</span>
           </div>
        )}
      </div>

      <p className="text-gray-600 text-sm mb-4 line-clamp-2 leading-relaxed">
        {job.description}
      </p>

      <div className="flex items-center justify-between mt-auto pt-4 border-t border-gray-100">
        <div className="flex items-center gap-3">
          <div className="flex gap-2">
            {tags.slice(0, 3).map(tag => (
              <span key={tag} className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">
                {tag}
              </span>
            ))}
          </div>
          
          <div className="hidden sm:flex items-center gap-1 text-[10px] font-medium text-gray-400 border-l border-gray-200 pl-3 ml-1">
            <span>Listed on JobNexus:</span>
            <span className="text-gray-600 font-semibold">{listedTime}</span>
          </div>
        </div>

        <a 
          href={applyUrl || undefined}
          target="_blank" 
          rel="noopener noreferrer"
          onClick={handleApplyClick}
          className={`group/btn flex items-center gap-1.5 text-sm font-bold transition-colors z-20 relative px-4 py-2 rounded-lg shadow-sm
            ${applyUrl 
              ? 'text-white bg-blue-600 hover:bg-blue-700 hover:shadow-md' 
              : 'text-gray-400 bg-gray-100 cursor-not-allowed'}
          `}
          aria-disabled={!applyUrl}
        >
          Apply
          <ExternalLinkIcon className="w-4 h-4" />
          
          {/* Tooltip showing full URL */}
          {applyUrl && (
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-max max-w-[250px] px-2 py-1 bg-gray-900 text-white text-[10px] rounded opacity-0 group-hover/btn:opacity-100 transition-opacity duration-200 pointer-events-none truncate shadow-lg border border-gray-700 hidden sm:block">
              {applyUrl}
              {/* Little triangle arrow */}
              <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-4 border-transparent border-t-gray-900"></div>
            </div>
          )}
        </a>
      </div>
    </div>
  );
};