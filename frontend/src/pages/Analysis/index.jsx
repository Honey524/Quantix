import React, { useState, useEffect } from 'react';
import { useSearchParams, useParams } from 'react-router-dom';
import { useWorkspace } from '../../context/WorkspaceContext';
import { analyzeSection } from '../../api/analysisApi';
import { FiSliders, FiCpu, FiCheck, FiLoader, FiBookOpen, FiUpload, FiDatabase } from 'react-icons/fi';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import AIInsightBox from '../../components/ai/AIInsightBox';
import Modal from '../../components/ui/Modal';
import LocalUpload from '../../components/upload/LocalUpload';
import DiscoveryUpload from '../../components/upload/DiscoveryUpload';
import { formatSectionTitle } from '../../components/cards/sectionCardUtils';

const normalizeAnalysisResponse = (response, sectionId) => {
  if (response?.available === false) {
    return {
      available: true,
      section: sectionId,
      section_title: formatSectionTitle(sectionId),
      analysis: {
        raw_response: response.message || response.error || 'Analysis is currently unavailable for this section.',
      },
    };
  }

  if (response?.analysis || response?.result?.analysis) {
    return response;
  }

  return {
    available: true,
    section: sectionId,
    section_title: formatSectionTitle(sectionId),
    analysis: {
      raw_response: 'The analysis engine returned a partial response for this section.',
    },
  };
};

const Analysis = () => {
  const { company, year } = useParams();
  const {
    workspaceSections,
    activeCompany,
    activeYear,
    activeCompanyTicker,
    workspaceStats,
    loadWorkspaceDetails,
  } = useWorkspace();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedSection, setSelectedSection] = useState('');
  const [analysisCache, setAnalysisCache] = useState({}); // { sectionId: data }
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isOpenUpload, setIsOpenUpload] = useState(false);
  const [tabType, setTabType] = useState('discovery');

  const availableList = workspaceSections
    .filter((section) => section.available)
    .map((section) => section.section);

  useEffect(() => {
    if (!activeCompany || !activeYear) {
      return;
    }

    if (!workspaceSections.length && workspaceStats.status === 'idle') {
      loadWorkspaceDetails();
    }
  }, [activeCompany, activeYear, workspaceSections.length, workspaceStats.status, loadWorkspaceDetails]);

  useEffect(() => {
    if (!availableList.length) {
      setSelectedSection('');
      return;
    }

    const querySec = searchParams.get('section');
    if (querySec && availableList.includes(querySec)) {
      setSelectedSection(querySec);
      return;
    }

    setSelectedSection((current) => (
      current && availableList.includes(current) ? current : availableList[0]
    ));
  }, [availableList, searchParams]);

  // Run or retrieve cached section analysis
  const handleRunAnalysis = async (secId) => {
    const targetCompany = activeCompany || company;
    const targetYear = activeYear || year;

    if (!secId || !targetCompany || !targetYear) {
      return;
    }

    setSelectedSection(secId);
    setSearchParams({ section: secId });
    setErrorMsg('');

    if (analysisCache[secId]) {
      return;
    }

    setLoading(true);
    try {
      const response = await analyzeSection(targetCompany, targetYear, activeCompanyTicker, secId);
      const normalized = normalizeAnalysisResponse(response, secId);
      setAnalysisCache(prev => ({
        ...prev,
        [secId]: normalized,
      }));
    } catch (err) {
      console.error('AI section analysis failed', err);
      setAnalysisCache(prev => ({
        ...prev,
        [secId]: normalizeAnalysisResponse({
          available: false,
          error: err.response?.data?.error || err.message || 'Pipeline error running AI agent.',
        }, secId),
      }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedSection) {
      handleRunAnalysis(selectedSection);
    }
  }, [selectedSection]);

  const activeAnalysis = analysisCache[selectedSection] || null;

  return (
    <div className="space-y-6">
      
      {/* Header Info */}
      <div className="flex flex-col space-y-1.5 border-b border-zinc-900 pb-4">
        <div className="flex items-center space-x-2">
          <FiSliders className="w-5 h-5 text-violet-400" />
          <h2 className="text-lg font-semibold text-zinc-100 font-sans">
            AI Section Intelligence
          </h2>
        </div>
        <p className="text-xs text-zinc-500 font-mono">
          GEMINI COGNITIVE FINANCIAL ENGINE
        </p>
      </div>

      {/* Workspace Dual Pane OR Upload Prompt */}
      {availableList.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        
        {/* Left Side: Chapter list selector */}
        <div className="lg:col-span-1 space-y-3">
          <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider block mb-1">
            Uploaded Report Sections
          </span>
          <div className="space-y-2">
            {availableList.map((secId) => {
              // Check if classified in this specific report
              const reportSec = workspaceSections.find(ws => ws.section === secId);
              const isClassified = reportSec ? reportSec.available : false;
              const isSelected = selectedSection === secId;

              return (
                <button
                  key={secId}
                  disabled={!isClassified && !loading}
                  onClick={() => handleRunAnalysis(secId)}
                  className={`w-full text-left p-3 rounded-lg border text-xs font-mono transition-all flex items-center justify-between group ${
                    isSelected
                      ? 'bg-zinc-900 text-zinc-100 border-zinc-800 font-semibold shadow-sm'
                      : isClassified
                        ? 'bg-transparent text-zinc-400 border-zinc-900/60 hover:bg-zinc-900/40 hover:text-zinc-200'
                        : 'bg-transparent text-zinc-600 border-transparent cursor-not-allowed opacity-50'
                  }`}
                >
                  <span className="truncate pr-2">{formatSectionTitle(secId)}</span>
                  {isSelected ? (
                    loading ? (
                      <FiLoader className="w-3.5 h-3.5 text-violet-400 animate-spin flex-shrink-0" />
                    ) : (
                      <FiCheck className="w-3.5 h-3.5 text-violet-400 flex-shrink-0" />
                    )
                  ) : isClassified ? (
                    <div className="w-1.5 h-1.5 rounded-full bg-zinc-700 group-hover:bg-violet-400/80 transition-colors flex-shrink-0" />
                  ) : null}
                </button>
              );
            })}
            {availableList.length === 0 && (
              <div className="rounded-lg border border-dashed border-zinc-800 bg-zinc-900/10 p-4 text-xs font-mono text-zinc-500">
                Upload and process a report first. The analysis panel will use the classified sections from that report.
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Analytical Output */}
        <div className="lg:col-span-3 min-h-[400px]">
          {loading && !activeAnalysis ? (
            <div className="flex flex-col items-center justify-center py-24 text-center border border-zinc-900 rounded-2xl bg-zinc-900/10 min-h-[400px]">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-800 mb-4">
                <FiCpu className="h-6 w-6 text-violet-400 animate-spin" />
              </div>
              <h4 className="text-zinc-200 font-semibold text-sm">
                Generative AI Agent Assembling Insights
              </h4>
              <p className="text-zinc-500 text-xs max-w-sm mt-1 leading-relaxed">
                Loading classified section details, synthesizing textual summaries, computing fiscal ratios, and drafting red flag assessments. This takes about 10-15 seconds.
              </p>
            </div>
          ) : errorMsg ? (
            <div className="flex flex-col items-center justify-center py-20 text-center border border-dashed border-red-900/40 rounded-2xl bg-red-950/5 min-h-[400px]">
              <FiBookOpen className="w-8 h-8 text-red-500 mb-3" />
              <span className="text-red-400 text-sm font-mono font-medium">Intelligence Synthesis Failed</span>
              <p className="text-zinc-500 text-xs max-w-xs mt-1.5 leading-relaxed">
                {errorMsg}
              </p>
              <Button
                variant="glass"
                size="sm"
                className="mt-4"
                onClick={() => handleRunAnalysis(selectedSection)}
              >
                Retry Analysis Run
              </Button>
            </div>
          ) : activeAnalysis ? (
            <AIInsightBox analysisResult={activeAnalysis} />
          ) : (
            <div className="flex flex-col items-center justify-center py-24 text-center border border-zinc-900 rounded-2xl bg-zinc-900/5 min-h-[400px]">
              <FiSliders className="w-8 h-8 text-zinc-700 mb-2" />
              <span className="text-zinc-500 text-xs font-mono">Select a section to run AI analytics</span>
            </div>
          )}
        </div>

        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 text-center border border-dashed border-zinc-800 rounded-2xl bg-zinc-900/10">
          <FiDatabase className="w-10 h-10 text-zinc-600 mb-3" />
          <h4 className="text-zinc-300 font-semibold text-sm">
            No Documents Uploaded for Analysis
          </h4>
          <p className="text-zinc-500 text-xs max-w-md mt-1 mb-6 leading-relaxed">
            Please upload a corporate annual report PDF or search for public tickers online. Once processed, the AI engine will break it down into analyzable sections.
          </p>
          <Button
            variant="glass"
            size="sm"
            onClick={() => setIsOpenUpload(true)}
            icon={FiUpload}
          >
            Upload Corporate Report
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
              <DiscoveryUpload onSuccess={() => {
                setIsOpenUpload(false);
                loadWorkspaceDetails();
              }} />
            ) : (
              <LocalUpload onSuccess={() => {
                setIsOpenUpload(false);
                loadWorkspaceDetails();
              }} />
            )}
          </div>
        </div>
      </Modal>

    </div>
  );
};

export default Analysis;
