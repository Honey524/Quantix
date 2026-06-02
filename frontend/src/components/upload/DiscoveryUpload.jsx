import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWorkspace } from '../../context/WorkspaceContext';
import { discoverAndProcess } from '../../api/reportApi';
import { FiGlobe, FiCheckCircle, FiLoader, FiAlertTriangle, FiCompass } from 'react-icons/fi';
import Button from '../ui/Button';

const DiscoveryUpload = ({ onSuccess }) => {
  const navigate = useNavigate();
  const { activeCompany, activeYear, setWorkspace, refreshStats } = useWorkspace();
  
  const [companyName, setCompanyName] = useState(activeCompany || '');
  const [year, setYear] = useState(activeYear || '2024');
  
  const [status, setStatus] = useState('idle'); // 'idle' | 'processing' | 'success' | 'error'
  const [stage, setStage] = useState(0); // 1: Searching, 2: Fetching PDF, 3: Classifying, 4: Embedding
  const [errorMsg, setErrorMsg] = useState('');
  const [resultData, setResultData] = useState(null);

  const handleDiscoverySubmit = async (e) => {
    e.preventDefault();
    if (!companyName.trim()) return;

    setStatus('processing');
    setErrorMsg('');
    
    // Simulate auto-discovery stages
    setStage(1); // Searching reports
    const timer1 = setTimeout(() => setStage(2), 3000); // Fetching PDF
    const timer2 = setTimeout(() => setStage(3), 7000); // AI Headings
    const timer3 = setTimeout(() => setStage(4), 11000); // Storing DB

    try {
      const data = await discoverAndProcess(companyName.trim(), year.trim());
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      setStage(4);
      
      if (data && data.available) {
        setStatus('success');
        setResultData(data);
        setWorkspace(data.company_name, data.year, data.company_name);
        refreshStats();
      } else {
        setStatus('error');
        setErrorMsg(data.error || 'Failed auto-discovering or downloading target report.');
      }
    } catch (err) {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      setStatus('error');
      setErrorMsg(err.response?.data?.error || err.message || 'Auto-discovery pipeline returned an error.');
    }
  };

  const handleOpenWorkspace = () => {
    if (onSuccess) onSuccess();
    navigate(`/workspace/${activeWorkspacePath(resultData.company_name)}/${resultData.year}/overview`);
  };

  const activeWorkspacePath = (name) => encodeURIComponent(name);

  return (
    <div className="space-y-4">
      {status === 'idle' && (
        <form onSubmit={handleDiscoverySubmit} className="space-y-4">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-mono text-zinc-400 mb-1.5">
                COMPANY OR CONGLOMERATE
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <FiGlobe className="h-4 w-4 text-zinc-500" />
                </div>
                <input
                  type="text"
                  placeholder="e.g. TCS, Reliance, Infosys, HDFC"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  required
                  className="w-full bg-zinc-950 text-zinc-100 placeholder-zinc-600 pl-9 pr-4 py-2 border border-zinc-800 rounded-lg text-sm focus:outline-none focus:border-zinc-700 focus:ring-1 focus:ring-zinc-700 transition-all"
                />
              </div>
              <p className="text-[10px] text-zinc-500 mt-1 font-mono">
                SEC/NSE Web Fetcher discovers & downloads public annual reports automatically
              </p>
            </div>

            <div>
              <label className="block text-xs font-mono text-zinc-400 mb-1.5">
                TARGET REPORT YEAR
              </label>
              <input
                type="text"
                placeholder="e.g. 2024"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                required
                className="w-full bg-zinc-950 text-zinc-100 placeholder-zinc-600 px-3.5 py-2 border border-zinc-800 rounded-lg text-sm focus:outline-none focus:border-zinc-700 focus:ring-1 focus:ring-zinc-700 transition-all"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button
              type="submit"
              variant="primary"
              disabled={!companyName.trim() || !year.trim()}
              className="w-full"
              icon={FiCompass}
            >
              Auto-Discover & Ingest Report
            </Button>
          </div>
        </form>
      )}

      {status === 'processing' && (
        <div className="flex flex-col items-center py-6 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-800 mb-4 animate-pulse">
            <FiLoader className="h-6 w-6 text-violet-400 animate-spin" />
          </div>
          
          <h4 className="text-zinc-200 font-semibold text-sm font-sans mb-1">
            Running Web Search & Ingestion
          </h4>
          <p className="text-zinc-500 text-xs max-w-sm mb-6 leading-relaxed">
            Searching regulatory sites, locating PDF, fetching, parsing, and vectorizing. This may take a minute.
          </p>

          <div className="w-full max-w-xs space-y-3">
            {[
              { id: 1, label: 'Querying Public Financial Registrars' },
              { id: 2, label: 'Downloading Report PDF (NSE/SEC Server)' },
              { id: 3, label: 'Parsing Sections & Classifying' },
              { id: 4, label: 'Creating Chromadb Embedding Collection' },
            ].map((s) => (
              <div key={s.id} className="flex items-center text-left">
                {stage > s.id ? (
                  <FiCheckCircle className="w-4 h-4 text-emerald-500 mr-3 flex-shrink-0" />
                ) : stage === s.id ? (
                  <FiLoader className="w-4 h-4 text-violet-400 animate-spin mr-3 flex-shrink-0" />
                ) : (
                  <div className="w-4 h-4 rounded-full border border-zinc-800 mr-3 flex-shrink-0" />
                )}
                <span className={`text-xs font-mono transition-colors ${
                  stage === s.id ? 'text-zinc-200 font-medium' : stage > s.id ? 'text-zinc-500' : 'text-zinc-600'
                }`}>
                  {s.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {status === 'success' && (
        <div className="flex flex-col items-center py-6 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-emerald-950/20 border border-emerald-900/40 mb-4">
            <FiCheckCircle className="h-6 w-6 text-emerald-400" />
          </div>

          <h4 className="text-zinc-100 font-semibold text-base mb-1">
            Discovery Ingestion Complete
          </h4>
          <p className="text-zinc-500 text-xs max-w-sm mb-6 leading-relaxed">
            Report discovered for <strong>{resultData?.company_name}</strong> and successfully loaded.
          </p>

          <div className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-4 mb-6 grid grid-cols-2 gap-4 text-left">
            <div className="col-span-2">
              <span className="block text-[10px] font-mono text-zinc-500">REPORT DOCUMENT TITLE</span>
              <span className="text-xs font-semibold text-zinc-300 font-sans block truncate mt-0.5">
                {resultData?.report_title || `${resultData?.company_name} Annual Report FY ${resultData?.year}`}
              </span>
            </div>
            <div>
              <span className="block text-[10px] font-mono text-zinc-500">TOTAL PAGES PARSED</span>
              <span className="text-sm font-semibold text-zinc-300 font-mono">
                {resultData?.total_pages} pages
              </span>
            </div>
            <div>
              <span className="block text-[10px] font-mono text-zinc-500">INDEXED VECTOR CHUNKS</span>
              <span className="text-sm font-semibold text-zinc-300 font-mono">
                {resultData?.total_chunks} chunks
              </span>
            </div>
          </div>

          <Button variant="primary" onClick={handleOpenWorkspace} className="w-full">
            Enter Workspace
          </Button>
        </div>
      )}

      {status === 'error' && (
        <div className="flex flex-col items-center py-6 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-red-950/20 border border-red-900/40 mb-4">
            <FiAlertTriangle className="h-6 w-6 text-red-400" />
          </div>

          <h4 className="text-zinc-100 font-semibold text-base mb-1">
            Discovery Process Aborted
          </h4>
          <p className="text-red-400/80 text-xs max-w-sm mb-6 leading-relaxed bg-red-950/20 border border-red-900/30 p-3 rounded-lg font-mono text-left">
            {errorMsg}
          </p>

          <Button variant="secondary" onClick={() => setStatus('idle')} className="w-full">
            Retry Discovery
          </Button>
        </div>
      )}
    </div>
  );
};

export default DiscoveryUpload;
