import { FiBookOpen, FiArrowRight, FiCheckCircle, FiInfo } from 'react-icons/fi';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import { formatSectionTitle } from './sectionCardUtils';

const SectionCard = ({ sectionData, onAnalyze }) => {
  const { section, pages = [], available } = sectionData;
  const pageCount = pages.length;

  return (
    <Card variant="default" className="p-5 flex flex-col justify-between h-full bg-zinc-900/30 hover:bg-zinc-900/50 hover:border-zinc-800 transition-all border-zinc-900">
      
      {/* Title & Metadata */}
      <div>
        <div className="flex items-start justify-between">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-950 border border-zinc-900">
            <FiBookOpen className="h-4 w-4 text-violet-400" />
          </div>
          <Badge variant={available ? 'success' : 'neutral'}>
            {available ? 'INDEXED' : 'UNAVAILABLE'}
          </Badge>
        </div>

        <h4 className="text-sm font-semibold text-zinc-100 font-sans mt-4 line-clamp-2 min-h-[40px]">
          {formatSectionTitle(section)}
        </h4>

        {available ? (
          <div className="mt-3 flex items-center space-x-1.5 text-xs text-zinc-400 font-mono">
            <FiCheckCircle className="w-3.5 h-3.5 text-emerald-500" />
            <span>
              Pages: {pages[0]} - {pages[pages.length - 1]} ({pageCount} total)
            </span>
          </div>
        ) : (
          <div className="mt-3 flex items-center space-x-1.5 text-xs text-zinc-600 font-mono">
            <FiInfo className="w-3.5 h-3.5" />
            <span>Section not classified in this report</span>
          </div>
        )}
      </div>

      {/* Primary Action Button */}
      <div className="pt-4 border-t border-zinc-850 mt-4">
        <Button
          variant="glass"
          size="sm"
          disabled={!available}
          onClick={() => onAnalyze(section)}
          className="w-full text-xs font-mono tracking-wide"
          icon={FiArrowRight}
        >
          Generate Section Analysis
        </Button>
      </div>

    </Card>
  );
};

export default SectionCard;
