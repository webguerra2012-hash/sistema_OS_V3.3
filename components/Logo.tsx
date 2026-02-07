
import React from 'react';

interface LogoProps {
  src: string;
  name: string;
  className?: string;
}

const Logo: React.FC<LogoProps> = ({ src, name, className = "h-12" }) => {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {src ? (
        <img src={src} alt={name} className="h-full object-contain" />
      ) : (
        <div className="h-full aspect-video bg-slate-200 flex items-center justify-center rounded text-slate-500 font-bold">
          LOGO
        </div>
      )}
      <span className="font-bold text-xl tracking-tight text-slate-800">{name}</span>
    </div>
  );
};

export default Logo;
