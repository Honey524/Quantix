import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWorkspace } from '../../context/WorkspaceContext';
import { processReport } from '../../api/reportApi';
import { FiUpload, FiFileText, FiCheckCircle, FiLoader, FiAlertTriangle } from 'react-icons/fi';
import Button from '../ui/Button';

const LocalUpload = ({ onSuccess }) => {
  const navigate = useNavigate();
  const { activeCompany, activeYear, setWorkspace, refreshStats } = useWorkspace();
  
  const [file, setFile] = useState(null);
  const [companyName, setCompanyName] = useState(activeCompany || '');
  const [year, setYear] = useState(activeYear || '2024');
  
  const [status, setStatus] = useState('idle'); // 'idle' | 'processing' | 'success' | 'error'
  const [stage, setStage] = useState(0); // 1: Parsing, 2: Classifying, 3: Vectorizing, 4: Storing
  const [errorMsg, setErrorMsg] = useState('');
  const [resultData, setResultData] = useState(null);

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.type === 'application/pdf') {
        setFile(droppedFile);
      } else {
        alert('Please drop a valid PDF report file.');
      }
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!file || !companyName.trim() || !year.trim()) return;

    setStatus('processing');
    setErrorMsg('');
    
    // Simulate progression of pipeline stages for amazing UI feel
    setStage(1); // Parsing PDF
    const interval = setInterval(() => {
      setStage(prev => {
        if (prev < 4) return prev + 1;
        return prev;
      });
    }, 4500);

    try {
      const data = await processReport(file, companyName.trim(), year.trim());
      clearInterval(interval);
      setStage(4); // Chroma storage complete
      
      if (data && data.available) {
        setStatus('success');
        setResultData(data);
        // Save to active workspace
        setWorkspace(data.company_name, data.year, data.company_name);
        refreshStats();
      } else {
        setStatus('error');
        setErrorMsg(data.error || 'Unknown parsing failure.');
      }
    } catch (err) {
      clearInterval(interval);
      setStatus('error');
      setErrorMsg(err.response?.data?.error || err.message || 'Network exception.');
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
        <form onSubmit={handleUploadSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono text-zinc-400 mb-1.5">
                COMPANY OR TICKER NAME
              </label>
              <input
                type="text"
                placeholder="e.g. Reliance, INFY"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                required
                className="w-full bg-zinc-950 text-zinc-100 placeholder-zinc-600 px-3.5 py-2 border border-zinc-800 rounded-lg text-sm focus:outline-none focus:border-zinc-700 focus:ring-1 focus:ring-zinc-700 transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-mono text-zinc-400 mb-1.5">
                REPORTING FISCAL YEAR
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

          <div
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            className="flex flex-col items-center justify-center border border-dashed border-zinc-800 hover:border-zinc-700 rounded-xl p-8 bg-zinc-950/40 text-center cursor-pointer transition-all relative group min-h-[160px]"
          >
            <input
              type="file"
              accept=".pdf"
              onChange={handleFileChange}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
            {file ? (
              <div className="flex flex-col items-center">
                <FiFileText className="w-8 h-8 text-violet-400 mb-2" />
                <span className="text-zinc-200 text-sm font-medium">
                  {file.name}
                </span>
                <span className="text-zinc-500 text-xs mt-1">
                  {(file.size / (1024 * 1024)).toFixed(2)} MB • PDF Document
                </span>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <FiUpload className="w-8 h-8 text-zinc-500 group-hover:text-zinc-400 mb-2 transition-colors" />
                <span className="text-zinc-300 text-sm font-medium">
                  Drag and drop annual report PDF
                </span>
                <span className="text-zinc-600 text-xs mt-1">
                  Supports size up to 40MB
                </span>
              </div>
            )}
          </div>

          <div className="flex justify-end pt-2">
            <Button
              type="submit"
              variant="primary"
              disabled={!file || !companyName.trim() || !year.trim()}
              className="w-full"
            >
              Parse & Index PDF Document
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
            Analyzing Document Pipeline
          </h4>
          <p className="text-zinc-500 text-xs max-w-sm mb-6 leading-relaxed">
            Running PDF extraction, semantic segment mapping, vector indexing and database population. Do not close this panel.
          </p>

          <div className="w-full max-w-xs space-y-3">
            {[
              { id: 1, label: 'Extracting Annual Report Text' },
              { id: 2, label: 'Mapping Section Structures via AI' },
              { id: 3, label: 'Generating Dynamic Vector Embeddings' },
              { id: 4, label: 'Populating Chroma Vector DB Collection' },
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
            Report Indexed Successfully
          </h4>
          <p className="text-zinc-500 text-xs max-w-sm mb-6 leading-relaxed">
            Corporate annual report for <strong>{resultData?.company_name} ({resultData?.year})</strong> is fully vectorized and parsed.
          </p>

          <div className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-4 mb-6 grid grid-cols-2 gap-4 text-left">
            <div>
              <span className="block text-[10px] font-mono text-zinc-500">PAGES INDEXED</span>
              <span className="text-sm font-semibold text-zinc-300 font-mono">
                {resultData?.total_pages} pages
              </span>
            </div>
            <div>
              <span className="block text-[10px] font-mono text-zinc-500">VECTOR CHUNKS CREATED</span>
              <span className="text-sm font-semibold text-zinc-300 font-mono">
                {resultData?.total_chunks} chunks
              </span>
            </div>
            <div className="col-span-2">
              <span className="block text-[10px] font-mono text-zinc-500">CLASSIFIED SECTIONS</span>
              <span className="text-xs text-zinc-400 font-sans mt-0.5 block truncate">
                {resultData?.available_sections?.join(', ')}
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
            Ingestion Pipeline Failed
          </h4>
          <p className="text-red-400/80 text-xs max-w-sm mb-6 leading-relaxed bg-red-950/20 border border-red-900/30 p-3 rounded-lg font-mono text-left">
            {errorMsg}
          </p>

          <Button variant="secondary" onClick={() => setStatus('idle')} className="w-full">
            Retry Ingestion
          </Button>
        </div>
      )}
    </div>
  );
};

export default LocalUpload;
