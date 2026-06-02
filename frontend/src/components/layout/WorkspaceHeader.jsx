import { useState } from 'react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { deleteCompanyData } from '../../api/systemApi';
import { FiTrash2, FiFileText, FiDatabase, FiCheck, FiLoader, FiAlertTriangle } from 'react-icons/fi';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import Modal from '../ui/Modal';

const WorkspaceHeader = () => {
  const { 
    activeCompany, 
    activeYear, 
    activeCompanyTicker,
    workspaceStats, 
    workspaceSections,
    clearWorkspace,
    refreshStats
  } = useWorkspace();

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteSuccess, setDeleteSuccess] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  if (!activeCompany) return null;

  const handleDeletePurge = async () => {
    setIsDeleting(true);
    setDeleteError('');
    try {
      const response = await deleteCompanyData(activeCompany, activeYear);
      if (response && response.success) {
        setDeleteSuccess(true);
        setTimeout(() => {
          setIsDeleteOpen(false);
          setDeleteSuccess(false);
          clearWorkspace();
          refreshStats();
        }, 2000);
      } else {
        setDeleteError(response.error || 'Embeeding delete operation rejected by database.');
      }
    } catch (err) {
      setDeleteError(err.response?.data?.error || err.message || 'Failed embedding purge.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="w-full bg-zinc-950 border-b border-zinc-900 px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
      
      {/* Active Workspace Info */}
      <div className="flex flex-col space-y-1">
        <div className="flex items-center space-x-3">
          <h2 className="text-xl font-bold tracking-tight text-zinc-100 font-sans">
            {activeCompany}
          </h2>
          <Badge variant="accent">FY {activeYear}</Badge>
          {workspaceStats.status === 'loading' && (
            <div className="flex items-center space-x-1.5 text-zinc-500 text-xs font-mono">
              <FiLoader className="w-3 h-3 animate-spin text-violet-400" />
              <span>indexing...</span>
            </div>
          )}
        </div>
        <p className="text-xs text-zinc-500 font-mono">
          WORKSPACE TICKER: {activeCompanyTicker} • ACTIVE TERMINAL SESSION
        </p>
      </div>

      {/* Summary Stats & Actions */}
      <div className="flex items-center space-x-4">
        {/* Pages indicator */}
        {workspaceStats.totalPages && (
          <div className="flex items-center space-x-2 bg-zinc-900/60 border border-zinc-800/80 px-3 py-1.5 rounded-lg">
            <FiFileText className="w-4 h-4 text-zinc-400" />
            <span className="text-xs text-zinc-300 font-medium">
              {workspaceStats.totalPages} Pages
            </span>
          </div>
        )}

        {/* Sections count */}
        {workspaceSections.length > 0 && (
          <div className="flex items-center space-x-2 bg-zinc-900/60 border border-zinc-800/80 px-3 py-1.5 rounded-lg">
            <FiDatabase className="w-4 h-4 text-zinc-400" />
            <span className="text-xs text-zinc-300 font-medium">
              {workspaceSections.length} Sections Indexed
            </span>
          </div>
        )}

        {/* Purge embeddings trigger */}
        <Button
          variant="danger"
          size="sm"
          onClick={() => setIsDeleteOpen(true)}
          icon={FiTrash2}
          className="border-red-950/20 text-red-500/80 hover:text-red-400 hover:bg-red-950/25 transition-all text-xs"
        >
          Purge Data
        </Button>
      </div>

      {/* Embedding Purge Modal */}
      <Modal
        isOpen={isDeleteOpen}
        onClose={() => !isDeleting && setIsDeleteOpen(false)}
        title="Purge Vector Embeddings"
        size="sm"
      >
        <div className="flex flex-col items-center text-center py-4">
          {deleteSuccess ? (
            <>
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-emerald-950/20 border border-emerald-900/40 mb-4 animate-bounce">
                <FiCheck className="h-6 w-6 text-emerald-400" />
              </div>
              <h4 className="text-zinc-100 font-semibold text-base mb-1">
                Database Cleared
              </h4>
              <p className="text-zinc-500 text-xs leading-relaxed max-w-xs">
                All indexed corporate embeddings and vector tables for {activeCompany} have been deleted.
              </p>
            </>
          ) : (
            <>
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-red-950/20 border border-red-900/40 mb-4">
                <FiAlertTriangle className="h-6 w-6 text-red-400 animate-pulse" />
              </div>
              <h4 className="text-zinc-100 font-semibold text-base mb-1">
                Are you absolutely sure?
              </h4>
              <p className="text-zinc-400 text-xs leading-relaxed max-w-xs mb-6">
                This will delete all vectorized chunks, report layouts, and AI models for <strong>{activeCompany} (FY {activeYear})</strong>. This action is irreversible.
              </p>

              {deleteError && (
                <div className="w-full bg-red-950/25 border border-red-900/30 p-2.5 rounded-lg mb-4 text-left">
                  <span className="block text-[10px] font-mono text-red-400 font-bold uppercase mb-0.5">PURGE_ERROR</span>
                  <span className="text-[11px] text-red-300/90 font-mono leading-tight block">
                    {deleteError}
                  </span>
                </div>
              )}

              <div className="flex space-x-3 w-full">
                <Button
                  variant="secondary"
                  onClick={() => setIsDeleteOpen(false)}
                  disabled={isDeleting}
                  className="flex-1 text-xs"
                >
                  Cancel
                </Button>
                <Button
                  variant="danger"
                  onClick={handleDeletePurge}
                  disabled={isDeleting}
                  className="flex-1 text-xs"
                  icon={isDeleting ? FiLoader : FiTrash2}
                >
                  {isDeleting ? 'Purging...' : 'Purge DB'}
                </Button>
              </div>
            </>
          )}
        </div>
      </Modal>

    </div>
  );
};

export default WorkspaceHeader;
