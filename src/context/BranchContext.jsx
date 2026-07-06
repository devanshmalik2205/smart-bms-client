/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { fetchBranchConfig } from '../config/workforceConfig';

const BranchContext = createContext({
  branches: [],
  loadingBranches: false,
  loadBranches: async () => {},
  getAssignedBranch: () => null,
});

export const BranchProvider = ({ children, user }) => {
  const [branches, setBranches] = useState([]);
  const [loadingBranches, setLoadingBranches] = useState(false);

  const loadBranches = useCallback(async (orgId) => {
    setLoadingBranches(true);
    try {
      const targetOrg = orgId || user?.orgId || 'all';
      const data = await fetchBranchConfig(targetOrg);
      setBranches(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load branches in BranchContext:', err);
      setBranches([]);
    } finally {
      setLoadingBranches(false);
    }
  }, [user]);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (user) {
      loadBranches(user.orgId);
    } else {
      setBranches([]);
    }
  }, [user, loadBranches]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const getAssignedBranch = useCallback((branchId) => {
    if (!branches || branches.length === 0) return null;
    const targetId = Number(branchId || user?.branch_id || user?.branchId || 1);
    return branches.find((b) => Number(b.branch_id) === targetId) || branches[0] || null;
  }, [branches, user]);

  return (
    <BranchContext.Provider value={{ branches, loadingBranches, loadBranches, getAssignedBranch }}>
      {children}
    </BranchContext.Provider>
  );
};

export const useBranches = () => useContext(BranchContext);
