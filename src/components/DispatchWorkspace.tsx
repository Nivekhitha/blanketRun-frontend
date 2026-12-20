import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  LogOut,
  MapPinPlus,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  RefreshCw,
} from 'lucide-react';
import {
  claimTask,
  createPin,
  createTask,
  getPins,
  getTasks,
  updateTaskStatus,
} from '../api';
import {
  applyDeliveryToPins,
  buildWorkspaceSearchParams,
  computeWorkspaceStats,
  filterTasksForView,
  parseWorkspaceSearchParams,
} from '../rules';
import {
  DispatchApiError,
  type CognitoUser,
  type CreatePinInput,
  type CreateTaskInput,
  type PanelView,
  type Pin,
  type PinType,
  type Task,
  type TaskFilter,
} from '../types';
import { AddPinForm } from './AddPinForm';
import { CreateTaskForm } from './CreateTaskForm';
import { DispatchMap } from './DispatchMap';
import { PinDetailCard } from './PinDetailCard';
import { TaskList } from './TaskList';
import { Button } from './ui/Button';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { EmptyState } from './ui/EmptyState';
import { useToast } from './ui/Toast';

interface DispatchWorkspaceProps {
  user: CognitoUser;
  onSignOut: () => void;
}

export function DispatchWorkspace({ user, onSignOut }: DispatchWorkspaceProps) {
  const { pushToast } = useToast();

  // Initialize URL-synced workspace state
  const initialUrlState = useMemo(
    () => parseWorkspaceSearchParams(window.location.search, user.role),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user.role]
  );

  const [pins, setPins] = useState<Pin[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [selectedPinID, setSelectedPinID] = useState<string | null>(
    initialUrlState.pinID
  );
  const [filter, setFilter] = useState<TaskFilter>(initialUrlState.filter);
  const [view, setView] = useState<PanelView>(initialUrlState.view);
  const [focusedTaskID, setFocusedTaskID] = useState<string | null>(null);

  // Add Pin draft state
  const [draftPinType, setDraftPinType] = useState<PinType>('SUPPLY');
  const [draftCoords, setDraftCoords] = useState<{ lat: number; lng: number } | null>({
    lat: 12.9896,
    lng: 80.2206,
  });

  // Pre-filled pin when launching Create Task from Pin Detail
  const [prefillSupplyPinID, setPrefillSupplyPinID] = useState<string | undefined>(undefined);
  const [prefillNeedPinID, setPrefillNeedPinID] = useState<string | undefined>(undefined);

  // Responsive panel / sheet states
  const [tabletPanelOpen, setTabletPanelOpen] = useState(true);
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(false);

  // Mutation busy states
  const [savingPin, setSavingPin] = useState(false);
  const [savingTask, setSavingTask] = useState(false);
  const [busyTaskIds, setBusyTaskIds] = useState<Record<string, boolean>>({});
  const [pendingDeliverTask, setPendingDeliverTask] = useState<Task | null>(null);
  const [delivering, setDelivering] = useState(false);

  // Keep refs to avoid stale closures during rollbacks
  const pinsRef = useRef(pins);
  const tasksRef = useRef(tasks);
  pinsRef.current = pins;
  tasksRef.current = tasks;

  // Sync URL query params cleanly without creating noisy history stacks
  useEffect(() => {
    const nextSearch = buildWorkspaceSearchParams({
      pinID: selectedPinID,
      filter,
      view,
    });
    const nextUrl = `${window.location.pathname}${nextSearch}`;
    if (window.location.search !== nextSearch) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [selectedPinID, filter, view]);

  // React to manual browser navigation
  useEffect(() => {
    function handlePopState() {
      const next = parseWorkspaceSearchParams(window.location.search, user.role);
      setSelectedPinID(next.pinID);
      setFilter(next.filter);
      setView(next.view);
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [user.role]);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setLoadError(null);

    try {
      const [nextPins, nextTasks] = await Promise.all([getPins(), getTasks()]);
      setPins(nextPins);
      setTasks(nextTasks);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to load pins and tasks right now.';
      setLoadError(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  const stats = useMemo(() => computeWorkspaceStats(pins, tasks), [pins, tasks]);
  const visibleTasks = useMemo(
    () => filterTasksForView(tasks, filter, user.sub),
    [tasks, filter, user.sub]
  );

  const selectedPin = useMemo(
    () => (selectedPinID ? pins.find((p) => p.pinID === selectedPinID) ?? null : null),
    [pins, selectedPinID]
  );

  const openPanelForAction = useCallback((nextView: PanelView) => {
    setView(nextView);
    setTabletPanelOpen(true);
    setMobileSheetExpanded(true);
  }, []);

  const handleSelectPin = useCallback(
    (pinID: string) => {
      setSelectedPinID(pinID);
      if (view !== 'add-pin') {
        openPanelForAction('pin-detail');
      }
    },
    [view, openPanelForAction]
  );

  const handlePickCoords = useCallback((lat: number, lng: number) => {
    setDraftCoords({ lat, lng });
  }, []);

  const handleCreatePin = useCallback(
    async (input: CreatePinInput) => {
      const tempID = `PIN-TEMP-${Date.now()}`;
      const optimisticPin: Pin = {
        pinID: tempID,
        type: input.type,
        name: input.name.trim(),
        lat: Number(input.lat.toFixed(5)),
        lng: Number(input.lng.toFixed(5)),
        quantity: input.quantity,
      };

      const prevPins = pinsRef.current;
      setSavingPin(true);
      setPins((current) => [...current, optimisticPin]);

      try {
        const savedPin = await createPin(input);
        setPins((current) =>
          current.map((p) => (p.pinID === tempID ? savedPin : p))
        );
        setSelectedPinID(savedPin.pinID);
        setView('pin-detail');
        pushToast({
          variant: 'success',
          title: `Added ${savedPin.name}`,
          description: `${savedPin.quantity} blankets recorded at ${savedPin.pinID}.`,
        });
      } catch (err) {
        setPins(prevPins);
        pushToast({
          variant: 'error',
          title: 'Could not save pin',
          description:
            err instanceof Error ? err.message : 'Please try again.',
        });
        throw err;
      } finally {
        setSavingPin(false);
        await loadData(true);
      }
    },
    [loadData, pushToast]
  );

  const handleCreateTask = useCallback(
    async (input: CreateTaskInput) => {
      const tempID = `TSK-TEMP-${Date.now()}`;
      const optimisticTask: Task = {
        taskID: tempID,
        supplyPinId: input.supplyPinId,
        needPinId: input.needPinId,
        quantity: input.quantity,
        status: 'OPEN',
      };

      const prevTasks = tasksRef.current;
      setSavingTask(true);
      setTasks((current) => [optimisticTask, ...current]);

      try {
        const savedTask = await createTask(input);
        setTasks((current) =>
          current.map((t) => (t.taskID === tempID ? savedTask : t))
        );
        setView('tasks');
        setFilter('all');
        setPrefillSupplyPinID(undefined);
        setPrefillNeedPinID(undefined);
        pushToast({
          variant: 'success',
          title: `Created ${savedTask.taskID}`,
          description: `${savedTask.quantity} blankets ready for volunteer pickup.`,
        });
      } catch (err) {
        setTasks(prevTasks);
        pushToast({
          variant: 'error',
          title: 'Could not create task',
          description:
            err instanceof Error ? err.message : 'Please try again.',
        });
        throw err;
      } finally {
        setSavingTask(false);
        await loadData(true);
      }
    },
    [loadData, pushToast]
  );

  const handleClaimTask = useCallback(
    async (task: Task) => {
      const prevTasks = tasksRef.current;
      setBusyTaskIds((prev) => ({ ...prev, [task.taskID]: true }));
      setTasks((current) =>
        current.map((t) =>
          t.taskID === task.taskID
            ? { ...t, status: 'CLAIMED', claimedBy: user.sub }
            : t
        )
      );

      try {
        const updated = await claimTask(task.taskID);
        setTasks((current) =>
          current.map((t) => (t.taskID === updated.taskID ? updated : t))
        );
        pushToast({
          variant: 'success',
          title: `Claimed ${updated.taskID}`,
          description: `Moved to your deliveries (${updated.quantity} blankets).`,
        });
      } catch (err) {
        setTasks(prevTasks);
        if (err instanceof DispatchApiError && err.status === 409) {
          pushToast({
            variant: 'warning',
            title: 'Someone else just claimed this',
            description: `${task.taskID} was assigned to another volunteer moments ago. List refreshed.`,
          });
        } else {
          pushToast({
            variant: 'error',
            title: 'Claim failed',
            description:
              err instanceof Error ? err.message : 'Please try again.',
          });
        }
      } finally {
        await loadData(true);
        setBusyTaskIds((prev) => {
          const next = { ...prev };
          delete next[task.taskID];
          return next;
        });
      }
    },
    [loadData, pushToast, user.sub]
  );

  const handleMarkPickedUp = useCallback(
    async (task: Task) => {
      const prevTasks = tasksRef.current;
      setBusyTaskIds((prev) => ({ ...prev, [task.taskID]: true }));
      setTasks((current) =>
        current.map((t) =>
          t.taskID === task.taskID ? { ...t, status: 'PICKED_UP' } : t
        )
      );

      try {
        const updated = await updateTaskStatus(task.taskID, 'PICKED_UP');
        setTasks((current) =>
          current.map((t) => (t.taskID === updated.taskID ? updated : t))
        );
        pushToast({
          variant: 'success',
          title: `${updated.taskID} picked up`,
          description: 'Confirm handoff once blankets reach the shelter.',
        });
      } catch (err) {
        setTasks(prevTasks);
        pushToast({
          variant: 'error',
          title: 'Could not update status',
          description:
            err instanceof Error ? err.message : 'Change reverted. Please retry.',
        });
      } finally {
        await loadData(true);
        setBusyTaskIds((prev) => {
          const next = { ...prev };
          delete next[task.taskID];
          return next;
        });
      }
    },
    [loadData, pushToast]
  );

  const handleConfirmDelivered = useCallback(async () => {
    if (!pendingDeliverTask) return;
    const task = pendingDeliverTask;
    const prevTasks = tasksRef.current;
    const prevPins = pinsRef.current;

    setDelivering(true);
    setBusyTaskIds((prev) => ({ ...prev, [task.taskID]: true }));
    setTasks((current) =>
      current.map((t) =>
        t.taskID === task.taskID ? { ...t, status: 'DELIVERED' } : t
      )
    );
    setPins((current) => applyDeliveryToPins(current, task));

    try {
      const updated = await updateTaskStatus(task.taskID, 'DELIVERED');
      setTasks((current) =>
        current.map((t) => (t.taskID === updated.taskID ? updated : t))
      );
      setPendingDeliverTask(null);
      pushToast({
        variant: 'success',
        title: `Delivery confirmed for ${updated.taskID}`,
        description: `Need quantity updated by ${updated.quantity} blankets.`,
      });
    } catch (err) {
      setTasks(prevTasks);
      setPins(prevPins);
      pushToast({
        variant: 'error',
        title: 'Could not mark delivered',
        description:
          err instanceof Error ? err.message : 'Change reverted. Please retry.',
      });
    } finally {
      await loadData(true);
      setDelivering(false);
      setBusyTaskIds((prev) => {
        const next = { ...prev };
        delete next[task.taskID];
        return next;
      });
    }
  }, [loadData, pendingDeliverTask, pushToast]);

  const filterOptions: Array<{ value: TaskFilter; label: string; count: number }> =
    user.role === 'coordinator'
      ? [
          { value: 'all', label: 'All', count: tasks.length },
          {
            value: 'open',
            label: 'Open',
            count: tasks.filter((t) => t.status === 'OPEN').length,
          },
          {
            value: 'delivered',
            label: 'Delivered',
            count: tasks.filter((t) => t.status === 'DELIVERED').length,
          },
        ]
      : [
          {
            value: 'open',
            label: 'Open',
            count: tasks.filter((t) => t.status === 'OPEN').length,
          },
          {
            value: 'mine',
            label: 'Mine',
            count: tasks.filter(
              (t) => t.claimedBy === user.sub
            ).length,
          },
          {
            value: 'delivered',
            label: 'Delivered',
            count: tasks.filter((t) => t.status === 'DELIVERED').length,
          },
        ];

  const needPinForConfirm = pendingDeliverTask
    ? pins.find((p) => p.pinID === pendingDeliverTask.needPinId)
    : undefined;

  const panelBody = (
    <div className="flex flex-col h-full min-h-0">
      {/* Summary strip — clean tabular typography without nested boxes */}
      <div className="px-4 py-3 border-b border-[var(--border)] bg-[var(--canvas)] grid grid-cols-3 gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-medium text-[var(--ink-muted)] truncate">
            Supply stock
          </div>
          <div className="font-mono text-base font-semibold text-[var(--primary)] tabular-nums">
            {loading ? '—' : stats.supplyBlankets}
          </div>
        </div>
        <div className="min-w-0 border-l border-[var(--border)] pl-3">
          <div className="text-[11px] font-medium text-[var(--ink-muted)] truncate">
            Remaining need
          </div>
          <div className="font-mono text-base font-semibold text-[var(--accent-ink)] tabular-nums">
            {loading ? '—' : stats.needBlankets}
          </div>
        </div>
        <div className="min-w-0 border-l border-[var(--border)] pl-3">
          <div className="text-[11px] font-medium text-[var(--ink-muted)] truncate">
            Delivered
          </div>
          <div className="font-mono text-base font-semibold text-[var(--success)] tabular-nums">
            {loading ? '—' : stats.deliveredBlankets}
          </div>
        </div>
      </div>

      {/* Coordinator quick actions */}
      {user.role === 'coordinator' && view === 'tasks' && (
        <div className="px-4 pt-3 pb-1 flex items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            className="flex-1"
            onClick={() => {
              setPrefillSupplyPinID(undefined);
              setPrefillNeedPinID(undefined);
              openPanelForAction('new-task');
            }}
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New task</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            className="flex-1"
            onClick={() => openPanelForAction('add-pin')}
          >
            <MapPinPlus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add pin</span>
          </Button>
        </div>
      )}

      {/* Segmented task filter control (functional buttons, not decorative pills) */}
      {view === 'tasks' && (
        <div className="px-4 pt-3 pb-2 border-b border-[var(--border)] flex items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label="Filter delivery tasks"
            className="inline-flex items-center p-0.5 rounded-[6px] bg-[var(--surface-subtle)] border border-[var(--border)] w-full"
          >
            {filterOptions.map((opt) => {
              const active = filter === opt.value;
              return (
                <button
                  key={opt.value}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setFilter(opt.value)}
                  className={[
                    'flex-1 min-h-[34px] px-2.5 py-1 rounded-[5px] text-xs font-medium whitespace-nowrap transition-colors cursor-pointer',
                    active
                      ? 'bg-[var(--surface)] text-[var(--ink)] shadow-[0_1px_2px_rgba(30,36,36,0.08)]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]',
                  ].join(' ')}
                >
                  {opt.label}{' '}
                  <span className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums ml-0.5">
                    {loading ? '·' : opt.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Scrollable view body */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4">
        {loadError ? (
          <EmptyState
            title="Could not load dispatch board"
            description={loadError}
            actionLabel="Retry"
            onAction={() => void loadData(false)}
          />
        ) : view === 'add-pin' && user.role === 'coordinator' ? (
          <AddPinForm
            draftType={draftPinType}
            draftCoords={draftCoords}
            saving={savingPin}
            onDraftTypeChange={setDraftPinType}
            onDraftCoordsChange={setDraftCoords}
            onSubmit={handleCreatePin}
            onCancel={() => setView('tasks')}
          />
        ) : view === 'new-task' && user.role === 'coordinator' ? (
          <CreateTaskForm
            pins={pins}
            initialSupplyPinID={prefillSupplyPinID}
            initialNeedPinID={prefillNeedPinID}
            saving={savingTask}
            onSubmit={handleCreateTask}
            onCancel={() => setView('tasks')}
            onJumpToAddPin={() => openPanelForAction('add-pin')}
          />
        ) : view === 'pin-detail' && selectedPin ? (
          <PinDetailCard
            pin={selectedPin}
            pins={pins}
            tasks={tasks}
            user={user}
            onBack={() => {
              setSelectedPinID(null);
              setView('tasks');
            }}
            onDispatchFromPin={(pin) => {
              if (pin.type === 'SUPPLY') {
                setPrefillSupplyPinID(pin.pinID);
                setPrefillNeedPinID(undefined);
              } else {
                setPrefillNeedPinID(pin.pinID);
                setPrefillSupplyPinID(undefined);
              }
              openPanelForAction('new-task');
            }}
          />
        ) : !loading && pins.length === 0 ? (
          <EmptyState
            title="No pins on the map yet"
            description="Add your first supply depot or night shelter point in Chennai to start coordinating runs."
            actionLabel={user.role === 'coordinator' ? 'Add pin' : undefined}
            onAction={
              user.role === 'coordinator'
                ? () => openPanelForAction('add-pin')
                : undefined
            }
          />
        ) : (
          <TaskList
            tasks={visibleTasks}
            pins={pins}
            user={user}
            filter={filter}
            loading={loading}
            busyTaskIds={busyTaskIds}
            onSelectPin={handleSelectPin}
            onFocusTask={setFocusedTaskID}
            onClaimTask={(t) => void handleClaimTask(t)}
            onMarkPickedUp={(t) => void handleMarkPickedUp(t)}
            onRequestDeliver={(t) => setPendingDeliverTask(t)}
            onSwitchFilter={setFilter}
            onCreateTask={
              user.role === 'coordinator'
                ? () => openPanelForAction('new-task')
                : undefined
            }
          />
        )}
      </div>
    </div>
  );

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-[var(--canvas)] text-[var(--ink)] overflow-hidden">
      {/* Compact single-row top bar */}
      <header className="h-14 shrink-0 px-4 sm:px-5 border-b border-[var(--border)] bg-[var(--surface)] flex items-center justify-between gap-4 z-20">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[var(--ink)] whitespace-nowrap shrink-0">
            Blanket Run
          </span>
          <span className="hidden sm:inline text-[var(--border-strong)]" aria-hidden="true">
            ·
          </span>
          <span className="hidden sm:inline text-xs font-medium text-[var(--ink-secondary)] truncate">
            {user.role === 'coordinator' ? 'Coordinator' : 'Volunteer'} · {user.email}
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void loadData(true)}
            loading={refreshing}
            aria-label="Refresh map and tasks"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden md:inline">Refresh</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={onSignOut}>
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign out</span>
          </Button>
        </div>
      </header>

      {/* Main workspace: Map + responsive panel/sheet */}
      <main className="relative flex-1 min-h-0 flex overflow-hidden">
        <div className="relative flex-1 min-w-0 h-full">
          <DispatchMap
            pins={pins}
            tasks={tasks}
            selectedPinID={selectedPinID}
            focusedTaskID={focusedTaskID}
            loading={loading}
            pickingLocation={view === 'add-pin' && user.role === 'coordinator'}
            draftCoords={draftCoords}
            draftPinType={draftPinType}
            panelOpenKey={`${tabletPanelOpen}-${mobileSheetExpanded}`}
            onSelectPin={handleSelectPin}
            onPickCoords={handlePickCoords}
          />

          {/* Tablet collapsible panel toggle (hidden on mobile and desktop) */}
          <button
            type="button"
            onClick={() => setTabletPanelOpen((open) => !open)}
            aria-expanded={tabletPanelOpen}
            aria-label={tabletPanelOpen ? 'Collapse dispatch panel' : 'Expand dispatch panel'}
            className="hidden md:flex lg:hidden absolute top-3 right-14 z-[450] min-h-[36px] px-3 py-1.5 rounded-[6px] bg-[var(--surface)] border border-[var(--border)] shadow-[var(--shadow-float)] items-center gap-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)] cursor-pointer"
          >
            {tabletPanelOpen ? (
              <>
                <PanelRightClose className="w-4 h-4" aria-hidden="true" />
                <span>Hide list</span>
              </>
            ) : (
              <>
                <PanelRightOpen className="w-4 h-4" aria-hidden="true" />
                <span>Show list</span>
              </>
            )}
          </button>
        </div>

        {/* Desktop fixed side panel & Tablet collapsible side panel */}
        <aside
          aria-label="Dispatch panel"
          className={[
            'hidden md:flex flex-col shrink-0 bg-[var(--surface)] border-l border-[var(--border)] h-full min-h-0 z-10',
            'lg:w-[400px] xl:w-[420px]',
            tabletPanelOpen ? 'md:w-[340px]' : 'md:hidden lg:flex',
          ].join(' ')}
        >
          {panelBody}
        </aside>

        {/* Mobile bottom sheet (md:hidden) */}
        <aside
          aria-label="Mobile dispatch sheet"
          className={[
            'md:hidden fixed inset-x-0 bottom-0 z-[600] bg-[var(--surface)] border-t border-[var(--border)] rounded-t-[16px] shadow-[var(--shadow-float)]',
            'flex flex-col transition-transform duration-200 ease-out',
            mobileSheetExpanded ? 'h-[72dvh]' : 'h-[76px]',
          ].join(' ')}
        >
          <button
            type="button"
            onClick={() => setMobileSheetExpanded((expanded) => !expanded)}
            aria-expanded={mobileSheetExpanded}
            className="shrink-0 w-full px-4 py-2.5 flex items-center justify-between gap-3 border-b border-[var(--border)] cursor-pointer min-h-[76px]"
          >
            <div className="min-w-0 text-left">
              <div className="flex items-center gap-2">
                <span className="font-display text-base font-semibold text-[var(--ink)]">
                  {view === 'add-pin'
                    ? 'Add map point'
                    : view === 'new-task'
                      ? 'Create task'
                      : view === 'pin-detail' && selectedPin
                        ? selectedPin.name
                        : filter === 'mine'
                          ? `${visibleTasks.length} active ${visibleTasks.length === 1 ? 'delivery' : 'deliveries'}`
                          : filter === 'delivered'
                            ? `${visibleTasks.length} delivered ${visibleTasks.length === 1 ? 'run' : 'runs'}`
                            : filter === 'open'
                              ? `${visibleTasks.length} open ${visibleTasks.length === 1 ? 'task' : 'tasks'}`
                              : `${visibleTasks.length} ${visibleTasks.length === 1 ? 'task' : 'tasks'}`}
                </span>
              </div>
              <p className="text-xs text-[var(--ink-muted)] font-mono tabular-nums mt-0.5 truncate">
                {stats.supplyBlankets} supply · {stats.needBlankets} needed ·{' '}
                {user.role === 'coordinator' ? 'Coordinator' : 'Volunteer'}
              </p>
            </div>
            <span className="w-9 h-9 rounded-[6px] bg-[var(--surface-subtle)] border border-[var(--border)] flex items-center justify-center text-[var(--ink)] shrink-0">
              {mobileSheetExpanded ? (
                <ChevronDown className="w-4 h-4" aria-hidden="true" />
              ) : (
                <ChevronUp className="w-4 h-4" aria-hidden="true" />
              )}
            </span>
          </button>

          {mobileSheetExpanded && (
            <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
              {panelBody}
            </div>
          )}
        </aside>
      </main>

      <ConfirmDialog
        open={pendingDeliverTask !== null}
        title="Confirm blanket delivery?"
        description={
          pendingDeliverTask
            ? `Mark ${pendingDeliverTask.taskID} as delivered to ${needPinForConfirm?.name ?? pendingDeliverTask.needPinId}.`
            : ''
        }
        detail={
          pendingDeliverTask
            ? `This will lower the shelter's remaining need by ${pendingDeliverTask.quantity} blankets and mark the run complete.`
            : undefined
        }
        confirmLabel="Confirm delivered"
        loading={delivering}
        onConfirm={() => void handleConfirmDelivered()}
        onCancel={() => {
          if (!delivering) setPendingDeliverTask(null);
        }}
      />
    </div>
  );
}
