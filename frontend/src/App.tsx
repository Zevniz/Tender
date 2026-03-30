import { useState, useCallback } from 'react';
import { Search, GitCompareArrows, BarChart3, BookOpen } from 'lucide-react';
import { UserSelector } from './components/UserSelector';
import { SearchWorkspace } from './components/SearchWorkspace';
import { ComparisonView } from './components/ComparisonView';
import { MetricsView } from './components/MetricsView';
import { ScenarioWalkthrough } from './components/ScenarioWalkthrough';
import { ProfilePanel } from './components/ProfilePanel';
import { useSearch } from './hooks/useSearch';

type Tab = 'search' | 'comparison' | 'metrics' | 'scenarios';

const TABS: { key: Tab; label: string; icon: typeof Search }[] = [
  { key: 'search', label: 'Поиск', icon: Search },
  { key: 'comparison', label: 'Сравнение', icon: GitCompareArrows },
  { key: 'metrics', label: 'Метрики', icon: BarChart3 },
  { key: 'scenarios', label: 'Сценарии', icon: BookOpen },
];

export default function App() {
  const [userId, setUserId] = useState('user_procurement_01');
  const [activeTab, setActiveTab] = useState<Tab>('search');
  const [profileRefresh, setProfileRefresh] = useState(0);

  const {
    query,
    mode,
    results,
    loading,
    error,
    setMode,
    setQuery,
    search,
  } = useSearch(userId);

  const handleProfileUpdate = useCallback(() => {
    setProfileRefresh((n) => n + 1);
  }, []);

  const handleUserChange = useCallback((newUserId: string) => {
    setUserId(newUserId);
    setProfileRefresh((n) => n + 1);
  }, []);

  return (
    <div className="h-screen flex flex-col bg-surface-50">
      {/* Top bar */}
      <header className="flex-shrink-0 h-12 bg-white border-b border-surface-200 px-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded bg-accent-600 flex items-center justify-center">
            <span className="text-white text-sm font-bold">P</span>
          </div>
          <h1 className="text-sm font-semibold text-surface-800">Procurement Search</h1>
        </div>
        <UserSelector selectedUserId={userId} onSelect={handleUserChange} />
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Left content area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Tab navigation */}
          <nav className="flex-shrink-0 bg-white border-b border-surface-200 px-4">
            <div className="flex gap-0">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                      isActive
                        ? 'border-accent-600 text-accent-700'
                        : 'border-transparent text-surface-500 hover:text-surface-700 hover:border-surface-300'
                    }`}
                  >
                    <Icon size={16} />
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </nav>

          {/* Main content */}
          <main className="flex-1 overflow-y-auto p-4">
            <div className="max-w-4xl mx-auto">
              {activeTab === 'search' && (
                <SearchWorkspace
                  query={query}
                  mode={mode}
                  results={results}
                  loading={loading}
                  error={error}
                  userId={userId}
                  onQueryChange={setQuery}
                  onModeChange={setMode}
                  onSearch={search}
                  onProfileUpdate={handleProfileUpdate}
                />
              )}
              {activeTab === 'comparison' && (
                <ComparisonView
                  userId={userId}
                  onProfileUpdate={handleProfileUpdate}
                />
              )}
              {activeTab === 'metrics' && <MetricsView />}
              {activeTab === 'scenarios' && (
                <ScenarioWalkthrough
                  userId={userId}
                  onSwitchUser={handleUserChange}
                  onProfileUpdate={handleProfileUpdate}
                />
              )}
            </div>
          </main>
        </div>

        {/* Right sidebar: Profile panel */}
        <ProfilePanel userId={userId} refreshSignal={profileRefresh} />
      </div>
    </div>
  );
}
