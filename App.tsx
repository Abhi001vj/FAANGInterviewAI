import React, { useState, useRef, useEffect } from 'react';
import { Question, Message, AppConfig } from './types';
import ConfigModal from './components/ConfigModal';
import Whiteboard, { WhiteboardHandle } from './components/Whiteboard';
import CodeEditor from './components/CodeEditor';
import { analyzeSubmission, generateQuestions, transformQuestionStyle } from './services/geminiService';

const INITIAL_CODE = `class Solution:
    def solve(self, input_data):
        # Write your code here
        pass`;

const App: React.FC = () => {
  // State
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [messages, setMessages] = useState<Message[]>([]);
  
  // Inputs
  const [code, setCode] = useState(INITIAL_CODE);
  const whiteboardRef = useRef<WhiteboardHandle>(null);

  // Analysis State
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  // Live Mode State
  const [isLiveMode, setIsLiveMode] = useState(false);
  const lastInteractionTime = useRef<number>(Date.now());
  const codeRef = useRef(code);

  useEffect(() => {
    codeRef.current = code;
    lastInteractionTime.current = Date.now();
  }, [code]);

  // Live Mode Auto-Analysis Logic
  useEffect(() => {
    if (!isLiveMode || !config || questions.length === 0) return;

    const interval = setInterval(async () => {
      const timeSinceInteraction = Date.now() - lastInteractionTime.current;
      // If user has stopped typing for at least 2 seconds, OR it's been 10 seconds since last check
      // For simplicity, we just check every 5s and if user hasn't typed in 1s, we analyze.
      
      if (timeSinceInteraction > 1500 && !isAnalyzing) {
        // Auto-Analyze
        const currentQ = questions[currentQuestionIndex];
        let dataToAnalyze = '';
        const mode = config.roundType === 'dsa' ? 'coding' : 'system-design';

        if (mode === 'coding') {
          dataToAnalyze = codeRef.current;
          if (dataToAnalyze === INITIAL_CODE) return; // Don't analyze empty boilerplate
        } else {
          if (whiteboardRef.current) {
            dataToAnalyze = whiteboardRef.current.getSnapshot();
          }
        }

        // Silent check
        const feedback = await analyzeSubmission(currentQ.description, mode, dataToAnalyze, config.targetCompany, 'auto');
        
        if (feedback !== "SILENT") {
          const aiMsg: Message = {
            role: 'model',
            text: feedback,
            timestamp: Date.now()
          };
          setMessages(prev => [...prev, aiMsg]);
          speak(feedback);
        }
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [isLiveMode, config, questions, currentQuestionIndex, isAnalyzing]);


  const handleConfigStart = async (newConfig: AppConfig) => {
    setConfig(newConfig);
    
    const roundName = newConfig.roundType === 'dsa' ? 'Coding' : 'System Design';
    setMessages([{
      role: 'model',
      text: `Hello. I see you're applying for the ${newConfig.targetRole} position at ${newConfig.targetCompany}. This will be a ${roundName} round. I'll be reviewing your work. Good luck.`,
      timestamp: Date.now()
    }]);

    if (newConfig.customQuestions && newConfig.customQuestions.length > 0) {
      setQuestions(newConfig.customQuestions);
    } else {
      try {
        const rawQs = await generateQuestions(newConfig.topic, newConfig.targetRole, newConfig.targetCompany, newConfig.roundType);
        const generatedQs = JSON.parse(rawQs);
        
        let validQs = generatedQs;
        if (!validQs || validQs.length === 0) {
           if (newConfig.roundType === 'dsa') {
              validQs = [{
                id: '1',
                title: 'Two Sum',
                description: 'Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.',
                type: 'coding',
                difficulty: 'Easy'
              }];
           } else {
              validQs = [{
                id: '1',
                title: `Design ${newConfig.topic}`,
                description: `Design a scalable system for ${newConfig.topic} at ${newConfig.targetCompany} scale. Focus on high availability.`,
                type: 'system-design',
                difficulty: 'Hard'
              }];
           }
        }
        setQuestions(validQs);
      } catch (e) {
        console.error("Error setting questions", e);
      }
    }
  };

  const handleAnalyze = async () => {
    if (!config || questions.length === 0) return;
    setIsAnalyzing(true);

    const currentQ = questions[currentQuestionIndex];
    const mode = config.roundType === 'dsa' ? 'coding' : 'system-design';
    
    let dataToAnalyze = '';
    if (mode === 'coding') {
      dataToAnalyze = code;
    } else {
      if (whiteboardRef.current) {
        dataToAnalyze = whiteboardRef.current.getSnapshot();
      }
    }

    setMessages(prev => [...prev, {
      role: 'user',
      text: mode === 'coding' ? 'Submitting code...' : 'Submitting design...',
      timestamp: Date.now()
    }]);

    const feedback = await analyzeSubmission(currentQ.description, mode, dataToAnalyze, config.targetCompany, 'manual');

    const aiMsg: Message = {
      role: 'model',
      text: feedback,
      timestamp: Date.now()
    };
    setMessages(prev => [...prev, aiMsg]);
    setIsAnalyzing(false);
    speak(feedback);
  };

  const speak = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices();
      const preferredVoice = voices.find(v => v.name.includes('Google US English')) || voices[0];
      if (preferredVoice) utterance.voice = preferredVoice;
      utterance.rate = 1.1;
      window.speechSynthesis.speak(utterance);
    }
  };

  const nextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setCode(INITIAL_CODE);
      setMessages([]); // Optional: Clear chat for new problem
    }
  };

  if (!config) {
    return <ConfigModal onStart={handleConfigStart} />;
  }

  const currentQ = questions[currentQuestionIndex];
  const isDSA = config.roundType === 'dsa';

  return (
    <div className="flex flex-col h-screen w-screen bg-slate-950 text-slate-200 font-sans overflow-hidden">
      
      {/* GLOBAL HEADER */}
      <div className="h-14 bg-slate-900 border-b border-slate-800 flex items-center justify-between px-6 shrink-0 z-20">
        <div className="flex items-center space-x-3">
          <span className="text-xl">
             {isDSA ? '💻' : '📐'}
          </span>
          <span className="font-bold text-slate-100 hidden md:block">
            {isDSA ? 'DSA Round' : 'System Design Round'}
          </span>
          <span className="px-2 py-0.5 rounded bg-slate-800 text-xs text-slate-400 border border-slate-700">
            {config.targetCompany}
          </span>
        </div>

        <div className="flex items-center space-x-6">
          {/* Live Mode Toggle */}
          <div className="flex items-center space-x-2 bg-slate-800 p-1.5 rounded-full border border-slate-700/50">
             <button 
                onClick={() => setIsLiveMode(!isLiveMode)}
                className={`px-3 py-1 rounded-full text-xs font-bold transition-all flex items-center space-x-1 ${
                  isLiveMode ? 'bg-red-500/10 text-red-400 ring-1 ring-red-500/50' : 'text-slate-500'
                }`}
             >
                <div className={`w-2 h-2 rounded-full ${isLiveMode ? 'bg-red-500 animate-pulse' : 'bg-slate-500'}`}></div>
                <span>LIVE MODE</span>
             </button>
          </div>

          <div className="h-6 w-px bg-slate-800"></div>

          <button
            onClick={handleAnalyze}
            disabled={isAnalyzing}
            className={`flex items-center space-x-2 px-4 py-1.5 rounded-lg text-sm font-bold transition-all ${
              isAnalyzing 
                ? 'bg-slate-800 text-slate-400 cursor-wait' 
                : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20'
            }`}
          >
            {isAnalyzing ? (
              <span className="flex items-center"><span className="animate-spin mr-2">⟳</span> Analyzing...</span>
            ) : (
              <span>Run Analysis ▶</span>
            )}
          </button>
        </div>
      </div>

      {/* MAIN LAYOUT CONTAINER */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* LEFT COLUMN: Problem Description (Common to both, but different styling/width) */}
        {isDSA && (
           <div className="w-[30%] flex flex-col border-r border-slate-800 bg-slate-900/30">
              <div className="p-6 overflow-y-auto custom-scrollbar">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold text-white">{currentQ?.title}</h2>
                  <span className={`px-2 py-1 rounded text-xs font-mono ${currentQ?.difficulty === 'Easy' ? 'bg-green-500/10 text-green-400' : currentQ?.difficulty === 'Medium' ? 'bg-yellow-500/10 text-yellow-400' : 'bg-red-500/10 text-red-400'}`}>
                    {currentQ?.difficulty}
                  </span>
                </div>
                <div className="prose prose-invert prose-sm max-w-none text-slate-300">
                  <p className="whitespace-pre-wrap">{currentQ?.description}</p>
                </div>
              </div>
              
              <div className="mt-auto p-4 border-t border-slate-800 bg-slate-900/50">
                 {currentQuestionIndex < questions.length - 1 && (
                   <button onClick={nextQuestion} className="text-sm text-indigo-400 hover:text-indigo-300 flex items-center">
                     Next Problem →
                   </button>
                 )}
              </div>
           </div>
        )}

        {/* CENTER/MAIN COLUMN: Editor or Whiteboard */}
        <div className={`flex-1 relative flex flex-col ${isDSA ? 'border-r border-slate-800' : ''}`}>
           {/* If System Design, Problem Header is overlay or top bar */}
           {!isDSA && (
             <div className="absolute top-4 left-4 right-4 z-10 pointer-events-none">
                <div className="bg-slate-900/90 backdrop-blur border border-slate-700 rounded-lg p-4 shadow-xl pointer-events-auto max-w-2xl">
                   <h2 className="font-bold text-lg mb-1">{currentQ?.title}</h2>
                   <p className="text-sm text-slate-400 line-clamp-3 hover:line-clamp-none transition-all cursor-help">{currentQ?.description}</p>
                   {currentQuestionIndex < questions.length - 1 && (
                     <button onClick={nextQuestion} className="text-xs text-indigo-400 mt-2 block">Next Problem →</button>
                   )}
                </div>
             </div>
           )}

           <div className="flex-1 bg-slate-950">
              {isDSA ? (
                <CodeEditor code={code} onChange={setCode} />
              ) : (
                <Whiteboard ref={whiteboardRef} onCapture={() => {}} />
              )}
           </div>
        </div>

        {/* RIGHT COLUMN: AI Chat */}
        <div className="w-[30%] bg-[#0d1117] flex flex-col border-l border-slate-800">
           <div className="h-12 bg-slate-900/50 border-b border-slate-800 flex items-center px-4">
              <span className="text-lg mr-2">🤖</span>
              <span className="text-sm font-bold text-slate-200">AI Interviewer</span>
              {isLiveMode && <span className="ml-auto text-[10px] text-red-400 font-mono animate-pulse">● LIVE LISTENING</span>}
           </div>

           <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
              {messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                   <div className={`max-w-[90%] rounded-2xl p-3 text-sm leading-relaxed ${
                     msg.role === 'user' 
                       ? 'bg-slate-800 text-slate-300 rounded-br-none' 
                       : 'bg-indigo-900/20 border border-indigo-500/20 text-indigo-100 rounded-bl-none shadow-sm'
                   }`}>
                      {msg.text}
                   </div>
                </div>
              ))}
              <div style={{ float:"left", clear: "both" }}></div>
           </div>
        </div>

      </div>
    </div>
  );
};

export default App;