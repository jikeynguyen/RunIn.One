import React, { Suspense, lazy } from 'react';
import { AppShell } from './components/layout/AppShell';
import { DemoProvider, useDemo } from './context/DemoContext';
import { AiCoworkerWorkspace } from './pages/AiCoworkerWorkspace';
import { OverviewPage } from './pages/OverviewPage';
import { PresentationPage } from './pages/PresentationPage';
const HowItWorksPage = lazy(() =>
  import('./pages/HowItWorksPage').then((m) => ({ default: m.HowItWorksPage })),
);
const WorkdaySimulatorPage = lazy(() =>
  import('./pages/WorkdaySimulatorPage').then((m) => ({ default: m.WorkdaySimulatorPage })),
);
const BiddingWorkspace = lazy(() =>
  import('./pages/BiddingWorkspace').then((m) => ({ default: m.BiddingWorkspace })),
);
const ExecutiveDashboard = lazy(() =>
  import('./pages/ExecutiveDashboard').then((m) => ({ default: m.ExecutiveDashboard })),
);
const SalesZaloWorkspace = lazy(() =>
  import('./pages/SalesZaloWorkspace').then((m) => ({ default: m.SalesZaloWorkspace })),
);
const AccountingOpsWorkspace = lazy(() =>
  import('./pages/AccountingOpsWorkspace').then((m) => ({ default: m.AccountingOpsWorkspace })),
);
const CatalogPage = lazy(() =>
  import('./pages/CatalogPage').then((m) => ({ default: m.CatalogPage })),
);
const KnowledgeBasePage = lazy(() =>
  import('./pages/KnowledgeBasePage').then((m) => ({ default: m.KnowledgeBasePage })),
);
const IntegrationGovernance = lazy(() =>
  import('./pages/IntegrationGovernance').then((m) => ({ default: m.IntegrationGovernance })),
);
const RoiImpactPage = lazy(() =>
  import('./pages/RoiImpactPage').then((m) => ({ default: m.RoiImpactPage })),
);
const CapabilitiesPage = lazy(() =>
  import('./pages/CapabilitiesPage').then((m) => ({ default: m.CapabilitiesPage })),
);

const PageLoader: React.FC = () => (
  <div className="space-y-4 animate-pulse py-4">
    <div className="h-8 w-64 bg-slate-200/80 rounded-xl" />
    <div className="h-44 w-full bg-slate-200/60 rounded-2xl" />
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="h-48 bg-slate-200/60 rounded-2xl" />
      <div className="h-48 bg-slate-200/60 rounded-2xl" />
    </div>
  </div>
);

const ActiveView: React.FC = () => {
  const { activeTab } = useDemo();

  const renderPage = () => {
    switch (activeTab) {
      case 'presentation':
        return <PresentationPage />;
      case 'overview':
        return <OverviewPage />;
      case 'workspace':
        return <AiCoworkerWorkspace />;
      case 'how-it-works':
        return <HowItWorksPage />;
      case 'workday':
        return <WorkdaySimulatorPage />;
      case 'bidding':
        return <BiddingWorkspace />;
      case 'executive':
        return <ExecutiveDashboard />;
      case 'sales':
        return <SalesZaloWorkspace />;
      case 'accounting':
        return <AccountingOpsWorkspace />;
      case 'catalog':
        return <CatalogPage />;
      case 'knowledge':
        return <KnowledgeBasePage />;
      case 'integration':
        return <IntegrationGovernance />;
      case 'roi':
        return <RoiImpactPage />;
      case 'capabilities':
        return <CapabilitiesPage />;
      default:
        return <PresentationPage />;
    }
  };

  return <Suspense fallback={<PageLoader />}>{renderPage()}</Suspense>;
};

export function App() {
  return (
    <DemoProvider>
      <AppShell>
        <ActiveView />
      </AppShell>
    </DemoProvider>
  );
}

export default App;
