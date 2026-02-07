
import React from 'react';
import Icon from './Icon';
import * as Icons from 'lucide-react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement> {
  label: string;
  icon?: keyof typeof Icons;
  error?: string;
  multiline?: boolean;
  options?: string[];
}

const Input: React.FC<InputProps> = ({ label, icon, error, multiline, options, className = "", ...props }) => {
  const baseClasses = `w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all bg-slate-800/40 text-white placeholder:text-slate-600 font-medium ${
    error ? 'border-red-500 bg-red-900/10' : 'border-slate-700/50 hover:border-slate-600'
  } ${icon ? 'pl-12' : ''}`;

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{label}</label>
      <div className="relative">
        {icon && (
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
            <Icon name={icon} size={18} />
          </div>
        )}
        
        {options ? (
          <select 
            className={`${baseClasses} appearance-none cursor-pointer pr-10`} 
            {...(props as React.SelectHTMLAttributes<HTMLSelectElement>)}
          >
            <option value="" className="bg-slate-900">Selecione uma opção...</option>
            {options.map(opt => (
              <option key={opt} value={opt} className="bg-slate-900">{opt}</option>
            ))}
          </select>
        ) : multiline ? (
          <textarea 
            className={`${baseClasses} min-h-[100px] resize-none py-4`} 
            {...(props as React.TextareaHTMLAttributes<HTMLTextAreaElement>)}
          />
        ) : (
          <input 
            className={baseClasses} 
            {...(props as React.InputHTMLAttributes<HTMLInputElement>)}
          />
        )}

        {options && (
          <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
            <Icon name="ChevronDown" size={16} />
          </div>
        )}
      </div>
      {error && <span className="text-[10px] text-red-400 font-black uppercase tracking-tighter mt-1">{error}</span>}
    </div>
  );
};

export default Input;
