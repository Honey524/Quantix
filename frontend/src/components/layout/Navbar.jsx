import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useAuth } from '../../context/AuthContext';
import { searchCompanies } from '../../api/systemApi';
import BSE_COMPANIES from '../../data/bse_companies';
import { FiSearch, FiUploadCloud, FiCpu, FiLogOut } from 'react-icons/fi';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import LocalUpload from '../upload/LocalUpload';
import DiscoveryUpload from '../upload/DiscoveryUpload';

const Navbar = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { 
    activeYear, 
    systemHealth,
    setWorkspace 
  } = useWorkspace();

  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploadTab, setUploadTab] = useState('discovery'); // 'local' | 'discovery'

  const dropdownRef = useRef(null);

  // Handle autocomplete search — hybrid: fast local + live BSE API for full 5,900+ coverage
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSuggestions([]);
      setShowDropdown(false);
      return;
    }

    setIsSearching(true);

    // ── 1. Instant local filtering from static BSE registry ──
    const q = searchQuery.trim().toLowerCase();
    
    const localMatches = BSE_COMPANIES.map((c) => {
      const symbolLower = c.symbol.toLowerCase();
      const infoLower = c.info.toLowerCase();
      const baseSymbol = symbolLower.split('.')[0];
      
      let score = 0;
      
      if (baseSymbol === q) score = 100;
      else if (symbolLower === q) score = 95;
      else if (infoLower === q) score = 90;
      else if (baseSymbol.startsWith(q)) score = 80;
      else if (infoLower.startsWith(q)) score = 75;
      else if (infoLower.split(/\s+/).some(word => word.startsWith(q))) score = 70;
      else if (baseSymbol.includes(q)) score = 50;
      else if (infoLower.includes(q)) score = 45;
      
      return { c, score };
    })
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 30)
    .map(item => ({ symbol: item.c.symbol, info: item.c.info, exchange: item.c.exchange }));

    // Show local results immediately (no delay)
    setSuggestions(localMatches);
    if (localMatches.length > 0) {
      setIsSearching(false);
    }

    // ── 2. Live BSE API search to cover ALL 5,900+ companies ──
    // Only fires after 400ms debounce and when query is >= 2 chars
    if (searchQuery.trim().length < 2) {
      setIsSearching(false);
      return;
    }

    const delayDebounce = setTimeout(async () => {
      try {
        const data = await searchCompanies(searchQuery);
        if (data && data.suggestions && data.suggestions.length > 0) {
          // Merge API results with local results, avoiding duplicates
          const existingSymbols = new Set(localMatches.map(m => m.symbol.toLowerCase()));
          const apiResults = data.suggestions
            .filter(s => !existingSymbols.has((s.symbol || '').toLowerCase()))
            .map(s => ({ symbol: s.symbol, info: s.info, exchange: s.exchange || 'BSE' }));
          
          setSuggestions(prev => {
            // Keep local results at the top, append new API-only results
            const merged = [...prev];
            const mergedSymbols = new Set(merged.map(m => m.symbol.toLowerCase()));
            for (const item of apiResults) {
              if (!mergedSymbols.has(item.symbol.toLowerCase())) {
                merged.push(item);
                mergedSymbols.add(item.symbol.toLowerCase());
              }
            }
            return merged.slice(0, 50);
          });
        }
      } catch (err) {
        console.error('Live BSE search failed (local results still shown)', err);
      } finally {
        setIsSearching(false);
      }
    }, 400);

    return () => clearTimeout(delayDebounce);
  }, [searchQuery]);

  // Click outside listener for search suggestions
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectSuggestion = (sug) => {
    // Standard default year for research view is 2024 if not already selected
    const year = activeYear || '2024';
    // store human-friendly company name as activeCompany so backend file lookup matches
    setWorkspace(sug.info, year, sug.symbol);
    setSearchQuery('');
    setSuggestions([]);
    setShowDropdown(false);
    // Navigate using the human-friendly company name so backend file lookup matches
    navigate(`/workspace/${encodeURIComponent(sug.info)}/${year}/overview`);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md">
      <div className="w-full flex h-16 items-center justify-between px-6 lg:px-8">
        
        {/* Left Section: Logo & Nav */}
        <div className="flex items-center xl:gap-8 gap-4">
          <Link to="/app" className="flex items-center space-x-3 group shrink-0">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-800 transition-all group-hover:border-zinc-700">
            <FiCpu className="h-5 w-5 text-violet-400" />
          </div>
          <span className="font-sans font-bold tracking-tight text-zinc-100 text-lg group-hover:text-white">
            QUANTIX <span className="text-zinc-500 font-normal">Intelligence</span>
          </span>
        </Link>

        <div className="hidden lg:flex items-center space-x-6">
          <Link to="/app" className="text-sm font-medium text-zinc-400 hover:text-zinc-100 transition-colors">Dashboard</Link>
          <Link to="/screener" className="text-sm font-medium text-zinc-400 hover:text-zinc-100 transition-colors">Alpha Radar</Link>
        </div>
        </div>

        {/* Center: Search */}
        <div className="relative flex-1 max-w-md mx-4 lg:mx-8" ref={dropdownRef}>
          <div className="relative group">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
              <FiSearch className="h-4 w-4 text-zinc-400 group-focus-within:text-violet-400" />
            </div>
            <input
              type="text"
              placeholder="Search companies or stocks (e.g. TCS, Reliance)..."
              value={searchQuery}
              onChange={(e) => {
                const v = e.target.value;
                setSearchQuery(v);
                if (!v.trim()) {
                  setSuggestions([]);
                  setShowDropdown(false);
                  return;
                }
                setShowDropdown(true);
              }}
              onFocus={() => setShowDropdown(true)}
              className="w-full bg-zinc-900/60 text-zinc-100 placeholder-zinc-500 pl-9 pr-4 py-2 border border-zinc-800 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-zinc-700 focus:border-zinc-700 transition-all"
            />
          </div>

          {/* Suggestions Dropdown */}
          {showDropdown && (searchQuery.trim().length > 0) && (
            <div className="absolute top-full left-0 right-0 mt-2 rounded-lg border border-zinc-800 bg-zinc-900/95 backdrop-blur-md shadow-xl overflow-hidden z-50">
              {isSearching ? (
                <div className="p-4 text-zinc-400 text-xs text-center flex items-center justify-center">
                  <div className="animate-spin rounded-full h-3 w-3 border-b border-zinc-400 mr-2" />
                  Searching all BSE companies...
                </div>
              ) : suggestions.length > 0 ? (
                <ul className="max-h-60 overflow-y-auto">
                  {suggestions.map((sug, idx) => (
                    <li key={idx}>
                      <button
                        onClick={() => handleSelectSuggestion(sug)}
                        className="w-full text-left px-4 py-2.5 hover:bg-zinc-800/80 transition-colors flex flex-col border-b border-zinc-800/20 last:border-0"
                      >
                        <span className="text-zinc-200 font-medium text-sm">
                          {sug.info}
                        </span>
                        <span className="text-zinc-500 text-xs mt-0.5">
                          Ticker: {sug.symbol} • Exchange: {sug.exchange}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="p-4 text-zinc-500 text-xs text-center">
                  No registered companies matching query.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Section: Global CTAs & Health Status */}
        <div className="flex items-center space-x-4 shrink-0">
          {/* Health indicator */}
          <div className="flex items-center space-x-2">
            <span className="relative flex h-2 w-2">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                systemHealth.available ? 'bg-emerald-400' : 'bg-red-400'
              }`}></span>
              <span className={`relative inline-flex rounded-full h-2 w-2 ${
                systemHealth.available ? 'bg-emerald-500' : 'bg-red-500'
              }`}></span>
            </span>
            <span className="text-xs text-zinc-500 font-mono hidden sm:inline">
              {systemHealth.available ? 'SYS_ONLINE' : 'SYS_OFFLINE'}
            </span>
          </div>

          {/* Upload Button */}
          <Button 
            variant="primary" 
            size="sm"
            onClick={() => setIsUploadOpen(true)}
            icon={FiUploadCloud}
          >
            Index Report
          </Button>

          <div className="hidden md:flex items-center gap-3 rounded-full border border-zinc-800 bg-zinc-900/70 px-2 py-1.5">
            {user?.picture ? (
              <img
                src={user.picture}
                alt={user.name || user.email}
                className="h-8 w-8 rounded-full border border-zinc-700 object-cover"
              />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-full border border-zinc-700 bg-violet-500/15 text-xs font-semibold text-violet-200">
                {user?.name?.charAt(0) || 'U'}
              </div>
            )}
            <div className="min-w-0">
              <p className="max-w-36 truncate text-sm font-medium text-zinc-100">
                {user?.name || 'Analyst'}
              </p>
              <p className="max-w-36 truncate text-xs text-zinc-500">
                {user?.email || 'Google account'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="rounded-full border border-zinc-800 p-2 text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-100"
              aria-label="Log out"
            >
              <FiLogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

      </div>

      {/* Upload modal */}
      <Modal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        title="Index Corporate Annual Report"
        size="lg"
      >
        <div className="flex flex-col space-y-4">
          <div className="flex border-b border-zinc-800">
            <button
              onClick={() => setUploadTab('discovery')}
              className={`pb-2 px-4 text-sm font-medium transition-all relative ${
                uploadTab === 'discovery' ? 'text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Web Discovery
              {uploadTab === 'discovery' && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-violet-400" />
              )}
            </button>
            <button
              onClick={() => setUploadTab('local')}
              className={`pb-2 px-4 text-sm font-medium transition-all relative ${
                uploadTab === 'local' ? 'text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Local PDF Ingestion
              {uploadTab === 'local' && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-violet-400" />
              )}
            </button>
          </div>

          <div className="py-2">
            {uploadTab === 'discovery' ? (
              <DiscoveryUpload onSuccess={() => setIsUploadOpen(false)} />
            ) : (
              <LocalUpload onSuccess={() => setIsUploadOpen(false)} />
            )}
          </div>
        </div>
      </Modal>
    </header>
  );
};

export default Navbar;
