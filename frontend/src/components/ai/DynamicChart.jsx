import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { FiTrendingUp, FiPieChart, FiBarChart2, FiActivity } from 'react-icons/fi';

const DynamicChart = ({ title, type, data = [] }) => {

  // Clean and parse data
  const chartData = useMemo(() => {
    return data
      .map(item => {
        let val = item.value;
        if (typeof val === 'string') {
          // Extract first numerical value from string if possible
          const match = val.replace(/,/g, '').match(/[-+]?[0-9]*\.?[0-9]+/);
          val = match ? parseFloat(match[0]) : 0;
        }
        return { label: item.label || 'Unknown', value: Number(val) || 0 };
      })
      .filter(item => !isNaN(item.value));
  }, [data]);

  if (chartData.length === 0) return null;

  const maxVal = Math.max(...chartData.map(d => Math.abs(d.value)));
  const minVal = Math.min(...chartData.map(d => d.value));
  const absMax = Math.max(maxVal, Math.abs(minVal));
  
  // Dimensions
  const width = 600;
  const height = 300;
  const padding = { top: 40, right: 20, bottom: 60, left: 60 };
  const graphWidth = width - padding.left - padding.right;
  const graphHeight = height - padding.top - padding.bottom;

  const getIcon = () => {
    switch (type) {
      case 'pie': return <FiPieChart className="w-4 h-4 text-violet-400" />;
      case 'line': return <FiTrendingUp className="w-4 h-4 text-emerald-400" />;
      case 'radar': return <FiActivity className="w-4 h-4 text-amber-400" />;
      default: return <FiBarChart2 className="w-4 h-4 text-blue-400" />;
    }
  };

  const renderBarChart = () => {
    const barWidth = Math.min(graphWidth / chartData.length * 0.6, 60);
    const spacing = graphWidth / chartData.length;

    return (
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto drop-shadow-xl">
        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map(pct => {
          const y = padding.top + graphHeight * (1 - pct);
          return (
            <g key={`grid-${pct}`}>
              <line x1={padding.left} y1={y} x2={width - padding.right} y2={y} stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
              <text x={padding.left - 10} y={y + 4} fill="#71717a" fontSize="10" textAnchor="end">
                {Math.round((pct * absMax * (minVal < 0 ? 2 : 1)) + (minVal < 0 ? -absMax : 0))}
              </text>
            </g>
          );
        })}
        {/* Bars */}
        {chartData.map((d, i) => {
          const x = padding.left + (i * spacing) + (spacing - barWidth) / 2;
          const range = minVal < 0 ? absMax * 2 : absMax;
          const zeroY = minVal < 0 ? padding.top + graphHeight / 2 : padding.top + graphHeight;
          const h = (Math.abs(d.value) / (range || 1)) * graphHeight;
          const y = d.value >= 0 ? zeroY - h : zeroY;

          return (
            <g key={`bar-${i}`}>
              <motion.rect
                initial={{ height: 0, y: zeroY }}
                animate={{ height: h, y: y }}
                transition={{ duration: 0.8, delay: i * 0.1, type: "spring", bounce: 0.4 }}
                x={x}
                width={barWidth}
                fill="url(#barGradient)"
                rx="4"
              />
              <text x={x + barWidth / 2} y={padding.top + graphHeight + 20} fill="#a1a1aa" fontSize="10" textAnchor="middle" className="font-mono">
                {d.label.substring(0, 10)}{d.label.length > 10 ? '..' : ''}
              </text>
              <text x={x + barWidth / 2} y={y - 8} fill="#e4e4e7" fontSize="11" textAnchor="middle" className="font-semibold">
                {d.value}
              </text>
            </g>
          );
        })}
        <defs>
          <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="#6366f1" />
          </linearGradient>
        </defs>
      </svg>
    );
  };

  const renderLineChart = () => {
    const spacing = graphWidth / Math.max(chartData.length - 1, 1);
    
    const points = chartData.map((d, i) => {
      const x = padding.left + i * spacing;
      const y = padding.top + graphHeight - ((d.value - minVal) / (absMax - minVal || 1)) * graphHeight;
      return `${x},${y}`;
    }).join(' ');

    const linePath = `M ${points.split(' ').join(' L ')}`;
    const areaPath = `${linePath} L ${padding.left + graphWidth},${padding.top + graphHeight} L ${padding.left},${padding.top + graphHeight} Z`;

    return (
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto drop-shadow-xl">
        {/* Grid lines */}
        {[0, 0.5, 1].map(pct => {
          const y = padding.top + graphHeight * (1 - pct);
          const val = minVal + pct * (absMax - minVal);
          return (
            <g key={`grid-${pct}`}>
              <line x1={padding.left} y1={y} x2={width - padding.right} y2={y} stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
              <text x={padding.left - 10} y={y + 4} fill="#71717a" fontSize="10" textAnchor="end">
                {Math.round(val)}
              </text>
            </g>
          );
        })}
        <defs>
          <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(52, 211, 153, 0.3)" />
            <stop offset="100%" stopColor="rgba(52, 211, 153, 0)" />
          </linearGradient>
        </defs>
        <motion.path
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 0.2 }}
          d={areaPath}
          fill="url(#areaGradient)"
        />
        <motion.path
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.5, ease: "easeInOut" }}
          d={linePath}
          fill="none"
          stroke="#34d399"
          strokeWidth="3"
        />
        {chartData.map((d, i) => {
          const x = padding.left + i * spacing;
          const y = padding.top + graphHeight - ((d.value - minVal) / (absMax - minVal || 1)) * graphHeight;
          return (
            <g key={`point-${i}`}>
              <motion.circle
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.5, delay: 1 + i * 0.1 }}
                cx={x}
                cy={y}
                r="4"
                fill="#10b981"
                stroke="#09090b"
                strokeWidth="2"
              />
              <text x={x} y={padding.top + graphHeight + 20} fill="#a1a1aa" fontSize="10" textAnchor="middle" className="font-mono">
                {d.label.substring(0, 10)}
              </text>
              <text x={x} y={y - 12} fill="#e4e4e7" fontSize="11" textAnchor="middle" className="font-semibold">
                {d.value}
              </text>
            </g>
          );
        })}
      </svg>
    );
  };

  const renderPieChart = () => {
    let total = chartData.reduce((acc, d) => acc + Math.abs(d.value), 0);
    if (total === 0) total = 1;
    let currentAngle = -Math.PI / 2;
    const cx = width / 2;
    const cy = height / 2;
    const radius = Math.min(graphWidth, graphHeight) / 2;
    const colors = ['#8b5cf6', '#ec4899', '#3b82f6', '#10b981', '#f59e0b', '#ef4444'];

    return (
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto drop-shadow-xl">
        {chartData.map((d, i) => {
          const sliceAngle = (Math.abs(d.value) / total) * 2 * Math.PI;
          const x1 = cx + radius * Math.cos(currentAngle);
          const y1 = cy + radius * Math.sin(currentAngle);
          currentAngle += sliceAngle;
          const x2 = cx + radius * Math.cos(currentAngle);
          const y2 = cy + radius * Math.sin(currentAngle);
          const largeArcFlag = sliceAngle > Math.PI ? 1 : 0;
          
          // Path for the slice
          const dPath = [
            `M ${cx} ${cy}`,
            `L ${x1} ${y1}`,
            `A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2}`,
            'Z'
          ].join(' ');

          // Label positioning
          const labelAngle = currentAngle - sliceAngle / 2;
          const labelRadius = radius * 1.25;
          const lx = cx + labelRadius * Math.cos(labelAngle);
          const ly = cy + labelRadius * Math.sin(labelAngle);

          return (
            <g key={`pie-${i}`}>
              <motion.path
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.8, delay: i * 0.1, type: "spring" }}
                d={dPath}
                fill={colors[i % colors.length]}
                stroke="#09090b"
                strokeWidth="2"
                style={{ transformOrigin: `${cx}px ${cy}px` }}
              />
              <motion.text
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.8 + i * 0.1 }}
                x={lx}
                y={ly}
                fill="#e4e4e7"
                fontSize="11"
                textAnchor="middle"
                className="font-medium"
              >
                {d.label} ({d.value})
              </motion.text>
            </g>
          );
        })}
      </svg>
    );
  };

  return (
    <div className="bg-zinc-900/50 border border-zinc-800/80 rounded-xl p-6 mt-4 backdrop-blur-sm">
      <div className="flex items-center space-x-2 mb-6 border-b border-zinc-800/50 pb-3">
        {getIcon()}
        <h4 className="text-sm font-semibold text-zinc-100 tracking-wide font-mono">
          {title || "Analytical Visualization"}
        </h4>
      </div>
      <div className="flex items-center justify-center">
        {type === 'pie' ? renderPieChart() : type === 'line' ? renderLineChart() : renderBarChart()}
      </div>
    </div>
  );
};

export default DynamicChart;
