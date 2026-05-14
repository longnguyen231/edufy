"use client";

import ContractsPageView from "@/src/app/admin/(admin)/contracts/ContractsPageView";

/**
 * Legacy wrapper to maintain compatibility with old imports.
 * Redirects to the new contracts admin view.
 */
const ContractManagementView = () => {
  return <ContractsPageView />;
};

export default ContractManagementView;
