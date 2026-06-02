import { motion } from 'framer-motion';
import { FiTrendingUp, FiAlertOctagon, FiStar, FiFileText } from 'react-icons/fi';
import Card from '../ui/Card';
import DynamicChart from './DynamicChart';

const AIInsightBox = ({ analysisResult }) => {
  if (!analysisResult) return null;

  // Extract the actual analysis data from nested structures if present
  const data = analysisResult?.result?.analysis || analysisResult?.analysis || analysisResult || {};

  const {
    summary = '',
    strategic_findings = [],
    key_metrics = [],
    red_flags = [],
    chart_type = '',
    chart_title = '',
    chart_data = [],
    raw_response = ''
  } = data;

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.15 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } }
  };

  // Simple Markdown-style clean text parser for fallback raw responses
  const renderFormattedParagraphs = (text) => {
    if (!text || typeof text !== 'string') return null;
    return text.split('\n\n').map((p, idx) => {
      if (p.startsWith('###')) {
        return <h4 key={idx} className="text-sm font-bold text-zinc-200 mt-4 mb-2 font-mono">{p.replace('###', '').trim()}</h4>;
      }
      return (
        <p key={idx} className="text-zinc-300 text-sm leading-relaxed mb-3">
          {p}
        </p>
      );
    });
  };

  return (
    <motion.div 
      className="space-y-6"
      variants={containerVariants}
      initial="hidden"
      animate="show"
      key={JSON.stringify(data)} // Force re-animation on data change
    >
      {/* Overview/Summary Panel */}
      {summary && (
        <motion.div variants={itemVariants}>
          <Card variant="glass" className="p-6 border-l-4 border-l-violet-500">
            <div className="flex items-center space-x-2.5 mb-3">
              <FiFileText className="w-5 h-5 text-violet-400" />
              <h4 className="text-sm font-semibold uppercase tracking-wider font-mono text-zinc-200">
                Executive AI Summary
              </h4>
            </div>
            <div className="text-zinc-300 text-sm leading-relaxed">
              {summary}
            </div>
          </Card>
        </motion.div>
      )}

      {/* Dynamic Visualisation Chart */}
      {chart_data && chart_data.length > 0 && (
        <motion.div variants={itemVariants}>
          <DynamicChart 
            type={chart_type || 'bar'} 
            title={chart_title || 'AI Quantitative Analysis'} 
            data={chart_data} 
          />
        </motion.div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Strategic Observations */}
        {strategic_findings && strategic_findings.length > 0 && (
          <motion.div variants={itemVariants} className="h-full">
            <Card variant="default" className="p-6 border-t border-zinc-800 h-full">
              <div className="flex items-center space-x-2.5 mb-4">
                <FiStar className="w-5 h-5 text-amber-400" />
                <h4 className="text-sm font-semibold uppercase tracking-wider font-mono text-zinc-100">
                  Strategic Findings & Developments
                </h4>
              </div>
              <ul className="space-y-3.5">
                {strategic_findings.map((item, idx) => (
                  <li key={idx} className="flex items-start text-sm text-zinc-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400/80 mt-2 mr-3 flex-shrink-0 shadow-[0_0_8px_rgba(251,191,36,0.5)]" />
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </motion.div>
        )}

        {/* Key Findings / Financial Performance */}
        {key_metrics && key_metrics.length > 0 && (
          <motion.div variants={itemVariants} className="h-full">
            <Card variant="default" className="p-6 border-t border-zinc-800 h-full">
              <div className="flex items-center space-x-2.5 mb-4">
                <FiTrendingUp className="w-5 h-5 text-emerald-400" />
                <h4 className="text-sm font-semibold uppercase tracking-wider font-mono text-zinc-100">
                  Key Metrics & Performance
                </h4>
              </div>
              <ul className="space-y-3.5">
                {key_metrics.map((item, idx) => (
                  <li key={idx} className="flex items-start text-sm text-zinc-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-2 mr-3 flex-shrink-0 shadow-[0_0_8px_rgba(52,211,153,0.5)]" />
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </motion.div>
        )}
      </div>

      {/* Risk Assessments & Red Flags */}
      {red_flags && red_flags.length > 0 && (
        <motion.div variants={itemVariants}>
          <Card variant="default" className="p-6 border-l-4 border-l-rose-500/80 bg-rose-950/5">
            <div className="flex items-center space-x-2.5 mb-4">
              <FiAlertOctagon className="w-5 h-5 text-rose-400 animate-pulse" />
              <h4 className="text-sm font-semibold uppercase tracking-wider font-mono text-zinc-100">
                Risk Assessments & Material Red Flags
              </h4>
            </div>
            <ul className="space-y-3.5">
              {red_flags.map((item, idx) => (
                <li key={idx} className="flex items-start text-sm text-zinc-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mt-2 mr-3 flex-shrink-0 shadow-[0_0_8px_rgba(244,63,94,0.6)]" />
                  <span className="leading-relaxed font-sans">{item}</span>
                </li>
              ))}
            </ul>
          </Card>
        </motion.div>
      )}

      {/* Fallback to raw response if parsing failed entirely */}
      {!summary && !strategic_findings.length && !key_metrics.length && !red_flags.length && raw_response && (
        <motion.div variants={itemVariants}>
          <Card variant="default" className="p-6">
            <div className="flex items-center space-x-2.5 mb-4 border-b border-zinc-800 pb-2">
              <FiFileText className="w-5 h-5 text-violet-400" />
              <h4 className="text-sm font-semibold uppercase tracking-wider font-mono text-zinc-100">
                Gemini Comprehensive Intelligence Analysis
              </h4>
            </div>
            <div className="prose-custom whitespace-pre-wrap">
              {renderFormattedParagraphs(raw_response)}
            </div>
          </Card>
        </motion.div>
      )}
    </motion.div>
  );
};

export default AIInsightBox;
