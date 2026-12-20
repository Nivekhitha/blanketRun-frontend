import type { MockUser, Pin, Task } from './types';

export const CHENNAI_CENTER: [number, number] = [12.9716, 80.195];

export const MOCK_USERS: Record<'coordinator' | 'volunteer', MockUser> = {
  coordinator: {
    userId: 'coord-anitha',
    name: 'Anitha Krishnan',
    role: 'coordinator',
    zone: 'South Chennai Desk',
  },
  volunteer: {
    userId: 'vol-karthik',
    name: 'Karthik Subramanian',
    role: 'volunteer',
    zone: 'Tambaram – Adyar Corridor',
  },
};

export const VOLUNTEER_DIRECTORY: Record<string, string> = {
  'vol-karthik': 'Karthik Subramanian',
  'vol-meenakshi': 'Meenakshi Sundaram',
  'vol-priya': 'Priya Natarajan',
  'vol-deepak': 'Deepak Venkatesh',
};

export const INITIAL_PINS: Pin[] = [
  {
    pinID: 'PIN-S01',
    type: 'SUPPLY',
    name: 'Adyar Community Hall Depot',
    lat: 13.0067,
    lng: 80.2572,
    quantity: 85,
  },
  {
    pinID: 'PIN-S02',
    type: 'SUPPLY',
    name: 'Guindy Industrial Relief Store',
    lat: 13.0067,
    lng: 80.2206,
    quantity: 60,
  },
  {
    pinID: 'PIN-S03',
    type: 'SUPPLY',
    name: 'Tambaram East Lions Centre',
    lat: 12.9249,
    lng: 80.1275,
    quantity: 50,
  },
  {
    pinID: 'PIN-S04',
    type: 'SUPPLY',
    name: 'Pallavaram Goods Warehouse',
    lat: 12.9675,
    lng: 80.1491,
    quantity: 35,
  },
  {
    pinID: 'PIN-N01',
    type: 'NEED',
    name: 'Velachery Lakefront Night Shelter',
    lat: 12.9815,
    lng: 80.218,
    quantity: 42,
  },
  {
    pinID: 'PIN-N02',
    type: 'NEED',
    name: 'Tambaram Bus Terminus Outreach Point',
    lat: 12.9261,
    lng: 80.114,
    quantity: 30,
  },
  {
    pinID: 'PIN-N03',
    type: 'NEED',
    name: 'Pallavaram Railway Overpass Families',
    lat: 12.9698,
    lng: 80.1552,
    quantity: 18,
  },
  {
    pinID: 'PIN-N04',
    type: 'NEED',
    name: 'Guindy Estate Corporation Night Shelter, Race Course Road Annex',
    lat: 13.0012,
    lng: 80.2145,
    quantity: 24,
  },
  {
    pinID: 'PIN-N05',
    type: 'NEED',
    name: 'Adyar Broken Bridge Relief Post',
    lat: 13.011,
    lng: 80.2738,
    quantity: 16,
  },
];

export const INITIAL_TASKS: Task[] = [
  {
    taskID: 'TSK-101',
    supplyPinId: 'PIN-S01',
    needPinId: 'PIN-N01',
    quantity: 20,
    status: 'OPEN',
  },
  {
    taskID: 'TSK-102',
    supplyPinId: 'PIN-S02',
    needPinId: 'PIN-N04',
    quantity: 15,
    status: 'OPEN',
  },
  {
    taskID: 'TSK-103',
    supplyPinId: 'PIN-S03',
    needPinId: 'PIN-N02',
    quantity: 18,
    status: 'CLAIMED',
    claimedBy: 'vol-karthik',
  },
  {
    taskID: 'TSK-104',
    supplyPinId: 'PIN-S04',
    needPinId: 'PIN-N03',
    quantity: 12,
    status: 'PICKED_UP',
    claimedBy: 'vol-karthik',
  },
  {
    taskID: 'TSK-105',
    supplyPinId: 'PIN-S01',
    needPinId: 'PIN-N05',
    quantity: 14,
    status: 'OPEN',
  },
  {
    taskID: 'TSK-106',
    supplyPinId: 'PIN-S03',
    needPinId: 'PIN-N02',
    quantity: 10,
    status: 'DELIVERED',
    claimedBy: 'vol-meenakshi',
  },
];
