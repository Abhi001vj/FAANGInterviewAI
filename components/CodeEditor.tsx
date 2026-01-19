import React from 'react';

interface CodeEditorProps {
  code: string;
  onChange: (code: string) => void;
  language?: string;
}

const CodeEditor: React.FC<CodeEditorProps> = ({ code, onChange }) => {
  return (
    <div className="h-full w-full bg-[#1e1e1e] flex flex-col font-mono text-sm">
      <div className="flex bg-[#252526] text-slate-400 px-4 py-2 text-xs border-b border-[#3e3e42]">
        <span>solution.py</span>
      </div>
      <div className="relative flex-1">
        <textarea
          value={code}
          onChange={(e) => onChange(e.target.value)}
          className="absolute inset-0 w-full h-full bg-transparent text-[#d4d4d4] p-4 resize-none outline-none font-mono leading-6"
          spellCheck={false}
          style={{ tabSize: 4 }}
        />
      </div>
    </div>
  );
};

export default CodeEditor;