import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWorkspace } from '../../context/WorkspaceContext';
import { FiSearch, FiFolder, FiArrowRight, FiDatabase } from 'react-icons/fi';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';

const Search = () => {
  const navigate = useNavigate();
  const { indexedCompanies, setWorkspace } = useWorkspace();
  const [filterQuery, setFilterQuery] = useState('');

  // Handle both string arrays and object arrays from various backend formats
  const normalizeCompanies = () => {
    if (!indexedCompanies) return [];
    return indexedCompanies.map(item => {
      if (typeof item === 'string') {
        return { name: item, year: '2024', symbol: item };
      }
      return {
        name: item.company_name || item.name || 'Unknown Corporate',
        year: item.year || '2024',
        symbol: item.symbol || item.company_name || 'UNK'
      };
    });
  };

  const companiesList = normalizeCompanies();

  const filteredCompanies = companiesList.filter(comp =>
    comp.name.toLowerCase().includes(filterQuery.toLowerCase()) ||
    comp.symbol.toLowerCase().includes(filterQuery.toLowerCase())
  );

  const handleOpenWorkspace = (comp) => {
    setWorkspace(comp.name, comp.year, comp.symbol);
    navigate(`/workspace/${encodeURIComponent(comp.name)}/${comp.year}/overview`);
  };

  return (
    <div className="max-w-5xl w-full mx-auto px-6 py-12 space-y-8 flex-1">
      
      {/* Title Header */}
      <div className="space-y-1.5">
        <h2 className="text-2xl font-bold tracking-tight text-zinc-100 font-sans">
          Quantix Corporate Registry
        </h2>
        <p className="text-xs text-zinc-500 font-mono">
          DIRECT FILE SYSTEMS INDEX • {companiesList.length} REPORTS VECTORIZED
        </p>
      </div>

      {/* Filter and Search Box */}
      <div className="relative group max-w-md">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
          <FiSearch className="h-4 w-4 text-zinc-500 group-focus-within:text-violet-400" />
        </div>
        <input
          type="text"
          placeholder="Filter indexed reports by corporate name..."
          value={filterQuery}
          onChange={(e) => setFilterQuery(e.target.value)}
          className="w-full bg-zinc-900/60 text-zinc-100 placeholder-zinc-500 pl-9 pr-4 py-2 border border-zinc-800 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-zinc-700 focus:border-zinc-700 transition-all"
        />
      </div>

      {/* Grid of Indexed Companies */}
      {filteredCompanies.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredCompanies.map((comp, idx) => (
            <Card
              key={idx}
              variant="interactive"
              onClick={() => handleOpenWorkspace(comp)}
              className="p-5 flex items-center justify-between"
            >
              <div className="flex items-center space-x-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-950 border border-zinc-900 flex-shrink-0">
                  <FiFolder className="h-5 w-5 text-violet-400" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-zinc-200 font-sans">
                    {comp.name}
                  </h4>
                  <div className="flex items-center space-x-2 mt-1">
                    <Badge variant="accent">FY {comp.year}</Badge>
                    <span className="text-[10px] font-mono text-zinc-500">
                      Ticker: {comp.symbol}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <div className="text-right hidden sm:block">
                  <span className="text-[10px] font-mono text-zinc-500 block">VECTOR STORAGE</span>
                  <span className="text-[10px] font-mono text-emerald-400 font-bold uppercase">active</span>
                </div>
                <div className="h-8 w-8 rounded-lg bg-zinc-950 border border-zinc-900/80 flex items-center justify-center text-zinc-400 group-hover:text-zinc-200">
                  <FiArrowRight className="w-4 h-4" />
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-16 text-center border border-zinc-900 rounded-2xl bg-zinc-900/20">
          <FiDatabase className="w-10 h-10 text-zinc-700 mb-3" />
          <h4 className="text-zinc-300 font-semibold text-sm">
            No Vectorized Reports Found
          </h4>
          <p className="text-zinc-500 text-xs max-w-sm mt-1 mb-6 leading-relaxed">
            There are no annual reports indexed in the workspace matching this keyword. Try searching for other tickers or indexing a new file.
          </p>
          <Button
            variant="glass"
            size="sm"
            onClick={() => navigate('/')}
            icon={FiSearch}
          >
            Index Your First Report
          </Button>
        </div>
      )}

    </div>
  );
};

export default Search;
