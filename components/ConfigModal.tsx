import React, { useState, useEffect } from 'react';
import { AppConfig, Question } from '../types';
import { transformRawTextToQuestion } from '../services/geminiService';

interface ConfigModalProps {
  onStart: (config: AppConfig) => void;
}

const ROLES = [
  'Angular Frontend Engineer',
  'Full Stack Engineer',
  'Machine Learning Engineer',
  'AI Engineer',
  'Senior Python Backend Engineer'
];

const COMPANIES = [
  'Google', 'Meta', 'Amazon', 'Apple', 'Netflix',
  'Microsoft', 'Uber', 'Atlassian', 'Oracle', 'Nvidia'
];

const SYSTEM_DESIGN_TOPICS = [
  'Distributed Cache',
  'Rate Limiter',
  'URL Shortener',
  'Notification System',
  'Chat System (WhatsApp/Telegram)',
  'News Feed (Instagram/Twitter)',
  'Web Crawler',
  'Video Streaming (YouTube/Netflix)',
  'Ride Sharing (Uber/Lyft)',
  'Search Autocomplete',
  'Unique ID Generator',
  'Consistent Hashing'
];

const DSA_TOPICS = [
  'Arrays & Hashing',
  'Two Pointers',
  'Sliding Window',
  'Stack',
  'Binary Search',
  'Linked List',
  'Trees',
  'Heap / Priority Queue',
  'Backtracking',
  'Tries',
  'Graphs',
  'Advanced Graphs',
  '1-D DP',
  '2-D DP',
  'Greedy',
  'Bit Manipulation'
];

const ConfigModal: React.FC<ConfigModalProps> = ({ onStart }) => {
  const [role, setRole] = useState(ROLES[0]);
  const [company, setCompany] = useState('Google');
  const [roundType, setRoundType] = useState<'dsa' | 'system-design'>('dsa');
  const [selectedTopic, setSelectedTopic] = useState(DSA_TOPICS[0]);
  
  const [customTextQuestions, setCustomTextQuestions] = useState('');
  const [isTransformingInput, setIsTransformingInput] = useState(false);
  const [transformedPreview, setTransformedPreview] = useState<Question | null>(null);

  const [isLoading, setIsLoading] = useState(false);

  // Update topics when round type changes
  useEffect(() => {
    if (roundType === 'dsa') {
      setSelectedTopic(DSA_TOPICS[0]);
    } else {
      setSelectedTopic(SYSTEM_DESIGN_TOPICS[0]);
    }
  }, [roundType]);

  const handleTransformInput = async () => {
    if (!customTextQuestions.trim()) return;
    setIsTransformingInput(true);
    const q = await transformRawTextToQuestion(customTextQuestions, company);
    if (q) {
      q.type = roundType === 'dsa' ? 'coding' : 'system-design';
      setTransformedPreview(q);
    }
    setIsTransformingInput(false);
  };

  const handleStart = () => {
    setIsLoading(true);
    
    let finalCustomQuestions: Question[] | undefined = undefined;

    if (transformedPreview) {
      finalCustomQuestions = [transformedPreview];
    } else if (customTextQuestions.trim()) {
      // Fallback manual parsing if they didn't click transform
      finalCustomQuestions = [{
        id: 'custom-1',
        title: 'Custom Question',
        description: customTextQuestions,
        type: roundType === 'dsa' ? 'coding' : 'system-design',
        difficulty: 'Medium'
      }];
    }

    setTimeout(() => {
      onStart({
        targetRole: role,
        targetCompany: company,
        topic: selectedTopic,
        roundType,
        customQuestions: finalCustomQuestions
      });
    }, 500);
  };

  const currentTopics = (roundType === 'dsa' ? DSA_TOPICS : SYSTEM_DESIGN_TOPICS);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-2xl rounded-2xl shadow-2xl p-6 md:p-8 relative overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Decorative background glow */}
        <div className="absolute -top-20 -right-20 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none"></div>

        <h2 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400 mb-6 shrink-0">
          System Design Sensei
        </h2>
        
        <div className="space-y-6 overflow-y-auto pr-2 custom-scrollbar">
          
          {/* Round Type Toggle */}
          <div>
            <label className="block text-slate-400 text-sm font-medium mb-2">Interview Type</label>
            <div className="flex bg-slate-800 rounded-lg p-1 border border-slate-700">
              <button
                onClick={() => setRoundType('system-design')}
                className={`flex-1 py-3 text-sm font-bold rounded-md transition-all flex items-center justify-center space-x-2 ${
                  roundType === 'system-design' 
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' 
                    : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
                }`}
              >
                <span>📐</span>
                <span>System Design</span>
              </button>
              <button
                onClick={() => setRoundType('dsa')}
                className={`flex-1 py-3 text-sm font-bold rounded-md transition-all flex items-center justify-center space-x-2 ${
                  roundType === 'dsa' 
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/30' 
                    : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
                }`}
              >
                <span>💻</span>
                <span>DSA / LeetCode</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-slate-400 text-sm font-medium mb-2">Target Role</label>
              <select 
                value={role} 
                onChange={(e) => setRole(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white focus:ring-2 focus:ring-indigo-500 outline-none transition-shadow"
              >
                {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-slate-400 text-sm font-medium mb-2">Topic</label>
              <select
                value={selectedTopic}
                onChange={(e) => setSelectedTopic(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white focus:ring-2 focus:ring-indigo-500 outline-none"
              >
                {currentTopics.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-400 text-sm font-medium mb-2">Target Company</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
              {COMPANIES.map((c) => (
                <button
                  key={c}
                  onClick={() => setCompany(c)}
                  className={`px-2 py-2 rounded-lg text-xs font-semibold transition-all truncate ${
                    company === c 
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25' 
                      : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                  }`}
                  title={c}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800">
            <label className="block text-slate-400 text-xs font-medium mb-2 uppercase tracking-wide">Custom Question (Optional)</label>
            
            <div className="relative">
              <textarea 
                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-sm text-white focus:ring-1 focus:ring-indigo-500 outline-none h-24 resize-none pr-32"
                placeholder="Paste raw question text here..."
                value={customTextQuestions}
                onChange={(e) => {
                  setCustomTextQuestions(e.target.value);
                  setTransformedPreview(null);
                }}
              />
              <button
                onClick={handleTransformInput}
                disabled={!customTextQuestions.trim() || isTransformingInput}
                className="absolute right-2 bottom-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs px-3 py-1.5 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
              >
                {isTransformingInput ? <span className="animate-spin mr-1">↻</span> : '✨ '}
                Transform to {company}
              </button>
            </div>
            
            {transformedPreview && (
              <div className="mt-2 bg-slate-800/50 p-3 rounded-lg border border-green-500/30">
                <p className="text-xs text-green-400 font-bold mb-1">✓ Preview: {transformedPreview.title}</p>
                <p className="text-xs text-slate-400 line-clamp-2">{transformedPreview.description}</p>
              </div>
            )}
          </div>
        </div>

        <button
          onClick={handleStart}
          disabled={isLoading}
          className="w-full bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white font-bold py-3 px-6 rounded-xl transition-all transform hover:scale-[1.02] shadow-xl shadow-indigo-900/50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center mt-6 shrink-0"
        >
          {isLoading ? (
            <span className="animate-pulse">Initializing Environment...</span>
          ) : (
            "Start Interview Session"
          )}
        </button>
      </div>
    </div>
  );
};

export default ConfigModal;