import Button from '../ui/Button';

const FloatingSectionCard = ({ section, onAnalyze }) => {
  if (!section) return null;

  return (
    <div className="relative">
      <div className="pointer-events-none absolute -inset-2 rounded-2xl bg-gradient-to-br from-violet-800/30 via-transparent to-emerald-800/20 blur-lg opacity-60" />
      <div className="relative bg-zinc-900 border border-zinc-800 rounded-2xl p-8 shadow-2xl transform transition-all duration-500 ease-out hover:scale-102">
        <div className="flex items-start justify-between gap-6">
          <div className="flex-1">
            <h3 className="text-2xl font-bold text-zinc-100 mb-2">{section.section}</h3>
            <p className="text-sm text-zinc-400 mb-4 max-w-2xl">
              {section.available ? `Pages: ${section.pages?.join(', ')}` : 'No pages available for this section.'}
            </p>

            <div className="mt-4 flex flex-wrap gap-3">
              <Button variant="primary" size="lg" onClick={() => onAnalyze(section.section)}>
                Analyze Section
              </Button>
              <Button variant="glass" size="lg" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
                Jump To Top
              </Button>
            </div>
          </div>

          <div className="w-48 flex-shrink-0">
            <div className="h-40 w-full rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center text-zinc-400">
              <span className="text-xs">Preview
                <br />Not available</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FloatingSectionCard;
