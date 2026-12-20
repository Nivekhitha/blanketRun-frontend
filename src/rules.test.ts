import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyDeliveryToPins,
  buildWorkspaceSearchParams,
  canTransitionStatus,
  computeWorkspaceStats,
  filterTasksForView,
  parseWorkspaceSearchParams,
  validateCreatePin,
  validateCreateTask,
} from './rules';
import type { Pin, Task } from './types';

const samplePins: Pin[] = [
  {
    pinID: 'PIN-S1',
    type: 'SUPPLY',
    name: 'Adyar Depot',
    lat: 13.0067,
    lng: 80.2572,
    quantity: 40,
  },
  {
    pinID: 'PIN-N1',
    type: 'NEED',
    name: 'Velachery Night Shelter',
    lat: 12.9815,
    lng: 80.218,
    quantity: 25,
  },
  {
    pinID: 'PIN-N2',
    type: 'NEED',
    name: 'Tambaram Camp',
    lat: 12.9249,
    lng: 80.1,
    quantity: 0,
  },
];

const sampleTasks: Task[] = [
  {
    taskID: 'TSK-1',
    supplyPinId: 'PIN-S1',
    needPinId: 'PIN-N1',
    quantity: 15,
    status: 'OPEN',
  },
  {
    taskID: 'TSK-2',
    supplyPinId: 'PIN-S1',
    needPinId: 'PIN-N1',
    quantity: 10,
    status: 'CLAIMED',
    claimedBy: 'vol-karthik',
  },
  {
    taskID: 'TSK-3',
    supplyPinId: 'PIN-S1',
    needPinId: 'PIN-N1',
    quantity: 5,
    status: 'DELIVERED',
    claimedBy: 'vol-karthik',
  },
];

test('status transitions strictly enforce OPEN -> CLAIMED -> PICKED_UP -> DELIVERED', () => {
  assert.equal(canTransitionStatus('OPEN', 'CLAIMED'), true);
  assert.equal(canTransitionStatus('CLAIMED', 'PICKED_UP'), true);
  assert.equal(canTransitionStatus('PICKED_UP', 'DELIVERED'), true);

  assert.equal(canTransitionStatus('OPEN', 'PICKED_UP'), false);
  assert.equal(canTransitionStatus('OPEN', 'DELIVERED'), false);
  assert.equal(canTransitionStatus('CLAIMED', 'DELIVERED'), false);
  assert.equal(canTransitionStatus('DELIVERED', 'OPEN'), false);
  assert.equal(canTransitionStatus('PICKED_UP', 'CLAIMED'), false);
});

test('validateCreateTask checks current supply stock and positive need', () => {
  assert.equal(
    validateCreateTask(
      { supplyPinId: 'PIN-S1', needPinId: 'PIN-N1', quantity: 15 },
      samplePins
    ),
    null
  );

  assert.equal(
    validateCreateTask(
      { supplyPinId: 'PIN-S1', needPinId: 'PIN-N1', quantity: 16 },
      samplePins
    ),
    null
  );

  const rawShortfall = validateCreateTask(
    { supplyPinId: 'PIN-S1', needPinId: 'PIN-N1', quantity: 50 },
    samplePins
  );
  assert.match(rawShortfall ?? '', /only holds 40/);

  const zeroNeed = validateCreateTask(
    { supplyPinId: 'PIN-S1', needPinId: 'PIN-N2', quantity: 5 },
    samplePins
  );
  assert.match(zeroNeed ?? '', /no remaining blanket need/);

  const fractional = validateCreateTask(
    { supplyPinId: 'PIN-S1', needPinId: 'PIN-N1', quantity: 1.5 },
    samplePins
  );
  assert.match(fractional ?? '', /whole number/);
});

test('validateCreatePin validates Chennai bounds and positive quantities', () => {
  assert.equal(
    validateCreatePin({
      type: 'SUPPLY',
      name: 'Guindy Relief Store',
      lat: 13.0067,
      lng: 80.2206,
      quantity: 30,
    }),
    null
  );

  assert.match(
    validateCreatePin({
      type: 'NEED',
      name: 'Hi',
      lat: 13.0,
      lng: 80.2,
      quantity: 10,
    }) ?? '',
    /at least 3/
  );

  assert.match(
    validateCreatePin({
      type: 'NEED',
      name: 'Outside Chennai',
      lat: 19.076,
      lng: 72.8777,
      quantity: 10,
    }) ?? '',
    /Greater Chennai/
  );
});

test('applyDeliveryToPins lowers only need quantities safely', () => {
  const nextPins = applyDeliveryToPins(samplePins, {
    taskID: 'TSK-4',
    supplyPinId: 'PIN-S1',
    needPinId: 'PIN-N1',
    quantity: 20,
    status: 'DELIVERED',
    claimedBy: 'vol-karthik',
  });

  assert.equal(nextPins.find((p) => p.pinID === 'PIN-N1')?.quantity, 5);
  assert.equal(nextPins.find((p) => p.pinID === 'PIN-S1')?.quantity, 40);
  // Original array not mutated
  assert.equal(samplePins.find((p) => p.pinID === 'PIN-N1')?.quantity, 25);

  const clampedPins = applyDeliveryToPins(samplePins, {
    taskID: 'TSK-5',
    supplyPinId: 'PIN-S1',
    needPinId: 'PIN-N1',
    quantity: 100,
    status: 'DELIVERED',
  });
  assert.equal(clampedPins.find((p) => p.pinID === 'PIN-N1')?.quantity, 0);
});

test('filterTasksForView separates open, mine, and delivered properly', () => {
  assert.deepEqual(
    filterTasksForView(sampleTasks, 'open', 'vol-karthik').map((t) => t.taskID),
    ['TSK-1']
  );
  assert.deepEqual(
    filterTasksForView(sampleTasks, 'mine', 'vol-karthik').map((t) => t.taskID),
    ['TSK-2', 'TSK-3']
  );
  assert.deepEqual(
    filterTasksForView(sampleTasks, 'delivered', 'vol-karthik').map((t) => t.taskID),
    ['TSK-3']
  );
  assert.equal(filterTasksForView(sampleTasks, 'mine', 'vol-other').length, 0);
});

test('computeWorkspaceStats summarizes supply, need, open, in-transit, and delivered', () => {
  const stats = computeWorkspaceStats(samplePins, sampleTasks);
  assert.equal(stats.supplyBlankets, 40);
  assert.equal(stats.needBlankets, 25);
  assert.equal(stats.openTasks, 1);
  assert.equal(stats.inTransitTasks, 1);
  assert.equal(stats.deliveredBlankets, 5);
});

test('URL query parsing enforces volunteer view guardrails and round-trips cleanly', () => {
  const coordParsed = parseWorkspaceSearchParams(
    '?pinID=PIN-S1&filter=open&view=add-pin',
    'coordinator'
  );
  assert.deepEqual(coordParsed, {
    pinID: 'PIN-S1',
    filter: 'open',
    view: 'add-pin',
  });

  const volParsed = parseWorkspaceSearchParams(
    '?pin=PIN-S1&filter=all&view=add-pin',
    'volunteer'
  );
  assert.deepEqual(volParsed, {
    pinID: 'PIN-S1',
    filter: 'open',
    view: 'pin-detail',
  });

  assert.equal(
    buildWorkspaceSearchParams({
      pinID: 'PIN-N1',
      filter: 'mine',
      view: 'tasks',
    }),
    '?pinID=PIN-N1&filter=mine'
  );
});
