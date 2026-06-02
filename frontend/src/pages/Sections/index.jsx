import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useWorkspace } from '../../context/WorkspaceContext';
import { FiUpload, FiDatabase, FiDownload, FiFileText } from 'react-icons/fi';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import LocalUpload from '../../components/upload/LocalUpload';
import DiscoveryUpload from '../../components/upload/DiscoveryUpload';
import { getStockData } from '../../api/systemApi';

const Sections = () => {
  const { company, year } = useParams();
  const { activeCompany, activeCompanyTicker } = useWorkspace();

  const [isOpenUpload, setIsOpenUpload] = useState(false);
  const [tabType, setTabType] = useState('discovery'); // 'local' | 'discovery'
  const [companyData, setCompanyData] = useState(null);
  const [loadingDocs, setLoadingDocs] = useState(false);

  useEffect(() => {
    const query = activeCompanyTicker || activeCompany || company;
    if (!query) return;

    const loadCompanyData = async () => {
      setLoadingDocs(true);
      try {
        const response = await getStockData(query);
        setCompanyData(response);
      } catch (err) {
        console.error('Failed to load company documents in sections', err);
      } finally {
        setLoadingDocs(false);
      }
    };

    loadCompanyData();
  }, [company, activeCompany, activeCompanyTicker]);



  const documentItems = companyData?.documents
    ? [
        ...(companyData.documents.annual_reports || []),
        ...(companyData.documents.integrated_filings || []),
        ...(companyData.documents.results_links || []),
      ]
    : [];

  return (
    <div className="space-y-6">
      
      {/* Header Info */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-zinc-900 pb-4 space-y-3 sm:space-y-0">
        <div className="flex flex-col space-y-1.5">
          <div className="flex items-center space-x-2">
            <FiFileText className="w-5 h-5 text-violet-400" />
            <h2 className="text-lg font-semibold text-zinc-100 font-sans">
              Source Documents & Filings
            </h2>
          </div>
          <p className="text-xs text-zinc-500 font-mono">
            OFFICIAL ANNUAL REPORTS & REGULATORY FILINGS
          </p>
        </div>
        
        {/* Top-Right Upload trigger */}
        <Button
          variant="primary"
          size="sm"
          onClick={() => setIsOpenUpload(true)}
          icon={FiUpload}
          className="font-mono text-xs tracking-wider"
        >
          Upload Report
        </Button>
      </div>

      {/* Main Content Area */}
      {loadingDocs ? (
        <div className="flex items-center justify-center py-20">
          <div className="flex items-center space-x-2 text-zinc-500 text-sm font-mono">
            <div className="w-4 h-4 rounded-full border-2 border-t-transparent border-violet-500 animate-spin" />
            <span>Retrieving filing data...</span>
          </div>
        </div>
      ) : companyData?.documents ? (
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-zinc-200 font-sans">
                {companyData.documents.heading || 'Filing Reports'}
              </h3>
              <p className="mt-1 text-xs text-zinc-500 font-mono">
                SECURED PUBLIC DISCLOSURE ARCHIVE
              </p>
            </div>
            {companyData.documents.quote_url && (
              <a
                href={companyData.documents.quote_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/30 px-4 py-2 text-xs text-violet-300 transition hover:bg-violet-500/10"
              >
                <FiDownload className="h-3.5 w-3.5" />
                Open source
              </a>
            )}
          </div>
          
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {documentItems.map((item, index) => (
              <a
                key={`${item.title}-${index}`}
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl border border-zinc-900 bg-zinc-950/20 p-4 transition-all hover:border-violet-500/40 hover:bg-zinc-900/40 animate-fadeIn"
              >
                <p className="text-[9px] font-mono uppercase tracking-[0.2em] text-violet-400">
                  {item.type || 'Filing'}
                </p>
                <p className="mt-2 text-sm font-semibold text-zinc-200 truncate">
                  {item.title || 'Report File'}
                </p>
                <p className="mt-1 text-xs text-zinc-400">
                  {item.subtitle || 'Filing document detail'}
                </p>
                {item.meta && (
                  <p className="mt-3 text-[10px] text-zinc-500 font-mono">
                    {item.meta}
                  </p>
                )}
              </a>
            ))}
            {documentItems.length === 0 && (
              <div className="col-span-full rounded-xl border border-zinc-900/60 bg-zinc-950/20 p-8 text-xs text-zinc-500 text-center font-mono">
                No indexing documents found for this workspace.
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 text-center border border-dashed border-zinc-800 rounded-2xl bg-zinc-900/10">
          <FiDatabase className="w-10 h-10 text-zinc-650 mb-3" />
          <h4 className="text-zinc-300 font-semibold text-sm">
            No Workspace Report Available
          </h4>
          <p className="text-zinc-500 text-xs max-w-sm mt-1 mb-6 leading-relaxed">
            There are no documents available. Please click below to upload a corporate annual report PDF or search for public tickers online.
          </p>
          <Button
            variant="glass"
            size="sm"
            onClick={() => setIsOpenUpload(true)}
            icon={FiUpload}
          >
            Upload Your First Report
          </Button>
        </div>
      )}

      {/* Upload/Index Dialogue Modal */}
      <Modal
        isOpen={isOpenUpload}
        onClose={() => setIsOpenUpload(false)}
        title="Index Corporate Annual Report"
        size="lg"
      >
        <div className="flex flex-col space-y-4">
          <div className="flex border-b border-zinc-800">
            <button
              onClick={() => setTabType('discovery')}
              className={`pb-2 px-4 text-sm font-medium transition-all relative ${
                tabType === 'discovery' ? 'text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Web Discovery
              {tabType === 'discovery' && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-violet-400" />
              )}
            </button>
            <button
              onClick={() => setTabType('local')}
              className={`pb-2 px-4 text-sm font-medium transition-all relative ${
                tabType === 'local' ? 'text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Local PDF Ingestion
              {tabType === 'local' && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-violet-400" />
              )}
            </button>
          </div>

          <div className="py-2">
            {tabType === 'discovery' ? (
              <DiscoveryUpload onSuccess={() => setIsOpenUpload(false)} />
            ) : (
              <LocalUpload onSuccess={() => setIsOpenUpload(false)} />
            )}
          </div>
        </div>
      </Modal>

    </div>
  );
};

export default Sections;
