import * as React from 'react'
import { Plus, RotateCcw } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useContentStudio } from '@/modules/content/hooks/use-content-studio'
import { ContentOverviewTab } from '@/modules/content/components/content-overview-tab'
import { ContentPlannerTab } from '@/modules/content/components/content-planner-tab'
import { ContentCalendarTab } from '@/modules/content/components/content-calendar-tab'
import { ContentResearchTab } from '@/modules/content/components/content-research-tab'
import { ContentChannelsTab } from '@/modules/content/components/content-channels-tab'
import { ContentDetailDrawer } from '@/modules/content/components/content-detail-drawer'
import { NewContentModal } from '@/modules/content/components/new-content-modal'
import type { ContentStatus, ContentStudioTab } from '@/modules/content/types/content-studio'

const TABS: Array<{ id: ContentStudioTab; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'planner', label: 'Planner' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'research', label: 'Research & Ideas' },
  { id: 'channels', label: 'Channels' },
]

export const ContentStudioPage = () => {
  const {
    state,
    isLiveSupabase,
    syncError,
    createContent,
    updateContent,
    moveContentStatus,
    deleteContent,
    saveDraftVersion,
    addComment,
    recordPublication,
    createDerivative,
    addResearchNote,
    promoteNoteToContent,
    createChannel,
    updateChannel,
    deleteChannel,
    resetDemoData,
  } = useContentStudio()

  const [activeTab, setActiveTab] = React.useState<ContentStudioTab>('planner')
  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const [newModalOpen, setNewModalOpen] = React.useState(false)
  const [newDefaultStatus, setNewDefaultStatus] = React.useState<ContentStatus>('Idea')

  const openNewModal = (defaultStatus: ContentStatus = 'Idea') => {
    setNewDefaultStatus(defaultStatus)
    setNewModalOpen(true)
  }

  return (
    <div className="flex min-h-screen flex-col bg-transparent">
      {/* Sticky Top Bar */}
      <header className="sticky top-0 z-20 mx-4 mt-4 glass-surface rounded-[26px] px-5 pt-3.5 pb-2.5 md:mx-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="text-[16px] font-semibold tracking-[-0.02em] text-[#0F172A]">
              Content Studio
            </h1>
            <span className="hidden h-3.5 w-px bg-white/[0.1] sm:block" aria-hidden="true" />
            <span className="hidden text-[12px] text-[#64748B] sm:inline">
              GrowthLift Studio
            </span>
            <span
              className={cn(
                'rounded-full px-2.5 py-0.5 text-[10px] font-semibold ring-1',
                isLiveSupabase
                  ? 'bg-emerald-50 text-emerald-700 ring-emerald-200/80'
                  : 'bg-zinc-100 text-zinc-600 ring-zinc-200/80',
              )}
            >
              {isLiveSupabase ? 'Live · Supabase' : 'Local demo data'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {!isLiveSupabase && (
              <button
                type="button"
                onClick={resetDemoData}
                title="Reset sample data"
                className="inline-flex h-[30px] items-center gap-1.5 glass-surface rounded-[24px] px-2.5 text-[11px] font-medium text-[#475569] transition-colors hover:border-[#CBD5E1] hover:text-[#0F172A]"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span className="hidden sm:inline">Reset</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => openNewModal('Idea')}
              className="inline-flex h-[30px] items-center gap-1.5 rounded-md bg-brand-navy px-3.5 text-[11px] font-semibold text-white shadow-sm transition-colors hover:bg-brand-navy/90"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2.25} />
              <span>New Content</span>
            </button>
          </div>
        </div>

        {/* Module Tabs */}
        <nav aria-label="Content Studio sections" className="flex items-center gap-1 overflow-x-auto">
          {TABS.map((tab) => {
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'whitespace-nowrap rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-all mb-1',
                  active
                    ? 'bg-brand-navy text-white shadow-sm'
                    : 'text-zinc-600 hover:bg-white/75 hover:text-brand-navy',
                )}
              >
                {tab.label}
              </button>
            )
          })}
        </nav>
      </header>

      {/* Main Content */}
      <div className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 md:px-6">
        {syncError && (
          <div className="mb-4 rounded-2xl bg-rose-50 px-4 py-2.5 text-[12px] font-medium text-rose-700 ring-1 ring-rose-200/80">
            Supabase sync error: {syncError}
          </div>
        )}
        {activeTab === 'overview' && (
          <ContentOverviewTab
            state={state}
            onOpenItem={setSelectedId}
            onNavigateTab={setActiveTab}
            onNewContent={() => openNewModal('Idea')}
          />
        )}
        {activeTab === 'planner' && (
          <ContentPlannerTab
            state={state}
            onOpenItem={setSelectedId}
            onMoveStatus={(id, status) => moveContentStatus(id, status)}
            onNewContent={openNewModal}
          />
        )}
        {activeTab === 'calendar' && (
          <ContentCalendarTab state={state} onOpenItem={setSelectedId} />
        )}
        {activeTab === 'research' && (
          <ContentResearchTab
            state={state}
            onAddNote={addResearchNote}
            onPromote={(noteId, channelId) => {
              const created = promoteNoteToContent(noteId, channelId)
              if (created) setSelectedId(created.id)
            }}
            onOpenItem={setSelectedId}
          />
        )}
        {activeTab === 'channels' && (
          <ContentChannelsTab
            state={state}
            onCreateChannel={createChannel}
            onToggleStatus={(id, status) => updateChannel(id, { status })}
            onDeleteChannel={deleteChannel}
          />
        )}
      </div>

      {/* Modals & Drawers */}
      <NewContentModal
        open={newModalOpen}
        channels={state.channels}
        defaultStatus={newDefaultStatus}
        onClose={() => setNewModalOpen(false)}
        onCreate={(input) => {
          const item = createContent(input)
          setSelectedId(item.id)
        }}
      />

      <ContentDetailDrawer
        itemId={selectedId}
        state={state}
        onClose={() => setSelectedId(null)}
        onSelectItem={setSelectedId}
        onUpdate={updateContent}
        onDelete={deleteContent}
        onSaveVersion={saveDraftVersion}
        onAddComment={addComment}
        onRecordPublication={recordPublication}
        onCreateDerivative={createDerivative}
      />
    </div>
  )
}
