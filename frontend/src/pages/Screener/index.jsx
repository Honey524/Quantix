import React, { useState } from 'react';
import { runScreenerScan, parseScreenerQuery } from '../../api/systemApi';
import { FiSearch, FiFilter, FiPlay, FiSave, FiBell, FiPlus, FiTrash2, FiTrendingUp, FiActivity, FiStar, FiInfo, FiX } from 'react-icons/fi';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { motion } from 'framer-motion';

const PAGE_SIZE = 50;

const FIELD_OPTIONS = [
  'Close',
  'Volume',
  'Market Cap',
  'P/E',
  'Change',
  'Dividend Yield',
  'Revenue Growth',
];

const OPERATOR_OPTIONS = [
  '> (Greater than)',
  '< (Less than)',
  '= (Equals)',
];

const QUERY_FILTER_PATTERNS = [
  {
    field: 'P/E',
    operator: '< (Less than)',
    patterns: [
      /(?:p\/e|pe|price to earnings)\s*(?:ratio\s*)?(?:under|below|less than|<)\s*(\d+(?:\.\d+)?)/gi,
      /under\s*(\d+(?:\.\d+)?)\s*(?:p\/e|pe|price to earnings)/gi,
    ],
  },
  {
    field: 'P/E',
    operator: '> (Greater than)',
    patterns: [
      /(?:p\/e|pe|price to earnings)\s*(?:ratio\s*)?(?:over|above|greater than|more than|>)\s*(\d+(?:\.\d+)?)/gi,
    ],
  },
  {
    field: 'Close',
    operator: '< (Less than)',
    patterns: [
      /(?:price|close|last price)\s*(?:under|below|less than|<)\s*(\d+(?:\.\d+)?)/gi,
    ],
  },
  {
    field: 'Close',
    operator: '> (Greater than)',
    patterns: [
      /(?:price|close|last price)\s*(?:over|above|greater than|more than|>)\s*(\d+(?:\.\d+)?)/gi,
    ],
  },
  {
    field: 'Market Cap',
    operator: '< (Less than)',
    patterns: [
      /(?:market cap|mcap|market capitalization)\s*(?:under|below|less than|<)\s*(\d+(?:\.\d+)?)/gi,
    ],
  },
  {
    field: 'Market Cap',
    operator: '> (Greater than)',
    patterns: [
      /(?:market cap|mcap|market capitalization)\s*(?:over|above|greater than|more than|>)\s*(\d+(?:\.\d+)?)/gi,
    ],
  },
  {
    field: 'Revenue Growth',
    operator: '> (Greater than)',
    patterns: [
      /(?:revenue growth|sales growth)\s*(?:over|above|greater than|more than|>)\s*(\d+(?:\.\d+)?)/gi,
    ],
  },
  {
    field: 'Dividend Yield',
    operator: '> (Greater than)',
    patterns: [
      /(?:dividend yield)\s*(?:over|above|greater than|more than|>)\s*(\d+(?:\.\d+)?)/gi,
    ],
  },
  {
    field: 'Volume',
    operator: '> (Greater than)',
    patterns: [
      /(?:volume|traded volume)\s*(?:over|above|greater than|more than|>)\s*(\d+(?:\.\d+)?)/gi,
    ],
  },
  {
    field: 'Change',
    operator: '> (Greater than)',
    patterns: [
      /(?:change|chg|percent change)\s*(?:over|above|greater than|more than|>)\s*(-?\d+(?:\.\d+)?)/gi,
    ],
  },
];

const getOperatorLabel = (operator) => {
  if (operator.includes('>')) {
    return '>';
  }
  if (operator.includes('<')) {
    return '<';
  }
  if (operator.includes('=')) {
    return '=';
  }
  return operator;
};

const formatFilterChip = (filter) => {
  const field = filter.field || 'Field';
  const operator = getOperatorLabel(filter.operator || '=');
  const value = filter.value || '...';
  return `${field} ${operator} ${value}`;
};

const formatNumber = (value, digits = 2) => {
  const numericValue = Number(value);
  if (Number.isNaN(numericValue)) {
    return 'N/A';
  }
  return numericValue.toLocaleString('en-IN', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
};

const formatVolume = (value) => {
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

const parseQueryFiltersLocally = (searchQuery) => {
  const localFilters = [];
  const seen = new Set();

  QUERY_FILTER_PATTERNS.forEach(({ field, operator, patterns }) => {
    patterns.forEach((pattern) => {
      let match = pattern.exec(searchQuery);
      while (match) {
        const value = match[1];
        const key = `${field}-${operator}-${value}`;
        if (!seen.has(key)) {
          seen.add(key);
          localFilters.push({
            id: `local-${key}`,
            field,
            operator,
            value,
          });
        }
        match = pattern.exec(searchQuery);
      }
      pattern.lastIndex = 0;
    });
  });

  return localFilters;
};

const Screener = () => {
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState([]);
  const [results, setResults] = useState([]);
  const [isScanning, setIsScanning] = useState(false);
  const [hasScanned, setHasScanned] = useState(false);
  const [queryMode, setQueryMode] = useState('replace');
  const [universeSize, setUniverseSize] = useState(0);
  const [totalMatches, setTotalMatches] = useState(0);
  const [sourceLabel, setSourceLabel] = useState('Live market snapshot');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [activeScan, setActiveScan] = useState({ query: '', filters: [] });

  const quickFilters = [
    { label: "50-Day Momentum Breakout", icon: FiTrendingUp },
    { label: "Daily Reversal Candlestick", icon: FiActivity },
    { label: "Trading at 52-Week Zenith", icon: FiStar },
    { label: "Annual Revenue Growth > 20%", icon: FiTrendingUp },
  ];

  const handleRunScan = async (searchQuery = query, activeFilters = filters, page = 1) => {
    setIsScanning(true);
    try {
      let finalFilters = [...activeFilters];
      let finalQuery = searchQuery;
      const nextOffset = Math.max(0, (page - 1) * PAGE_SIZE);

      if (page === 1 && searchQuery.trim() !== '') {
        try {
          const parsedData = await parseScreenerQuery(searchQuery);
          const parsedFilters = parsedData?.filters?.length
            ? parsedData.filters
            : parseQueryFiltersLocally(searchQuery);

          if (parsedFilters.length > 0) {
            if (queryMode === 'replace') {
              finalFilters = parsedFilters;
            } else {
              finalFilters = [...finalFilters, ...parsedFilters];
            }
            // Update the UI rules block so the user sees what the AI understood
            setFilters(finalFilters);
            setQuery(''); // Clear the text input
            finalQuery = ''; // Do not send semantic query to backend regex anymore
          }
        } catch (err) {
          console.error('AI parsing failed:', err);
          const fallbackFilters = parseQueryFiltersLocally(searchQuery);
          if (fallbackFilters.length > 0) {
            if (queryMode === 'replace') {
              finalFilters = fallbackFilters;
            } else {
              finalFilters = [...finalFilters, ...fallbackFilters];
            }
            setFilters(finalFilters);
            setQuery('');
            finalQuery = '';
          }
        }
      }

      const data = await runScreenerScan(finalQuery, finalFilters, PAGE_SIZE, nextOffset);
      if (data && data.results) {
        const resolvedTotalMatches = data.total_matches || data.results.length || 0;
        const resolvedCurrentPage = data.page || page;
        const resolvedTotalPages = data.total_pages || Math.max(1, Math.ceil(resolvedTotalMatches / PAGE_SIZE));

        setResults(data.results);
        setUniverseSize(data.universe_size || 0);
        setTotalMatches(resolvedTotalMatches);
        setSourceLabel(data.source?.primary || 'Live market snapshot');
        setCurrentPage(resolvedCurrentPage);
        setTotalPages(resolvedTotalPages);
        setActiveScan({ query: finalQuery, filters: finalFilters });
      }
    } catch (err) {
      console.error('Scan failed:', err);
    } finally {
      setIsScanning(false);
      setHasScanned(true);
    }
  };

  const handleQuickFilterClick = (label) => {
    setQuery(label);
    if (queryMode === 'replace') {
      setFilters([]);
      handleRunScan(label, [], 1);
      return;
    }
    handleRunScan(label, filters, 1);
  };

  const handlePageChange = (page) => {
    if (page < 1 || page > totalPages || isScanning) {
      return;
    }
    handleRunScan(activeScan.query, activeScan.filters, page);
  };

  const pageStart = totalMatches === 0 ? 0 : ((currentPage - 1) * PAGE_SIZE) + 1;
  const pageEnd = Math.min(currentPage * PAGE_SIZE, totalMatches);

  const addEmptyFilter = () => {
    setFilters([...filters, { id: `${Date.now()}-${filters.length}`, field: 'Close', operator: '>', value: '' }]);
  };

  const removeFilter = (index) => {
    const newFilters = [...filters];
    newFilters.splice(index, 1);
    setFilters(newFilters);
  };

  const updateFilter = (index, key, value) => {
    setFilters((current) => current.map((filter, filterIndex) => {
      if (filterIndex !== index) {
        return filter;
      }
      return {
        ...filter,
        [key]: value,
      };
    }));
  };

  return (
    <div className="max-w-6xl w-full mx-auto px-6 py-12 space-y-8 flex-1">
      {/* Title Header */}
      <div className="space-y-1.5 border-b border-zinc-900 pb-4">
        <div className="flex items-center space-x-2">
          <FiFilter className="w-5 h-5 text-violet-400" />
          <h2 className="text-2xl font-bold tracking-tight text-zinc-100 font-sans">
            Alpha Radar
          </h2>
        </div>
        <p className="text-xs text-zinc-500 font-mono">
          LIVE SCREENER OVER THE MARKET SNAPSHOT CACHE, WITH REAL QUOTES AND FUNDAMENTALS
        </p>
      </div>

      <div className="space-y-6">
        {/* Magic Filters Section */}
        <Card variant="default" className="p-6 space-y-5">
          <div className="flex items-center space-x-2 text-violet-400 font-mono text-xs uppercase tracking-wider font-semibold">
            <FiSearch />
            <span>Semantic Discovery</span>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1 group">
              <input
                type="text"
                placeholder="Describe your market setup (e.g., 'equities breaking out with 2x average volume')..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleRunScan(query, filters, 1)}
                className="w-full bg-zinc-950 text-zinc-100 placeholder-zinc-500 px-4 py-3 border border-zinc-800 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-violet-500/50 focus:border-violet-500/50 transition-all font-mono"
              />
            </div>
            <select
              value={queryMode}
              onChange={(e) => setQueryMode(e.target.value)}
              className="bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-3 text-sm text-zinc-300 focus:outline-none focus:ring-1 focus:ring-violet-500/50 focus:border-violet-500/50 font-mono h-auto transition-colors hover:border-zinc-700"
            >
              <option value="replace">Replace Rules</option>
              <option value="append">Append Rules</option>
            </select>
            <Button
              variant="primary"
              onClick={() => handleRunScan(query, filters, 1)}
              disabled={isScanning}
              className="px-6 py-3 h-auto shadow-lg shadow-violet-500/20"
            >
              {isScanning ? (
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                  <span>Scanning...</span>
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <FiPlay className="w-4 h-4" />
                  <span>Execute Query</span>
                </div>
              )}
            </Button>
          </div>

          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.24em] text-zinc-500 font-mono">
                <FiFilter className="w-3.5 h-3.5 text-violet-400" />
                <span>Active Filters</span>
              </div>
              {filters.length > 0 && (
                <Badge variant="accent">{filters.length} Applied</Badge>
              )}
            </div>

            {filters.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {filters.map((filter, index) => (
                  <div
                    key={filter.id || `${filter.field}-${filter.operator}-${filter.value}-${index}`}
                    className="inline-flex items-center gap-2 rounded-full border border-violet-900/40 bg-violet-950/20 px-3 py-1.5 text-xs font-mono text-violet-200"
                  >
                    <span>{formatFilterChip(filter)}</span>
                    <button
                      type="button"
                      onClick={() => removeFilter(index)}
                      className="rounded-full p-0.5 text-violet-300 transition-colors hover:bg-violet-900/40 hover:text-white"
                      title="Remove filter"
                    >
                      <FiX className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm font-mono text-zinc-500">
                No active filters yet. Run a query or add manual rules below to build your screen.
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            {quickFilters.map((qf, idx) => (
              <button
                key={idx}
                onClick={() => handleQuickFilterClick(qf.label)}
                className="flex items-center space-x-1.5 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 hover:bg-zinc-800 text-zinc-300 text-xs px-3 py-1.5 rounded-full transition-all font-mono"
              >
                <qf.icon className="w-3.5 h-3.5 text-violet-400" />
                <span>{qf.label}</span>
              </button>
            ))}
          </div>
        </Card>

        {/* Rule Builder Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between text-zinc-300 text-sm">
            <span>Equities must <strong className="text-white">satisfy all</strong> active conditional parameters:</span>
            <div className="flex space-x-2">
              <button onClick={addEmptyFilter} className="bg-violet-500/10 hover:bg-violet-500/20 text-violet-400 p-1.5 rounded-md transition-colors" title="Add Rule">
                <FiPlus className="w-4 h-4" />
              </button>
            </div>
          </div>
          
          <div className="space-y-2">
            {filters.map((filter, index) => (
              <div key={filter.id || index} className="flex items-center gap-3 bg-zinc-900/60 border border-zinc-800 p-2 rounded-lg group">
                <select
                  value={filter.field}
                  onChange={(e) => updateFilter(index, 'field', e.target.value)}
                  className="bg-zinc-950 border border-zinc-800 rounded px-3 py-1.5 text-sm text-zinc-300 focus:outline-none focus:border-zinc-600 font-mono"
                >
                  {FIELD_OPTIONS.map((field) => (
                    <option key={field} value={field}>{field}</option>
                  ))}
                </select>
                <select
                  value={filter.operator}
                  onChange={(e) => updateFilter(index, 'operator', e.target.value)}
                  className="bg-zinc-950 border border-zinc-800 rounded px-3 py-1.5 text-sm text-zinc-300 focus:outline-none focus:border-zinc-600 font-mono"
                >
                  {OPERATOR_OPTIONS.map((operator) => (
                    <option key={operator} value={operator}>{operator}</option>
                  ))}
                </select>
                <input
                  type="text"
                  value={filter.value}
                  onChange={(e) => updateFilter(index, 'value', e.target.value)}
                  placeholder="Value or Indicator" 
                  className="bg-zinc-950 border border-zinc-800 rounded px-3 py-1.5 text-sm text-zinc-300 focus:outline-none focus:border-zinc-600 font-mono flex-1"
                />
                <button onClick={() => removeFilter(index)} className="text-zinc-600 hover:text-red-400 p-1.5 transition-colors">
                  <FiTrash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            
            {filters.length === 0 && (
              <div className="border border-dashed border-zinc-800 rounded-lg p-6 text-center text-zinc-500 text-sm font-mono flex flex-col items-center">
                <FiInfo className="w-5 h-5 mb-2 opacity-50" />
                <p>Parameter list is empty. Define your conditions above or add manual filters here.</p>
              </div>
            )}
          </div>

          <div className="flex items-center space-x-3 pt-4 border-t border-zinc-900/50">
            <Button variant="primary" onClick={() => handleRunScan(query, filters, 1)} icon={FiPlay} size="sm">Execute Matrix</Button>
            <Button variant="secondary" icon={FiSave} size="sm">Save Parameters</Button>
            <Button variant="secondary" icon={FiBell} size="sm">Set Market Trigger</Button>
          </div>
        </div>

        {hasScanned && (
          <div className="grid gap-4 md:grid-cols-3">
            <Card variant="glass" className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-widest text-zinc-500 font-mono">Universe</p>
                <p className="mt-2 text-2xl font-bold text-zinc-100">{formatNumber(universeSize, 0)}</p>
              </div>
              <FiFilter className="w-6 h-6 text-violet-400" />
            </Card>
            <Card variant="glass" className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-widest text-zinc-500 font-mono">Matches</p>
                <p className="mt-2 text-2xl font-bold text-zinc-100">{formatNumber(totalMatches, 0)}</p>
              </div>
              <FiTrendingUp className="w-6 h-6 text-emerald-400" />
            </Card>
            <Card variant="glass" className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-widest text-zinc-500 font-mono">Source</p>
                <p className="mt-2 text-sm font-semibold text-zinc-100">{sourceLabel}</p>
              </div>
              <FiStar className="w-6 h-6 text-amber-400" />
            </Card>
          </div>
        )}

        {/* Results Section */}
        {hasScanned && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="pt-6"
          >
            <h3 className="text-lg font-semibold text-zinc-100 mb-4 flex items-center space-x-2">
              <span>Scan Results</span>
              <Badge variant="accent">{totalMatches} Stocks Found</Badge>
            </h3>
            
            <div className="bg-zinc-950 border border-zinc-800 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-zinc-400">
                  <thead className="bg-zinc-900/50 text-xs uppercase font-mono text-zinc-500 border-b border-zinc-800">
                    <tr>
                      <th className="px-6 py-4 font-medium">Symbol</th>
                      <th className="px-6 py-4 font-medium">Company Name</th>
                      <th className="px-6 py-4 font-medium">Sector</th>
                      <th className="px-6 py-4 font-medium text-right">Mkt Cap (Cr)</th>
                      <th className="px-6 py-4 font-medium text-right">Price (₹)</th>
                      <th className="px-6 py-4 font-medium text-right">% Chg</th>
                      <th className="px-6 py-4 font-medium text-right">Volume</th>
                      <th className="px-6 py-4 font-medium text-right">P/E</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/60">
                    {results.length > 0 ? (
                      results.map((stock, idx) => (
                        <tr key={idx} className="hover:bg-zinc-900/30 transition-colors">
                          <td className="px-6 py-4 font-semibold text-zinc-200">
                            {stock.symbol}
                          </td>
                          <td className="px-6 py-4 text-zinc-300">
                            <div className="space-y-1">
                              <p className="font-medium text-zinc-100">{stock.name}</p>
                              <p className="text-[11px] text-zinc-500 font-mono">{stock.industry || 'Industry N/A'}</p>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-xs bg-zinc-900 border border-zinc-800 px-2 py-1 rounded-full text-zinc-400">
                              {stock.sector}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right font-mono text-zinc-200">
                            {formatNumber(stock.market_cap_cr)}
                          </td>
                          <td className="px-6 py-4 text-right font-mono text-zinc-200">
                            {formatNumber(stock.price)}
                          </td>
                          <td className={`px-6 py-4 text-right font-mono font-medium ${stock.change >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                            {stock.change >= 0 ? '+' : ''}{formatNumber(stock.change)}%
                          </td>
                          <td className="px-6 py-4 text-right font-mono">
                            {formatVolume(stock.volume)}
                          </td>
                          <td className="px-6 py-4 text-right font-mono">
                            {formatNumber(stock.pe)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="8" className="px-6 py-12 text-center text-zinc-500 font-mono">
                          No stocks matched your criteria in this scan.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs font-mono text-zinc-500">
                Showing {pageStart}-{pageEnd} of {totalMatches}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={isScanning || currentPage <= 1}
                >
                  Previous
                </Button>
                <span className="min-w-24 text-center text-xs font-mono text-zinc-400">
                  Page {currentPage} / {totalPages}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={isScanning || currentPage >= totalPages}
                >
                  Next
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default Screener;
