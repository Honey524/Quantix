const Badge = ({
  children,
  variant = 'neutral', // 'neutral' | 'success' | 'warning' | 'error' | 'accent'
  className = '',
}) => {
  const baseStyle = 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border transition-colors';
  
  const variants = {
    neutral: 'bg-zinc-800 text-zinc-300 border-zinc-700',
    success: 'bg-emerald-950/30 text-emerald-400 border-emerald-900/40',
    warning: 'bg-amber-950/30 text-amber-400 border-amber-900/40',
    error: 'bg-red-950/30 text-red-400 border-red-900/40',
    accent: 'bg-violet-950/30 text-violet-400 border-violet-900/40',
  };

  return (
    <span className={`${baseStyle} ${variants[variant]} ${className}`}>
      {children}
    </span>
  );
};

export default Badge;
