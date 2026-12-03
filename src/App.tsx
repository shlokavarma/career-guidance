import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout.tsx';
import { OnboardingView } from './components/OnboardingView.tsx';
import { CareerProvider, useCareer } from './context/CareerContext.tsx';
import { AgentPage } from './pages/AgentPage.tsx';
import { BuildPage } from './pages/BuildPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { DiscoverPage } from './pages/DiscoverPage.tsx';
import { IdentityPage } from './pages/IdentityPage.tsx';
import { LearnPage } from './pages/LearnPage.tsx';
import { LiveTranslatePage } from './pages/LiveTranslatePage.tsx';
import { OpportunitiesPage } from './pages/OpportunitiesPage.tsx';
import { PortfolioPage } from './pages/PortfolioPage.tsx';

function AppShell() {
  const { mode } = useCareer();

  if (!mode) {
    return <OnboardingView isStandaloneGate />;
  }

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/discover" element={<DiscoverPage />} />
        <Route path="/learn" element={<LearnPage />} />
        <Route path="/roadmap" element={<LearnPage />} />
        <Route path="/build" element={<BuildPage />} />
        <Route path="/portfolio" element={<PortfolioPage />} />
        <Route path="/opportunities" element={<OpportunitiesPage />} />
        <Route path="/jobs" element={<OpportunitiesPage />} />
        <Route path="/interview" element={<OpportunitiesPage />} />
        <Route path="/profile" element={<IdentityPage />} />
        <Route path="/identity" element={<IdentityPage />} />
        <Route path="/agent" element={<AgentPage />} />
        <Route path="/translate" element={<LiveTranslatePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}

export default function App() {
  return (
    <CareerProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </CareerProvider>
  );
}
