import React, { useEffect, useMemo, useState } from 'react';
import { FiArrowUpRight, FiExternalLink, FiLink2, FiTrendingDown, FiTrendingUp } from 'react-icons/fi';
import { getStockData } from '../../api/systemApi';
import { useWorkspace } from '../../context/WorkspaceContext';
import Card from '../../components/ui/Card';

const formatCell = (value) => {
  if (value === null || value === undefined || value === '') return 'N/A';
  if (typeof value === 'number') return value.toLocaleString('en-IN');
  return value;
};

const SummaryMetric = ({ label, value }) => (
  <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 px-4 py-3">
    <p className="text-[11px] uppercase tracking-[0.2em] text-zinc-500">{label}</p>
    <p className="mt-2 text-xl font-semibold text-zinc-100">{value || 'N/A'}</p>
  </div>
);

const TableSection = ({ id, heading, description, table }) => {
  if (!table || !table.periods?.length || !table.rows?.length) return null;

  return (
    <section id={id} className="scroll-mt-28">
      <Card variant="glass" className="overflow-hidden border border-zinc-800/80 bg-zinc-900/40 p-0">
        <div className="border-b border-zinc-800 px-6 py-5">
          <h3 className="text-3xl font-semibold text-zinc-100">{heading}</h3>
          {description && <p className="mt-2 text-sm text-zinc-400">{description}</p>}
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm text-zinc-200">
            <thead className="bg-zinc-950/70 text-zinc-400">
              <tr>
                <th className="sticky left-0 bg-zinc-950/95 px-6 py-4 text-left font-medium">Metric</th>
                {table.periods.map((period) => (
                  <th key={period} className="px-5 py-4 text-right font-medium whitespace-nowrap">
                    {period}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row) => (
                <tr key={row.label} className="border-t border-zinc-800/70">
                  <td className="sticky left-0 bg-zinc-900/95 px-6 py-4 font-medium text-zinc-100 whitespace-nowrap">
                    {row.label}
                  </td>
                  {row.values.map((value, index) => (
                    <td key={`${row.label}-${index}`} className="px-5 py-4 text-right whitespace-nowrap">
                      {formatCell(value)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </section>
  );
};

const PriceChart = ({ chart }) => {
  const chartData = useMemo(() => chart || [], [chart]);

  if (!chartData.length) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6 text-sm text-zinc-500">
        Price history is unavailable right now.
      </div>
    );
  }

  const width = 1100;
  const height = 360;
  const leftPad = 50;
  const rightPad = 40;
  const topPad = 20;
  const bottomPad = 40;
  const prices = chartData.map((point) => point.price || 0);
  const volumes = chartData.map((point) => point.volume || 0);
  const maxPrice = Math.max(...prices);
  const minPrice = Math.min(...prices);
  const maxVolume = Math.max(...volumes);
  const priceRange = maxPrice - minPrice || 1;
  const usableWidth = width - leftPad - rightPad;
  const usableHeight = height - topPad - bottomPad;

  const linePoints = chartData
    .map((point, index) => {
      const x = leftPad + (index / Math.max(chartData.length - 1, 1)) * usableWidth;
      const y = topPad + (1 - ((point.price || minPrice) - minPrice) / priceRange) * usableHeight;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-3xl font-semibold text-zinc-100">Chart</h3>
          <p className="mt-2 text-sm text-zinc-400">1-year price and volume trend</p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-[24rem] w-full min-w-[56rem]">
          {volumes.map((volume, index) => {
            const x = leftPad + (index / Math.max(chartData.length - 1, 1)) * usableWidth;
            const barHeight = maxVolume ? (volume / maxVolume) * usableHeight * 0.65 : 0;
            return (
              <rect
                key={`bar-${index}`}
                x={x - 2}
                y={height - bottomPad - barHeight}
                width="4"
                height={barHeight}
                fill="rgba(167, 139, 250, 0.35)"
              />
            );
          })}

          <polyline
            fill="none"
            stroke="#8f6bf1"
            strokeWidth="3"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={linePoints}
          />

          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = topPad + ratio * usableHeight;
            const label = (maxPrice - ratio * priceRange).toFixed(0);
            return (
              <g key={ratio}>
                <line x1={leftPad} x2={width - rightPad} y1={y} y2={y} stroke="rgba(255,255,255,0.08)" />
                <text x={width - rightPad + 8} y={y + 4} fill="#a1a1aa" fontSize="12">
                  {label}
                </text>
              </g>
            );
          })}

          {[0, Math.floor(chartData.length / 3), Math.floor((chartData.length * 2) / 3), chartData.length - 1]
            .filter((index, position, array) => index >= 0 && array.indexOf(index) === position)
            .map((index) => {
              const x = leftPad + (index / Math.max(chartData.length - 1, 1)) * usableWidth;
              return (
                <text
                  key={`label-${index}`}
                  x={x}
                  y={height - 10}
                  textAnchor="middle"
                  fill="#a1a1aa"
                  fontSize="12"
                >
                  {chartData[index]?.label}
                </text>
              );
            })}
        </svg>
      </div>
    </div>
  );
};

const ValuationDesk = ({ valuation, currentPrice }) => {
  const [growthRate, setGrowthRate] = useState(valuation?.default_growth_rate || 12);
  const [wacc, setWacc] = useState(valuation?.default_wacc || 10);
  const [terminalGrowth, setTerminalGrowth] = useState(valuation?.default_terminal_growth || 4);

  const intrinsicValue = useMemo(() => {
    if (!valuation?.fcf || !valuation?.shares_outstanding) return null;
    
    let pvOfFcf = 0;
    let projectedFcf = valuation.fcf;
    
    for (let i = 1; i <= 5; i++) {
      projectedFcf = projectedFcf * (1 + growthRate / 100);
      pvOfFcf += projectedFcf / Math.pow(1 + wacc / 100, i);
    }
    
    const terminalValue = (projectedFcf * (1 + terminalGrowth / 100)) / Math.max((wacc - terminalGrowth) / 100, 0.001);
    const pvOfTerminalValue = terminalValue / Math.pow(1 + wacc / 100, 5);
    
    const enterpriseValue = pvOfFcf + pvOfTerminalValue;
    const equityValue = enterpriseValue + valuation.total_cash - valuation.total_debt;
    return equityValue / valuation.shares_outstanding;
  }, [valuation, growthRate, wacc, terminalGrowth]);

  if (!valuation || !intrinsicValue) return null;

  const currentPriceVal = Number(currentPrice || 0);
  const marginOfSafety = currentPriceVal ? ((intrinsicValue - currentPriceVal) / intrinsicValue) * 100 : 0;
  const isUndervalued = intrinsicValue > currentPriceVal;

  return (
    <Card variant="glass" className="border border-zinc-800 bg-zinc-900/40 p-6">
      <div className="flex flex-col gap-8 lg:flex-row">
        <div className="flex-1 space-y-6">
          <div>
            <h3 className="text-3xl font-semibold text-zinc-100">Valuation Desk</h3>
            <p className="mt-2 text-sm text-zinc-400">Discounted Cash Flow (DCF) Intrinsic Value Model</p>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-950/40 p-6">
            <div className="flex flex-wrap items-end gap-6">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-zinc-500">Estimated Fair Value</p>
                <p className="mt-2 text-4xl font-semibold text-zinc-100">₹{intrinsicValue.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-zinc-500">Current Price</p>
                <p className="mt-2 text-2xl font-medium text-zinc-400">₹{currentPriceVal.toFixed(2)}</p>
              </div>
            </div>
            
            <div className="mt-6 border-t border-zinc-800/80 pt-6">
              <div className="flex items-center gap-3">
                <div className={`rounded-full px-3 py-1 text-xs font-medium ${isUndervalued ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>
                  {isUndervalued ? 'Undervalued' : 'Overvalued'}
                </div>
                <p className="text-sm text-zinc-400">
                  Margin of Safety: <span className="font-semibold text-zinc-200">{marginOfSafety.toFixed(2)}%</span>
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 space-y-6 rounded-2xl border border-zinc-800 bg-zinc-950/40 p-6">
          <h4 className="font-medium text-zinc-100">Model Assumptions</h4>
          
          <div className="space-y-5">
            <div>
              <div className="mb-2 flex justify-between text-sm">
                <label className="text-zinc-400">Expected Growth Rate (Years 1-5)</label>
                <span className="font-mono text-violet-300">{growthRate.toFixed(1)}%</span>
              </div>
              <input type="range" min="0" max="50" step="0.5" value={growthRate} onChange={(e) => setGrowthRate(Number(e.target.value))} className="w-full accent-violet-500" />
            </div>
            
            <div>
              <div className="mb-2 flex justify-between text-sm">
                <label className="text-zinc-400">Cost of Capital (WACC)</label>
                <span className="font-mono text-emerald-300">{wacc.toFixed(1)}%</span>
              </div>
              <input type="range" min="5" max="25" step="0.5" value={wacc} onChange={(e) => setWacc(Number(e.target.value))} className="w-full accent-emerald-500" />
            </div>

            <div>
              <div className="mb-2 flex justify-between text-sm">
                <label className="text-zinc-400">Terminal Growth Rate</label>
                <span className="font-mono text-blue-300">{terminalGrowth.toFixed(1)}%</span>
              </div>
              <input type="range" min="0" max="8" step="0.5" value={terminalGrowth} onChange={(e) => setTerminalGrowth(Number(e.target.value))} className="w-full accent-blue-500" />
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
};

const Overview = () => {
  const { activeCompany, activeCompanyTicker } = useWorkspace();
  const [companyData, setCompanyData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeSection, setActiveSection] = useState('chart');

  useEffect(() => {
    if (!activeCompany) return;

    const loadCompanyData = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await getStockData(activeCompanyTicker || activeCompany);
        setCompanyData(response);
      } catch (loadError) {
        console.error(loadError);
        setError(loadError?.response?.data?.error || 'Unable to load company details.');
      } finally {
        setLoading(false);
      }
    };

    loadCompanyData();
  }, [activeCompany, activeCompanyTicker]);
  const { summary = {}, pros_cons: prosCons = {}, chart = [], quarterly_results: quarterlyResults = null, profit_loss: profitLoss = null, balance_sheet: balanceSheet = null, cash_flows: cashFlows = null, ratios = {}, shareholding = {}, peer_comparison: peerComparison = null, valuation = null } = companyData || {};
  const isPositive = (summary.percent_change || 0) >= 0;

  const activeSectionLinks = useMemo(() => {
    const links = [];
    if (chart && chart.length > 0) {
      links.push({ id: 'chart', label: 'Chart' });
    }
    if (prosCons && (prosCons.pros?.length > 0 || prosCons.cons?.length > 0)) {
      links.push({ id: 'analysis', label: 'Analysis' });
    }
    if (peerComparison && peerComparison.rows?.length > 0) {
      links.push({ id: 'peers', label: 'Peers' });
    }
    if (quarterlyResults && quarterlyResults.periods?.length > 0 && quarterlyResults.rows?.length > 0) {
      links.push({ id: 'quarters', label: 'Quarters' });
    }
    if (profitLoss && profitLoss.periods?.length > 0 && profitLoss.rows?.length > 0) {
      links.push({ id: 'profit-loss', label: 'Profit & Loss' });
    }
    if (balanceSheet && balanceSheet.periods?.length > 0 && balanceSheet.rows?.length > 0) {
      links.push({ id: 'balance-sheet', label: 'Balance Sheet' });
    }
    if (cashFlows && cashFlows.periods?.length > 0 && cashFlows.rows?.length > 0) {
      links.push({ id: 'cash-flow', label: 'Cash Flow' });
    }
    if (ratios && ratios.cards?.length > 0) {
      links.push({ id: 'ratios', label: 'Ratios' });
    }
    if (shareholding && shareholding.owners?.length > 0) {
      links.push({ id: 'investors', label: 'Investors' });
    }
    if (valuation) {
      links.push({ id: 'valuation', label: 'Valuation' });
    }
    return links;
  }, [chart, prosCons, peerComparison, quarterlyResults, profitLoss, balanceSheet, cashFlows, ratios, shareholding, valuation]);

  const scrollToSection = (id) => {
    setActiveSection(id);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (loading) {
    return (
      <div className="rounded-3xl border border-zinc-800 bg-zinc-900/40 p-12 text-center text-zinc-400">
        Loading company details...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-3xl border border-rose-900/40 bg-rose-950/20 p-12 text-center text-rose-300">
        {error}
      </div>
    );
  }

  if (!companyData?.summary) {
    return null;
  }

  return (
    <div className="space-y-8">
      {/* Responsive navigation: horizontal on small screens, sidebar on md+ */}
      <div className="md:hidden sticky top-[8.6rem] z-10 overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-950/80 px-4 py-3 backdrop-blur-md">
        <div className="flex min-w-max gap-6 text-sm text-zinc-400">
          {activeSectionLinks.map((link) => (
            <button key={link.id} onClick={() => scrollToSection(link.id)} className="whitespace-nowrap transition hover:text-violet-300">
              {link.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6">
        <section className="rounded-[2rem] border border-zinc-800 bg-zinc-900/35 px-8 py-8">
          <div className="flex flex-col gap-8 xl:flex-row xl:items-start xl:justify-between">
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-4">
                <h1 className="text-5xl font-semibold tracking-tight text-zinc-100">{summary.company_name}</h1>
                <div className="rounded-full border border-zinc-700 px-4 py-2 text-sm uppercase tracking-[0.22em] text-violet-300">
                  {summary.display_symbol}
                </div>
              </div>

              <div className="flex flex-wrap gap-6 text-lg">
                {summary.website && (
                  <a href={summary.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-violet-300 hover:text-violet-200">
                    <FiLink2 className="h-4 w-4" />
                    {summary.website.replace(/^https?:\/\//, '')}
                  </a>
                )}
                {summary.bse_code && (
                  <span className="inline-flex items-center gap-2 text-zinc-300">
                    <FiArrowUpRight className="h-4 w-4 text-violet-300" />
                    BSE: {summary.bse_code}
                  </span>
                )}
                <span className="inline-flex items-center gap-2 text-zinc-300">
                  <FiArrowUpRight className="h-4 w-4 text-violet-300" />
                  NSE: {summary.display_symbol}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              {summary.quote_url && (
                <a
                  href={summary.quote_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 px-5 py-3 text-sm uppercase tracking-[0.2em] text-zinc-200 transition hover:border-violet-500 hover:text-white"
                >
                  <FiExternalLink className="h-4 w-4" />
                  Open BSE
                </a>
              )}
            </div>
          </div>

          <div className="mt-8 grid gap-8 xl:grid-cols-[1.5fr_0.8fr]">
            <div className="rounded-3xl border border-zinc-800 bg-zinc-950/40 p-6">
              <div className="grid gap-4 md:grid-cols-3">
                <SummaryMetric label="Market Cap" value={summary.market_cap_display} />
                <SummaryMetric label="Current Price" value={summary.current_price_display} />
                <SummaryMetric label="High / Low" value={summary.high_low_display} />
                <SummaryMetric label="Stock P/E" value={formatCell(summary.stock_pe)} />
                <SummaryMetric label="Book Value" value={summary.book_value ? `₹${summary.book_value}` : 'N/A'} />
                <SummaryMetric label="Dividend Yield" value={summary.dividend_yield ? `${summary.dividend_yield}%` : 'N/A'} />
                <SummaryMetric label="ROCE" value={summary.roce ? `${summary.roce}%` : 'N/A'} />
                <SummaryMetric label="ROE" value={summary.roe ? `${summary.roe}%` : 'N/A'} />
                <SummaryMetric label="Face Value" value={summary.face_value ? `₹${summary.face_value}` : 'N/A'} />
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-3xl border border-zinc-800 bg-zinc-950/40 p-6 h-full flex flex-col justify-center">
                <p className="text-xs uppercase tracking-[0.26em] text-zinc-500">Live Snapshot</p>
                <div className="mt-4 flex items-end gap-4">
                  <p className="text-4xl font-semibold text-zinc-100">{summary.current_price_display}</p>
                  <div className={`flex items-center gap-2 text-lg font-medium ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {isPositive ? <FiTrendingUp className="h-5 w-5" /> : <FiTrendingDown className="h-5 w-5" />}
                    <span>{summary.percent_change ? `${summary.percent_change}%` : 'N/A'}</span>
                  </div>
                </div>
                <p className="mt-6 text-sm text-zinc-400">
                  Sector: <span className="text-zinc-200">{summary.sector || 'N/A'}</span>
                </p>
                <p className="mt-1 text-sm text-zinc-400">
                  Industry: <span className="text-zinc-200">{summary.industry || 'N/A'}</span>
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-3xl border border-zinc-800 bg-zinc-950/40 p-6">
            <p className="text-xs uppercase tracking-[0.26em] text-zinc-500">About</p>
            <p className="mt-4 text-sm leading-7 text-zinc-300">
              {summary.about || 'Company summary is unavailable right now.'}
            </p>
          </div>

          <section id="chart" className="scroll-mt-28">
            <PriceChart chart={chart} />
          </section>

          <section id="analysis" className="scroll-mt-28">
            <div className="grid gap-6 lg:grid-cols-2">
              <Card variant="glass" className="border border-emerald-600/30 bg-zinc-900/40 p-6">
                <h3 className="text-2xl font-semibold text-zinc-100">Pros</h3>
                <ul className="mt-5 space-y-3 text-sm leading-7 text-zinc-300">
                  {(prosCons?.pros || []).map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                  {(!prosCons?.pros || prosCons.pros.length === 0) && <li>No strong positive signals available yet.</li>}
                </ul>
              </Card>
              <Card variant="glass" className="border border-rose-600/30 bg-zinc-900/40 p-6">
                <h3 className="text-2xl font-semibold text-zinc-100">Cons</h3>
                <ul className="mt-5 space-y-3 text-sm leading-7 text-zinc-300">
                  {(prosCons?.cons || []).map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                  {(!prosCons?.cons || prosCons.cons.length === 0) && <li>No major valuation warnings available yet.</li>}
                </ul>
              </Card>
            </div>
          </section>

          <section id="peers" className="scroll-mt-28">
            <Card variant="glass" className="border border-zinc-800 bg-zinc-900/40 p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-3xl font-semibold text-zinc-100">{peerComparison?.heading || 'Peer Comparison'}</h3>
                  <p className="mt-2 text-sm text-zinc-400">Live BSE peer set for the same industry bucket.</p>
                </div>
              </div>
              <div className="mt-6 overflow-x-auto">
                <table className="min-w-full text-sm text-zinc-200">
                  <thead>
                    <tr className="border-b border-zinc-800 text-zinc-500">
                      <th className="px-4 py-3 text-left font-medium">Company</th>
                      <th className="px-4 py-3 text-left font-medium">BSE Code</th>
                      <th className="px-4 py-3 text-left font-medium">Industry</th>
                      <th className="px-4 py-3 text-right font-medium">Quarter</th>
                      <th className="px-4 py-3 text-right font-medium">Revenue (Cr)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(peerComparison?.rows || []).map((row) => (
                      <tr key={`${row.bse_code}-${row.name}`} className="border-b border-zinc-800/70">
                        <td className="px-4 py-3 font-medium text-zinc-100">{row.name}</td>
                        <td className="px-4 py-3">{row.bse_code}</td>
                        <td className="px-4 py-3 text-zinc-400">{row.industry}</td>
                        <td className="px-4 py-3 text-right">{formatCell(row.quarter)}</td>
                        <td className="px-4 py-3 text-right">{formatCell(row.revenue_cr)}</td>
                      </tr>
                    ))}
                    {(!peerComparison?.rows || peerComparison.rows.length === 0) && (
                      <tr>
                        <td colSpan="5" className="px-4 py-6 text-center text-zinc-500">
                          Peer comparison data is unavailable right now.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </section>

          <TableSection
            id="quarters"
            heading="Quarterly Results"
            description="Real company results table built from the active financial dataset."
            table={quarterlyResults}
          />
          <TableSection
            id="profit-loss"
            heading="Profit & Loss"
            description="Annual income statement summary."
            table={profitLoss}
          />
          <TableSection
            id="balance-sheet"
            heading="Balance Sheet"
            description="Balance sheet summary in comparable periods."
            table={balanceSheet}
          />
          <TableSection
            id="cash-flow"
            heading="Cash Flows"
            description="Operating, investing, and financing cash flow summary."
            table={cashFlows}
          />

          <section id="ratios" className="scroll-mt-28">
            <Card variant="glass" className="border border-zinc-800 bg-zinc-900/40 p-6">
              <h3 className="text-3xl font-semibold text-zinc-100">{ratios?.heading || 'Ratios'}</h3>
              <div className="mt-8 grid gap-6 md:grid-cols-3">
                {(ratios?.cards || []).map((card) => (
                  <div key={card.title} className="rounded-2xl border border-zinc-800 bg-zinc-950/40 p-5">
                    <h4 className="text-xl font-medium text-zinc-100">{card.title}</h4>
                    <div className="mt-5 space-y-3">
                      {card.values.map((item) => (
                        <div key={item.label} className="flex items-center justify-between text-sm">
                          <span className="text-zinc-500">{item.label}</span>
                          <span className="font-medium text-zinc-100">{item.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </section>

          <section id="investors" className="scroll-mt-28">
            <Card variant="glass" className="border border-zinc-800 bg-zinc-900/40 p-6">
              <h3 className="text-3xl font-semibold text-zinc-100">{shareholding?.heading || 'Investors'}</h3>
              {shareholding?.quarter && <p className="mt-2 text-sm text-zinc-400">Quarter ending: {shareholding.quarter}</p>}
              <div className="mt-6 overflow-x-auto">
                <table className="min-w-full text-sm text-zinc-200">
                  <thead>
                    <tr className="border-b border-zinc-800 text-zinc-500">
                      <th className="px-4 py-3 text-left font-medium">Category</th>
                      <th className="px-4 py-3 text-right font-medium">Holders</th>
                      <th className="px-4 py-3 text-right font-medium">Shares</th>
                      <th className="px-4 py-3 text-right font-medium">Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(shareholding?.owners || []).map((item) => (
                      <tr key={item.label} className="border-b border-zinc-800/70">
                        <td className="px-4 py-3">{item.label}</td>
                        <td className="px-4 py-3 text-right">{formatCell(item.holders)}</td>
                        <td className="px-4 py-3 text-right">{formatCell(item.shares)}</td>
                        <td className="px-4 py-3 text-right">{formatCell(item.value)}</td>
                      </tr>
                    ))}
                    {(!shareholding?.owners || shareholding.owners.length === 0) && (
                      <tr>
                        <td colSpan="4" className="px-4 py-6 text-center text-zinc-500">
                          Shareholding data is unavailable right now.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              {shareholding?.notes && (
                <div className="mt-5 rounded-2xl border border-zinc-800 bg-zinc-950/40 p-4 text-sm leading-7 text-zinc-400">
                  {shareholding.notes}
                </div>
              )}
            </Card>
          </section>

          {valuation && (
            <section id="valuation" className="scroll-mt-28">
              <ValuationDesk valuation={valuation} currentPrice={summary.price} />
            </section>
          )}
        </section>
      </div>
    </div>
  );
};

export default Overview;
