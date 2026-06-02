const Card = ({
  children,
  className = '',
  variant = 'default', // 'default' | 'glass' | 'outline' | 'interactive'
  onClick,
}) => {
  const baseStyle = 'rounded-xl p-5 border transition-all duration-300';
  
  const variants = {
    default: 'bg-zinc-900/40 border-zinc-800/80 text-zinc-100',
    glass: 'bg-zinc-900/60 backdrop-blur-md border-zinc-800/80 text-zinc-100 shadow-xl',
    outline: 'bg-transparent border-zinc-800 text-zinc-300',
    interactive: 'bg-zinc-900/30 border-zinc-800/60 hover:bg-zinc-900/60 hover:border-zinc-700/80 text-zinc-100 cursor-pointer hover:shadow-lg active:scale-[0.99]',
  };

  return (
    <div
      onClick={onClick}
      className={`${baseStyle} ${variants[variant]} ${className}`}
    >
      {children}
    </div>
  );
};

export default Card;
