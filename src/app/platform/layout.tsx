'use client';

import { useEffect, useId, useState, type ReactNode } from 'react';

import { TOUCH_LAYOUT_QUERY } from '@constants';
import { useMediaQuery } from '@hooks';
import { CanvasSkeleton, ResolutionBar, Sidebar, Toolbar, Tour, useToolbar } from '@/components';
import { useCanvasStore } from '@/lib/stores';

import { EmptyCanvas } from './components/EmptyCanvas';
import { Settings, usePreferences } from './components/Settings';
import { SheetChrome } from './components/SheetChrome';
import { UserMenu } from './components/UserMenu';
import { WorkspaceSettings } from './components/WorkspaceSettings';
import { useBadgeAwards, useSidebarDrawer, useWorkspaceManager } from './hooks';

const WorkspaceLayout = ({ children }: { children: ReactNode }) => {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [workspaceSettingsId, setWorkspaceSettingsId] = useState<string | null>(null);
  const { preferences, updatePreference } = usePreferences();
  useBadgeAwards();

  useEffect(() => {
    document.documentElement.setAttribute('data-has-toolbar', '');

    return () => document.documentElement.removeAttribute('data-has-toolbar');
  }, []);

  const {
    workspaces,
    activeWorkspaceId,
    navItems,
    activeThreadId,
    activeThreadName,
    onWorkspaceSelect,
    onCreateWorkspace,
    onRenameWorkspace,
    onDeleteWorkspace,
    onLeaveWorkspace,
    onMoveWorkspace,
    onCreateThread,
    onCreateFolder,
    onDeleteItem,
    onRenameItem,
    onItemClick,
    onMoveItem,
    onBulkDelete,
    onBulkMove,
    onBulkDeleteWorkspaces,
    editingItemId,
    clearEditingItemId,
    editingWorkspaceId,
    clearEditingWorkspaceId,
    invitations,
    onAcceptInvitation,
    onDeclineInvitation,
    onWorkspacesChanged,
    loading,
  } = useWorkspaceManager();

  const isTouchLayout = useMediaQuery(TOUCH_LAYOUT_QUERY);
  const isCanvasLoaded = useCanvasStore((state) => state.threadId !== null && state.threadId === activeThreadId);

  const sidebarId = useId();
  const { isCompact, isSidebarHidden, isDrawerOpen, setIsDrawerOpen } = useSidebarDrawer();

  useEffect(() => {
    if (!isSidebarHidden) return;

    if (editingItemId) clearEditingItemId();
    if (editingWorkspaceId) clearEditingWorkspaceId();
  }, [isSidebarHidden, editingItemId, editingWorkspaceId, clearEditingItemId, clearEditingWorkspaceId]);

  const handleItemClick = (id: string) => {
    onItemClick(id);
    setIsDrawerOpen(false);
  };

  const handleEditingComplete = (isConfirmed: boolean) => {
    clearEditingItemId();
    if (isConfirmed && editingItemId && editingItemId === activeThreadId) setIsDrawerOpen(false);
  };

  const { groups, pendingGroups, shortcutGroups, activeTool, handleToolClick } = useToolbar(loading);

  const workspaceSettingsTarget = workspaces.find((workspace) => workspace.id === workspaceSettingsId);

  return (
    <div className="relative flex h-dvh w-full gap-[var(--shell-gap)] overflow-hidden bg-[color:var(--app-bg-tint)] pt-[calc(var(--shell-gap)+var(--safe-top))] pr-[calc(var(--shell-gap)+var(--safe-right))] pb-[calc(var(--shell-gap)+var(--safe-bottom))] pl-[calc(var(--shell-gap)+var(--safe-left))] transition-colors duration-200 ease-out [--shell-gap:clamp(0.5rem,1vw,0.75rem)] compact:bg-[color:var(--app-bg)] compact:p-0 compact:[--shell-gap:0px] narrow:flex-col">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 compact:hidden"
        style={{ backgroundImage: 'var(--app-atmosphere)' }}
      />
      <div aria-hidden className="app-grain pointer-events-none fixed inset-0 noise-texture compact:hidden" />
      <Sidebar
        id={sidebarId}
        isDrawerOpen={isDrawerOpen}
        onDrawerClose={() => setIsDrawerOpen(false)}
        loading={loading}
        items={navItems}
        workspaces={workspaces}
        activeWorkspaceId={activeWorkspaceId ?? undefined}
        activeItemId={activeThreadId}
        onItemClick={handleItemClick}
        onDeleteItem={onDeleteItem}
        onRenameItem={onRenameItem}
        onCreateThread={onCreateThread}
        onCreateFolder={onCreateFolder}
        onMoveItem={onMoveItem}
        onBulkDelete={onBulkDelete}
        onBulkMove={onBulkMove}
        onBulkDeleteWorkspaces={onBulkDeleteWorkspaces}
        editingItemId={isSidebarHidden ? null : editingItemId}
        onEditingComplete={handleEditingComplete}
        editingWorkspaceId={isSidebarHidden ? null : editingWorkspaceId}
        onWorkspaceEditingComplete={clearEditingWorkspaceId}
        onWorkspaceSelect={onWorkspaceSelect}
        onCreateWorkspace={onCreateWorkspace}
        onRenameWorkspace={onRenameWorkspace}
        onDeleteWorkspace={onDeleteWorkspace}
        onMoveWorkspace={onMoveWorkspace}
        onOpenWorkspaceSettings={setWorkspaceSettingsId}
        invitations={invitations}
        onAcceptInvitation={onAcceptInvitation}
        onDeclineInvitation={onDeclineInvitation}
        footer={<UserMenu onSettingsClick={() => setSettingsOpen(true)} />}
      />
      <main
        inert={isDrawerOpen}
        className="relative z-10 flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-[color:var(--border)] bg-[color:var(--app-bg)] shadow-[var(--shadow-modal)] compact:rounded-none compact:border-0 compact:pt-[var(--safe-top)] compact:shadow-none"
      >
        <SheetChrome
          workspaceName={workspaces.find((workspace) => workspace.id === activeWorkspaceId)?.name}
          threadName={activeThreadName ?? undefined}
          sidebarId={sidebarId}
          isSidebarOpen={isDrawerOpen}
          onOpenSidebar={isCompact ? () => setIsDrawerOpen(true) : undefined}
          status={isTouchLayout && isCanvasLoaded && <ResolutionBar isInline />}
        />
        <div className="relative min-h-0 flex-1">
          {children}
          {!loading && !activeThreadId && (
            <EmptyCanvas
              hasWorkspace={activeWorkspaceId !== null}
              onCreateThread={onCreateThread}
              onCreateWorkspace={onCreateWorkspace}
            />
          )}
          {loading && <CanvasSkeleton />}
        </div>
      </main>
      <div inert={isDrawerOpen} className="contents">
        <Toolbar
          threadId={activeThreadId ?? undefined}
          threadName={activeThreadName ?? undefined}
          groups={groups}
          pendingGroups={pendingGroups}
          shortcutGroups={shortcutGroups}
          activeTool={activeTool}
          onToolClick={handleToolClick}
        />
      </div>
      {settingsOpen && (
        <Settings
          onClose={() => setSettingsOpen(false)}
          preferences={preferences}
          updatePreference={updatePreference}
        />
      )}
      <Tour
        items={navItems}
        workspaceId={activeWorkspaceId}
        workspaceCount={workspaces.length}
        threadId={activeThreadId ?? null}
        isDrawerOpen={isDrawerOpen}
        onCreateExample={(name) => onCreateThread(undefined, name)}
        onDeleteExample={onDeleteItem}
        onSidebarChange={setIsDrawerOpen}
      />
      {workspaceSettingsTarget && (
        <WorkspaceSettings
          workspaceId={workspaceSettingsTarget.id}
          workspaceName={workspaceSettingsTarget.name}
          onRename={onRenameWorkspace}
          onLeave={onLeaveWorkspace}
          onWorkspacesChanged={onWorkspacesChanged}
          onClose={() => setWorkspaceSettingsId(null)}
        />
      )}
    </div>
  );
};

export default WorkspaceLayout;
