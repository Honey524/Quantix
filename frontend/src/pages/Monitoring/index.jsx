import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  FiActivity,
  FiArrowDownRight,
  FiArrowUpRight,
  FiBarChart2,
  FiClock,
  FiEye,
  FiLayers,
  FiRefreshCw,
  FiTarget,
  FiTrendingDown,
  FiTrendingUp,
  FiZap,
} from 'react-icons/fi';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { getStockData } from '../../api/systemApi';
import { useWorkspace } from '../../context/WorkspaceContext';



const formatCurrency = (value) => {
  const numericValue = Number(value);
  if (Number.isNaN(numericValue)) {
    return 'N/A';
  }
  return `₹${numericValue.toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 2 })}`;
};

const formatNumber = (value, digits = 2) => {
  const numericValue = Number(value);
  if (Number.isNaN(numericValue)) {
    return 'N/A';
  }
  return numericValue.toLocaleString('en-IN', {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  });
};

const formatCompactNumber = (value) => {
  const numericValue = Number(value);
  if (Number.isNaN(numericValue)) {
    return 'N/A';
  }
  if (numericValue >= 10000000) {
    return `${(numericValue / 10000000).toFixed(1)}Cr`;
  }
  if (numericValue >= 100000) {
    return `${(numericValue / 100000).toFixed(1)}L`;
  }
  return numericValue.toLocaleString('en-IN');
};

const toPercent = (value) => {
  const numericValue = Number(value);
  if (Number.isNaN(numericValue)) {
    return 'N/A';
  }
  return `${numericValue > 0 ? '+' : ''}${numericValue.toFixed(2)}%`;
};



const buildWatchlistEntry = (dashboard, query) => {
  const summary = dashboard?.summary || {};
  return {
    id: query,
    query,
    symbol: summary.display_symbol || query,
    companyName: summary.company_name || query,
    price: Number(summary.price || 0),
    percentChange: Number(summary.percent_change || 0),
    change: Number(summary.change || 0),
    sector: summary.sector || 'Sector N/A',
  };
};

const MetricTile = ({ icon: Icon, label, value, accent = 'violet' }) => {
  const accentClassMap = {
    violet: 'text-violet-300 border-violet-500/20 bg-violet-500/10',
    emerald: 'text-emerald-300 border-emerald-500/20 bg-emerald-500/10',
    amber: 'text-amber-300 border-amber-500/20 bg-amber-500/10',
    rose: 'text-rose-300 border-rose-500/20 bg-rose-500/10',
  };

  return (
    <Card variant="glass" className="rounded-2xl border-zinc-800/80 bg-zinc-900/50 p-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.24em] text-zinc-500">{label}</p>
          <p className="mt-3 text-2xl font-semibold text-zinc-100">{value}</p>
        </div>
        <div className={`rounded-xl border p-2.5 ${accentClassMap[accent] || accentClassMap.violet}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
    </Card>
  );
};

const TradingViewWidget = ({ symbol }) => {
  const container = useRef(null);

  useEffect(() => {
    if (container.current) {
      container.current.innerHTML = '';
      const script = document.createElement('script');
      script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
      script.type = 'text/javascript';
      script.async = true;
      script.innerHTML = JSON.stringify({
        autosize: true,
        symbol: symbol,
        interval: 'D',
        timezone: 'Asia/Kolkata',
        theme: 'dark',
        style: '1',
        locale: 'en',
        enable_publishing: false,
        backgroundColor: 'rgba(9, 9, 11, 0.5)',
        gridColor: 'rgba(255, 255, 255, 0.06)',
        hide_top_toolbar: false,
        hide_legend: false,
        save_image: false,
        allow_symbol_change: false,
      });
      container.current.appendChild(script);
    }
  }, [symbol]);

  return (
    <Card variant="glass" className="rounded-[2rem] border-zinc-800/80 bg-zinc-900/50 p-2 overflow-hidden relative h-[46rem] w-full">
      <div ref={container} className="h-full w-full" />
    </Card>
  );
};

const Monitoring = () => {
  const { activeCompany, activeCompanyTicker } = useWorkspace();
  const [selectedRange, setSelectedRange] = useState('6M');
  const [selectedQuery, setSelectedQuery] = useState('');
  const [currentDashboard, setCurrentDashboard] = useState(null);
  const [monitoredDashboard, setMonitoredDashboard] = useState(null);
  const [peerSnapshots, setPeerSnapshots] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingPeers, setLoadingPeers] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const workspaceQuery = activeCompanyTicker || activeCompany;
    if (!workspaceQuery) {
      return;
    }

    setSelectedQuery(workspaceQuery);
  }, [activeCompany, activeCompanyTicker]);

  useEffect(() => {
    const workspaceQuery = activeCompanyTicker || activeCompany;
    if (!workspaceQuery) {
      return;
    }

    const loadCurrentDashboard = async () => {
      try {
        const response = await getStockData(workspaceQuery);
        setCurrentDashboard(response);
        if (!selectedQuery) {
          setSelectedQuery(workspaceQuery);
        }
      } catch (loadError) {
        console.error(loadError);
        setError(loadError?.response?.data?.error || 'Unable to initialize the monitoring desk.');
      }
    };

    loadCurrentDashboard();
  }, [activeCompany, activeCompanyTicker, selectedQuery]);

  useEffect(() => {
    if (!selectedQuery) {
      return;
    }

    const loadMonitoredDashboard = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await getStockData(selectedQuery);
        setMonitoredDashboard(response);
      } catch (loadError) {
        console.error(loadError);
        setError(loadError?.response?.data?.error || 'Unable to load monitoring details for this symbol.');
      } finally {
        setLoading(false);
      }
    };

    loadMonitoredDashboard();
  }, [selectedQuery]);

  useEffect(() => {
    if (!currentDashboard?.peer_comparison?.rows?.length) {
      setPeerSnapshots([]);
      return;
    }

    const loadPeerSnapshots = async () => {
      setLoadingPeers(true);
      try {
        const peerRows = currentDashboard.peer_comparison.rows.slice(0, 8);
        const snapshots = [];
        for (const peer of peerRows) {
          try {
            const response = await getStockData(peer.name || peer.bse_code);
            snapshots.push(buildWatchlistEntry(response, peer.name || peer.bse_code));
          } catch (peerError) {
            snapshots.push({
              id: peer.bse_code || peer.name,
              query: peer.name || peer.bse_code,
              symbol: peer.name || peer.bse_code,
              companyName: peer.name || peer.bse_code,
              price: NaN,
              percentChange: NaN,
              change: NaN,
              sector: peer.industry || 'Peer',
            });
          }
          setPeerSnapshots([...snapshots]);
          // Add a 300ms delay to avoid rate-limiting the backend / Yahoo Finance
          await new Promise((resolve) => setTimeout(resolve, 300));
        }
      } finally {
        setLoadingPeers(false);
      }
    };

    loadPeerSnapshots();
  }, [currentDashboard]);

  const summary = monitoredDashboard?.summary || {};
  const chart = monitoredDashboard?.chart || [];
  const watchlistEntries = useMemo(() => {
    const baseEntries = [];
    if (currentDashboard) {
      baseEntries.push(
        buildWatchlistEntry(currentDashboard, activeCompanyTicker || activeCompany || currentDashboard.summary?.display_symbol)
      );
    }

    peerSnapshots.forEach((peer) => {
      if (!baseEntries.find((entry) => entry.symbol === peer.symbol)) {
        baseEntries.push(peer);
      }
    });

    return baseEntries;
  }, [activeCompany, activeCompanyTicker, currentDashboard, peerSnapshots]);

  const deskSignals = useMemo(() => {
    const latestPoint = chart[chart.length - 1];
    const monthAgoPoint = chart[Math.max(0, chart.length - 22)];
    const momentum = latestPoint && monthAgoPoint
      ? (((latestPoint.price || 0) - (monthAgoPoint.price || 0)) / Math.max(monthAgoPoint.price || 1, 1)) * 100
      : null;

    return [
      {
        title: 'Trend Bias',
        value: Number(summary.percent_change || 0) >= 0 ? 'Positive Tape' : 'Pressure Build',
        detail: `Session move ${toPercent(summary.percent_change || 0)}`,
        accent: Number(summary.percent_change || 0) >= 0 ? 'emerald' : 'rose',
      },
      {
        title: '30D Momentum',
        value: momentum === null ? 'Unavailable' : toPercent(momentum),
        detail: momentum !== null && momentum >= 0 ? 'Buyers still in control' : 'Momentum fading',
        accent: momentum !== null && momentum >= 0 ? 'emerald' : 'amber',
      },
      {
        title: 'Valuation Heat',
        value: summary.stock_pe ? `${summary.stock_pe}x P/E` : 'N/A',
        detail: summary.book_value ? `Book value ${summary.book_value}` : 'Book value unavailable',
        accent: 'violet',
      },
      {
        title: 'Capital Scale',
        value: summary.market_cap_display || 'N/A',
        detail: summary.sector || 'Sector unavailable',
        accent: 'amber',
      },
    ];
  }, [chart, summary]);

  const insightRows = useMemo(() => {
    const pros = monitoredDashboard?.pros_cons?.pros || [];
    const cons = monitoredDashboard?.pros_cons?.cons || [];
    const ratioCards = monitoredDashboard?.ratios?.cards || [];

    const ratioBullets = ratioCards.flatMap((card) => (
      (card.values || []).slice(0, 2).map((value) => `${card.title}: ${value.label} ${value.value}`)
    ));

    return {
      bullish: pros.slice(0, 3),
      caution: cons.slice(0, 3),
      structure: ratioBullets.slice(0, 4),
    };
  }, [monitoredDashboard]);

  if (error && !monitoredDashboard) {
    return (
      <div className="rounded-[2rem] border border-rose-900/40 bg-rose-950/20 p-10 text-sm text-rose-200">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5 border-b border-zinc-900 pb-4">
        <div className="flex items-center gap-2">
          <FiActivity className="h-5 w-5 text-violet-400" />
          <h2 className="text-lg font-semibold text-zinc-100">Market Monitoring Desk</h2>
        </div>
        <p className="text-xs font-mono text-zinc-500">
          TRADING SURFACE FOR LIVE-STYLE MOVEMENT, SIGNALS, PEERS AND EXECUTION-GRADE CONTEXT
        </p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        {loading && !monitoredDashboard ? (
          <Card variant="glass" className="rounded-[2rem] border-zinc-800/80 bg-zinc-900/50 p-10 text-center text-sm text-zinc-500">
            Loading market monitoring surface...
          </Card>
        ) : (
          <TradingViewWidget symbol={summary?.display_symbol ? `BSE:${summary.display_symbol}` : 'BSE:SENSEX'} />
        )}
      </motion.div>

      <div className="grid gap-6 xl:grid-cols-[22rem_minmax(0,1fr)]">
        <motion.aside
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className="space-y-4"
        >
          <Card variant="glass" className="rounded-[2rem] border-zinc-800/80 bg-zinc-900/50 p-0 overflow-hidden">
            <div className="border-b border-zinc-800/80 px-5 py-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.26em] text-zinc-500">My List</p>
                  <h3 className="mt-2 text-2xl font-semibold text-zinc-100">Watch Surface</h3>
                </div>
                <Button
                  variant="glass"
                  size="sm"
                  icon={FiRefreshCw}
                  onClick={() => setSelectedQuery(selectedQuery)}
                >
                  Refresh
                </Button>
              </div>
            </div>

            <div className="max-h-[46rem] overflow-y-auto">
              {watchlistEntries.map((entry) => {
                const isActive = entry.query === selectedQuery;
                const positive = Number(entry.percentChange || 0) >= 0;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => setSelectedQuery(entry.query)}
                    className={`flex w-full items-start justify-between gap-3 border-b border-zinc-800/70 px-5 py-4 text-left transition-all ${
                      isActive
                        ? 'bg-violet-500/10 shadow-[inset_0_0_0_1px_rgba(139,92,246,0.25)]'
                        : 'hover:bg-zinc-900/60'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-base font-semibold text-zinc-100">{entry.symbol}</p>
                      <p className="mt-1 truncate text-xs text-zinc-500">{entry.companyName}</p>
                      <p className="mt-2 text-[11px] uppercase tracking-[0.22em] text-zinc-600">{entry.sector}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-semibold text-zinc-100">
                        {Number.isNaN(entry.price) ? 'N/A' : formatCurrency(entry.price)}
                      </p>
                      <p className={`mt-1 text-sm ${positive ? 'text-emerald-300' : 'text-rose-300'}`}>
                        {Number.isNaN(entry.change) ? 'N/A' : `${entry.change > 0 ? '+' : ''}${formatNumber(entry.change)} / ${toPercent(entry.percentChange)}`}
                      </p>
                    </div>
                  </button>
                );
              })}
              {loadingPeers && (
                <div className="px-5 py-4 text-xs font-mono text-zinc-500">
                  Hydrating peer watchlist...
                </div>
              )}
            </div>
          </Card>
        </motion.aside>

        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <MetricTile icon={FiZap} label="Spot" value={summary.current_price_display || 'N/A'} accent="violet" />
            <MetricTile icon={FiClock} label="Previous Close" value={formatCurrency(summary.previous_close)} accent="amber" />
            <MetricTile icon={FiTarget} label="52W Range" value={summary.high_low_display || 'N/A'} accent="emerald" />
            <MetricTile icon={FiLayers} label="Market Cap" value={summary.market_cap_display || 'N/A'} accent="rose" />
          </div>



          <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
            <Card variant="glass" className="rounded-[2rem] border-zinc-800/80 bg-zinc-900/50">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.24em] text-zinc-500">Desk Signals</p>
                  <h3 className="mt-2 text-2xl font-semibold text-zinc-100">Movement Intelligence</h3>
                </div>
                <Badge variant="accent">Live-style Snapshot</Badge>
              </div>

              <div className="mt-5 grid gap-3 md:grid-cols-2">
                {deskSignals.map((signal) => (
                  <div key={signal.title} className="rounded-2xl border border-zinc-800 bg-zinc-950/55 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm text-zinc-400">{signal.title}</p>
                      <Badge variant={signal.accent === 'emerald' ? 'success' : signal.accent === 'rose' ? 'error' : signal.accent === 'amber' ? 'warning' : 'accent'}>
                        {signal.value}
                      </Badge>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-zinc-300">{signal.detail}</p>
                  </div>
                ))}
              </div>
            </Card>

            <Card variant="glass" className="rounded-[2rem] border-zinc-800/80 bg-zinc-900/50">
              <div>
                <p className="text-[11px] uppercase tracking-[0.24em] text-zinc-500">Instrument Details</p>
                <h3 className="mt-2 text-2xl font-semibold text-zinc-100">{summary.company_name || 'Monitoring Instrument'}</h3>
              </div>

              <div className="mt-5 space-y-3">
                {[
                  ['Sector', summary.sector],
                  ['Industry', summary.industry],
                  ['BSE Code', summary.bse_code],
                  ['Book Value', summary.book_value ? formatCurrency(summary.book_value) : 'N/A'],
                  ['Dividend Yield', summary.dividend_yield !== null && summary.dividend_yield !== undefined ? `${summary.dividend_yield}%` : 'N/A'],
                  ['ROE', summary.roe !== null && summary.roe !== undefined ? `${summary.roe}%` : 'N/A'],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/55 px-4 py-3">
                    <span className="text-sm text-zinc-500">{label}</span>
                    <span className="text-sm font-medium text-zinc-100">{value || 'N/A'}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <div className="grid gap-4 xl:grid-cols-3">
            <Card variant="glass" className="rounded-[2rem] border-zinc-800/80 bg-zinc-900/50">
              <div className="flex items-center gap-2">
                <FiTrendingUp className="h-4 w-4 text-emerald-400" />
                <h3 className="text-lg font-semibold text-zinc-100">Bullish Reads</h3>
              </div>
              <div className="mt-4 space-y-3">
                {insightRows.bullish.length > 0 ? insightRows.bullish.map((item) => (
                  <div key={item} className="rounded-xl border border-emerald-500/10 bg-emerald-500/5 px-4 py-3 text-sm leading-relaxed text-zinc-300">
                    {item}
                  </div>
                )) : (
                  <p className="text-sm text-zinc-500">No bullish callouts are available for this instrument yet.</p>
                )}
              </div>
            </Card>

            <Card variant="glass" className="rounded-[2rem] border-zinc-800/80 bg-zinc-900/50">
              <div className="flex items-center gap-2">
                <FiTrendingDown className="h-4 w-4 text-rose-400" />
                <h3 className="text-lg font-semibold text-zinc-100">Risk Pressure</h3>
              </div>
              <div className="mt-4 space-y-3">
                {insightRows.caution.length > 0 ? insightRows.caution.map((item) => (
                  <div key={item} className="rounded-xl border border-rose-500/10 bg-rose-500/5 px-4 py-3 text-sm leading-relaxed text-zinc-300">
                    {item}
                  </div>
                )) : (
                  <p className="text-sm text-zinc-500">No material risk callouts are available for this instrument yet.</p>
                )}
              </div>
            </Card>

            <Card variant="glass" className="rounded-[2rem] border-zinc-800/80 bg-zinc-900/50">
              <div className="flex items-center gap-2">
                <FiEye className="h-4 w-4 text-violet-400" />
                <h3 className="text-lg font-semibold text-zinc-100">Structure View</h3>
              </div>
              <div className="mt-4 space-y-3">
                {insightRows.structure.length > 0 ? insightRows.structure.map((item) => (
                  <div key={item} className="rounded-xl border border-violet-500/10 bg-violet-500/5 px-4 py-3 text-sm leading-relaxed text-zinc-300">
                    {item}
                  </div>
                )) : (
                  <p className="text-sm text-zinc-500">Ratio structure is unavailable for this instrument right now.</p>
                )}
              </div>
            </Card>
          </div>
        </motion.section>
      </div>
    </div>
  );
};

export default Monitoring;
