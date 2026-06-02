import { useState } from 'react';
import { 
  FiTrendingUp, 
  FiTrendingDown, 
  FiBriefcase, 
  FiDollarSign, 
  FiFileText, 
  FiGrid, 
  FiActivity,
} from 'react-icons/fi';
import Card from '../ui/Card';
import Badge from '../ui/Badge';

const StatBlock = ({ label, value }) => (
  <div className="bg-zinc-900/40 border border-zinc-900 hover:border-zinc-800/80 rounded-xl p-4 flex flex-col justify-between min-h-[74px] transition-all">
    <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider block mb-1.5">
      {label}
    </span>
    <span className="text-sm font-semibold text-zinc-200 font-sans tracking-tight leading-none">
      {value}
    </span>
  </div>
);

const StockMetricCard = ({ stockData }) => {
  const [activeTab, setActiveTab] = useState('fundamentals'); 

  if (!stockData) return null;

  const funds = stockData.fundamentals || {};
  const isPositive = stockData.change >= 0;

  // Formatting helpers
  const formatVal = (val, type = 'number') => {
    if (val === null || val === undefined) return 'N/A';
    if (type === 'percent') {
      return `${val > 0 ? '+' : ''}${Number(val).toFixed(2)}%`;
    }
    if (type === 'currency') {
      return `₹${Number(val).toLocaleString('en-IN')}`;
    }
    return Number(val).toLocaleString('en-IN');
  };

  const renderTabsHeader = () => {
    const tabsList = [
      { id: 'basic', name: 'Basic Info', icon: FiBriefcase },
      { id: 'price', name: 'Price Info', icon: FiDollarSign },
      { id: 'market', name: 'Market Stats', icon: FiGrid },
      { id: 'fundamentals', name: 'Fundamentals', icon: FiActivity },
      { id: 'statements', name: 'Statements', icon: FiFileText },
    ];

    return (
      <div className="flex border-b border-zinc-900 overflow-x-auto scrollbar-none mb-6">
        {tabsList.map((t) => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`flex items-center space-x-2 py-3 px-4 text-xs font-mono tracking-wider uppercase transition-colors relative border-b-2 focus:outline-none ${
                isActive 
                  ? 'text-violet-400 border-violet-500 font-bold' 
                  : 'text-zinc-500 border-transparent hover:text-zinc-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.name}</span>
            </button>
          );
        })}
      </div>
    );
  };

  // Price Graph SVG Helper
  const renderHistoryGraph = () => {
    const history = stockData.history || [];
    if (history.length === 0) return null;

    const prices = history.map(h => h.price);
    const maxPrice = Math.max(...prices);
    const minPrice = Math.min(...prices);
    const range = maxPrice - minPrice || 1;

    const width = 500;
    const height = 120;
    const padding = 10;

    const points = history.map((item, idx) => {
      const x = padding + (idx / (history.length - 1)) * (width - 2 * padding);
      const y = padding + (1 - (item.price - minPrice) / range) * (height - 2 * padding);
      return `${x},${y}`;
    }).join(' ');

    const fillPoints = `${padding},${height - padding} ` + points + ` ${width - padding},${height - padding}`;

    return (
      <div className="w-full bg-zinc-950 border border-zinc-900 rounded-xl p-4 mt-4">
        <div className="flex justify-between items-center mb-3">
          <span className="text-[9px] font-mono text-zinc-500 uppercase tracking-wider">
            6-Month Historical Valuation Trend
          </span>
          <span className="text-[9px] font-mono text-zinc-400">
            Min: ₹{minPrice.toFixed(1)} • Max: ₹{maxPrice.toFixed(1)}
          </span>
        </div>
        <div className="relative">
          <svg className="w-full h-24 overflow-visible" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
            <defs>
              <linearGradient id="metricChartGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={isPositive ? '#10b981' : '#f43f5e'} stopOpacity="0.12" />
                <stop offset="100%" stopColor={isPositive ? '#10b981' : '#f43f5e'} stopOpacity="0" />
              </linearGradient>
            </defs>
            <polygon points={fillPoints} fill="url(#metricChartGrad)" />
            <polyline
              fill="none"
              stroke={isPositive ? '#10b981' : '#ef4444'}
              strokeWidth="2"
              points={points}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <div className="flex justify-between text-[9px] font-mono text-zinc-600 mt-2 px-1">
          <span>{history[0]?.date}</span>
          <span>{history[Math.floor(history.length / 2)]?.date}</span>
          <span>{history[history.length - 1]?.date}</span>
        </div>
      </div>
    );
  };

  // SVG Circular Gauge Chart
  const renderMarginGauge = (label, pctVal) => {
    const value = parseFloat(pctVal) || 0;
    const radius = 24;
    const circ = 2 * Math.PI * radius;
    const strokeDash = circ - (Math.min(100, Math.max(0, Math.abs(value))) / 100) * circ;

    return (
      <div className="flex items-center space-x-3.5 bg-zinc-950/40 border border-zinc-900 rounded-xl p-3.5 flex-1 min-w-[140px]">
        <div className="relative w-12 h-12 flex-shrink-0 flex items-center justify-center">
          <svg className="w-full h-full transform -rotate-90">
            <circle cx="24" cy="24" r={radius} className="stroke-zinc-900 fill-none" strokeWidth="3.5" />
            <circle 
              cx="24" 
              cy="24" 
              r={radius} 
              className="stroke-violet-400 fill-none transition-all duration-700" 
              strokeWidth="3.5" 
              strokeDasharray={circ}
              strokeDashoffset={strokeDash}
              strokeLinecap="round"
            />
          </svg>
          <span className="absolute text-[9px] font-mono text-zinc-300 font-bold">{value}%</span>
        </div>
        <div className="truncate">
          <span className="text-[9px] font-mono text-zinc-500 uppercase tracking-wider block leading-none">{label}</span>
          <span className="text-[10px] text-zinc-400 mt-1 block truncate">Operating efficiency</span>
        </div>
      </div>
    );
  };

  // SVG double bar chart for Revenues & Income
  const renderRevenueIncomeChart = () => {
    const revenueData = stockData.revenue || [];
    const growthData = stockData.growth || [];
    if (revenueData.length === 0) return null;

    const maxRev = Math.max(...revenueData.map(r => r.revenue)) || 1;

    return (
      <div className="w-full bg-zinc-950 border border-zinc-900 rounded-xl p-4 mt-6">
        <div className="flex justify-between items-center mb-4">
          <span className="text-[9px] font-mono text-zinc-500 uppercase tracking-wider">
            Multi-Year Income Statement Overview (₹ Cr)
          </span>
        </div>
        <div className="flex items-end justify-between px-4 h-24">
          {revenueData.map((rev, idx) => {
            const growthVal = growthData[idx]?.value || 0;
            const barHeight = (rev.revenue / maxRev) * 80;
            const incomeHeight = (Math.max(0, growthVal) / maxRev) * 80;

            return (
              <div key={idx} className="flex flex-col items-center flex-1 space-y-2 group">
                <div className="flex space-x-1.5 items-end h-16 w-full justify-center">
                  {/* Revenue Bar */}
                  <div 
                    className="w-3.5 bg-violet-500/80 hover:bg-violet-400 rounded-t border-t border-violet-400/40 transition-all cursor-help"
                    style={{ height: `${barHeight}%`, minHeight: '4px' }}
                    title={`Revenue: ₹${rev.revenue} Cr`}
                  />
                  {/* Income Bar */}
                  <div 
                    className="w-3.5 bg-emerald-500/85 hover:bg-emerald-450 rounded-t border-t border-emerald-450/40 transition-all cursor-help"
                    style={{ height: `${incomeHeight}%`, minHeight: '2px' }}
                    title={`Net Income: ₹${growthVal} Cr`}
                  />
                </div>
                <span className="text-[9px] font-mono text-zinc-500">FY{rev.month}</span>
              </div>
            );
          })}
        </div>
        <div className="flex justify-center space-x-4 text-[9px] font-mono text-zinc-600 mt-3 pt-2.5 border-t border-zinc-900">
          <span className="flex items-center"><span className="w-2 h-2 bg-violet-500 rounded mr-1.5" />Operating Revenue</span>
          <span className="flex items-center"><span className="w-2 h-2 bg-emerald-500 rounded mr-1.5" />Net Income</span>
        </div>
      </div>
    );
  };

  return (
    <Card variant="glass" className="p-6">
      
      {/* Header with price and ticker */}
      <div className="flex justify-between items-start border-b border-zinc-900/60 pb-4 mb-4">
        <div>
          <div className="flex items-center space-x-2">
            <h3 className="text-lg font-bold text-zinc-100 font-sans tracking-tight">
              {stockData.company_name}
            </h3>
            <Badge variant="accent">{stockData.ticker}</Badge>
          </div>
          <p className="text-xs text-zinc-500 font-mono mt-0.5 uppercase">
            {stockData.exchange} • ANALYTICAL OVERVIEW BOARD
          </p>
        </div>

        <div className="text-right">
          <span className="text-lg font-bold font-sans text-zinc-100 block">
            ₹{stockData.price?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </span>
          <div className="flex items-center justify-end space-x-1.5 mt-0.5">
            {isPositive ? (
              <FiTrendingUp className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <FiTrendingDown className="w-3.5 h-3.5 text-rose-400" />
            )}
            <span className={`text-xs font-mono font-bold ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
              {isPositive ? '+' : ''}{stockData.percent_change}%
            </span>
          </div>
        </div>
      </div>

      {/* Tabs list */}
      {renderTabsHeader()}

      {/* Tab Contents */}
      <div className="min-h-[280px]">
        
        {/* Basic Info Tab */}
        {activeTab === 'basic' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <StatBlock label="Corporate Name" value={stockData.company_name} />
            <StatBlock label="Exchange Ticker" value={stockData.ticker} />
            <StatBlock label="Exchange Trading" value={stockData.exchange} />
            <StatBlock label="Market Segment" value={stockData.symbol_info || 'Energy & Materials'} />
            <StatBlock label="Industry Class" value="Oil & Gas Refining & Marketing" />
            <StatBlock label="Operating Currency" value="INR" />
          </div>
        )}

        {/* Price Info Tab */}
        {activeTab === 'price' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              <StatBlock label="Current Market Price" value={formatVal(stockData.price, 'currency')} />
              <StatBlock label="Net Daily Change" value={`${isPositive ? '+' : ''}${stockData.change}`} />
              <StatBlock label="Daily Price Return" value={formatVal(stockData.percent_change, 'percent')} />
            </div>
            {renderHistoryGraph()}
          </div>
        )}

        {/* Market Stats Tab */}
        {activeTab === 'market' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <StatBlock label="P/E Ratio" value={stockData.pe_ratio} />
            <StatBlock label="Sector P/E" value={funds.sector_pe || '18.72'} />
            <StatBlock label="Face Value" value={`₹${funds.face_value || '10'}`} />
            <StatBlock label="Market Cap" value={stockData.market_cap || '18,22,832.97 Cr'} />
            <StatBlock label="Free-Float Market Cap" value={funds.free_float_market_cap || '9,07,670.02 Cr'} />
            <StatBlock label="Daily Traded Value" value={funds.daily_traded_value || '798.20 Cr'} />
            <StatBlock label="Daily Traded Volume" value={funds.daily_traded_volume || '59.92 Lakh shares'} />
            <StatBlock label="Delivery Percentage" value={funds.delivery_percent ? `${funds.delivery_percent}%` : '53.05%'} />
            <StatBlock label="Annual Volatility" value={funds.annual_volatility ? `${funds.annual_volatility}%` : '26.75%'} />
          </div>
        )}

        {/* Fundamentals Tab */}
        {activeTab === 'fundamentals' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              <StatBlock label="Exchange" value={funds.exchange || 'NSI'} />
              <StatBlock label="Currency" value={funds.currency || 'INR'} />
              <StatBlock label="Shares Outstanding" value={formatVal(funds.shares_outstanding)} />
              <StatBlock label="Market Cap (Yahoo)" value={formatVal(funds.market_cap_yf)} />
              <StatBlock label="50D Average" value={formatVal(funds.fifty_day_avg)} />
              <StatBlock label="200D Average" value={formatVal(funds.two_hundred_day_avg)} />
              <StatBlock label="1Y Price Return" value={formatVal(funds.year_change, 'percent')} />
              <StatBlock label="Book Value" value={formatVal(funds.book_value)} />
              <StatBlock label="Price to Book" value={funds.price_to_book || '2.02'} />
              <StatBlock label="Trailing EPS" value={funds.trailing_eps || '59.65'} />
              <StatBlock label="Forward EPS" value={funds.forward_eps || '71.87'} />
              <StatBlock label="Debt to Equity" value={funds.debt_to_equity ? `${funds.debt_to_equity}%` : '36.65%'} />
            </div>

            {/* Growth & Margins Section */}
            <div className="space-y-4 pt-5 border-t border-zinc-900">
              <h4 className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
                Operating Gauges & Ratios
              </h4>
              <div className="flex flex-wrap gap-4">
                {renderMarginGauge("Gross Margin", funds.gross_margin || "34.86")}
                {renderMarginGauge("Operating Margin", funds.operating_margin || "9.98")}
                {renderMarginGauge("Profit Margin", funds.profit_margin || "7.64")}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
                <StatBlock label="Revenue Growth" value={formatVal(funds.revenue_growth, 'percent')} />
                <StatBlock label="Earnings Growth" value={formatVal(funds.earnings_growth, 'percent')} />
              </div>
            </div>
          </div>
        )}

        {/* Statements Tab */}
        {activeTab === 'statements' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              <StatBlock label="Total Revenue" value={formatVal(funds.total_revenue)} />
              <StatBlock label="EBITDA" value={formatVal(funds.ebitda)} />
              <StatBlock label="Net Income" value={formatVal(funds.net_income)} />
              <StatBlock label="Enterprise Value" value={formatVal(funds.enterprise_value)} />
              <StatBlock label="EV/EBITDA" value={funds.ev_to_ebitda || '11.88'} />
              <StatBlock label="EV/Revenue" value={funds.ev_to_revenue || '2.01'} />
            </div>

            {/* Chart Injected */}
            {renderRevenueIncomeChart()}

            {/* Dividends Section */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-5 border-t border-zinc-900">
              <div className="md:col-span-1 space-y-4">
                <h4 className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
                  Dividend Summaries
                </h4>
                <div className="space-y-3">
                  <div className="flex justify-between items-center text-xs bg-zinc-950/40 p-3 border border-zinc-900 rounded-lg">
                    <span className="text-zinc-500 font-mono">DIVIDEND RATE</span>
                    <span className="text-zinc-200 font-semibold font-mono">
                      {funds.dividend_rate || '5.50'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs bg-zinc-950/40 p-3 border border-zinc-900 rounded-lg">
                    <span className="text-zinc-500 font-mono">DIVIDEND YIELD</span>
                    <span className="text-zinc-200 font-semibold font-mono">
                      {funds.dividend_yield ? `${funds.dividend_yield}%` : '0.42%'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs bg-zinc-950/40 p-3 border border-zinc-900 rounded-lg">
                    <span className="text-zinc-500 font-mono">PAYOUT RATIO</span>
                    <span className="text-zinc-200 font-semibold font-mono">
                      {funds.payout_ratio ? `${funds.payout_ratio}%` : '9.21%'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Recent Dividends list table */}
              <div className="md:col-span-2 space-y-3">
                <h4 className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
                  Recent Dividend Declarations
                </h4>
                <div className="bg-zinc-950/40 border border-zinc-900 rounded-xl overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-zinc-900/60 bg-zinc-950/80">
                        <th className="p-3 text-[10px] font-mono text-zinc-500 uppercase">Declaration Date</th>
                        <th className="p-3 text-[10px] font-mono text-zinc-500 uppercase text-right">Dividend (INR)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-900/40">
                      {funds.recent_dividends ? funds.recent_dividends.map((div, idx) => (
                        <tr key={idx} className="hover:bg-zinc-900/10">
                          <td className="p-3 text-xs text-zinc-300 font-mono">{div.date}</td>
                          <td className="p-3 text-xs text-zinc-300 font-mono text-right font-semibold">{div.dividend.toFixed(2)}</td>
                        </tr>
                      )) : (
                        <tr className="hover:bg-zinc-900/10">
                          <td className="p-3 text-xs text-zinc-300 font-mono">14-Aug-2025</td>
                          <td className="p-3 text-xs text-zinc-300 font-mono text-right font-semibold">5.50</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

          </div>
        )}

      </div>

    </Card>
  );
};

export default StockMetricCard;
