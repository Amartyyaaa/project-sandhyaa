import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  ArrowUp,
  ArrowUpDown,
  Award,
  BookOpen,
  Building2,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  CornerUpLeft,
  CornerUpRight,
  DoorOpen,
  Flag,
  Footprints,
  GraduationCap,
  Layers,
  LocateFixed,
  LocateOff,
  MapPin,
  Maximize2,
  Minus,
  Navigation,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Search,
  Share2,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

// ============================================================================
// TYPES
// ============================================================================

type FloorId = 'campus' | 'main-G' | 'main-1';
type StyleKey = 'default' | 'green' | 'library' | 'food' | 'lab' | 'admin' | 'classroom' | 'gate';
type ItemCategory =
  | 'Hostel'
  | 'Admin'
  | 'Academic'
  | 'Residential'
  | 'Sports'
  | 'Food'
  | 'Facility'
  | 'Entrance'
  | 'Classrooms'
  | 'Teachers'
  | 'Labs'
  | 'Library'
  | 'Toilets';

interface Point {
  x: number;
  y: number;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

interface MapItem extends Rect {
  id: string;
  floor: FloorId;
  badge: string;
  name: string;
  subtitle: string;
  category: ItemCategory;
  hours: string;
  description: string;
  style: StyleKey;
  image?: string;
  isMainBuilding?: boolean;
  doors?: Point[];
}

interface Palette {
  fill: string;
  selectedFill: string;
  stroke: string;
  text: string;
  sub: string;
  badgeClass: string;
}

// ============================================================================
// AUTHENTIC BIT PATNA BRANDING, PHOTOS & VIBRANT ROSE-BERRY / GOLD PALETTE
// ============================================================================

const BIT_PATNA_BRAND = {
  fullName: 'Birla Institute of Technology, Mesra',
  campusName: 'Patna Off-Campus • Est. 2006',
  motto: 'सा विद्या या विमुक्तये',
  mottoMeaning: 'Learning is that which Liberates',
  location: 'Near JPNI Airport, B.V. College Post, Patna - 800014',
  // Official BIT Mesra / BIT Patna Wikimedia & Web Assets with graceful fallback
  logoUrl: 'https://upload.wikimedia.org/wikipedia/hi/5/59/BIT_Mesra_logo.png',
  campusPhotos: {
    academic: 'https://upload.wikimedia.org/wikipedia/commons/8/87/BitPatna.jpg',
    hostel: 'https://upload.wikimedia.org/wikipedia/commons/e/e1/Bit_Patna_Hostel.jpg',
    aerial: 'https://upload.wikimedia.org/wikipedia/commons/2/23/Bithostel.JPG',
  },
};

interface CategoryFilter {
  id: ItemCategory;
  label: string;
  icon: LucideIcon;
  activeBg: string;
}

const CATEGORIES: CategoryFilter[] = [
  { id: 'Library', label: 'Library', icon: BookOpen, activeBg: 'bg-gradient-to-r from-amber-400 to-yellow-500 border-amber-300 text-slate-950 shadow-amber-500/30' },
  { id: 'Food', label: 'Food & Cafe', icon: Utensils, activeBg: 'bg-gradient-to-r from-rose-400 to-pink-500 border-rose-300 text-white shadow-rose-500/30' },
  { id: 'Toilets', label: 'Washrooms', icon: DoorOpen, activeBg: 'bg-gradient-to-r from-teal-400 to-emerald-500 border-teal-300 text-slate-950 shadow-teal-500/30' },
  { id: 'Teachers', label: 'Faculty', icon: Users, activeBg: 'bg-gradient-to-r from-fuchsia-500 to-purple-500 border-fuchsia-300 text-white shadow-fuchsia-500/30' },
  { id: 'Classrooms', label: 'Lecture Halls', icon: GraduationCap, activeBg: 'bg-gradient-to-r from-violet-400 to-indigo-500 border-violet-300 text-white shadow-violet-500/30' },
];

/** Group names used in the From / To pickers. */
const CATEGORY_GROUP_LABEL: Record<ItemCategory, string> = {
  Hostel: 'Hostels',
  Admin: 'Offices',
  Academic: 'Academic',
  Residential: 'Residential',
  Sports: 'Sports',
  Food: 'Food & Cafe',
  Facility: 'Facilities',
  Entrance: 'Gates & Entrances',
  Classrooms: 'Lecture Halls',
  Teachers: 'Faculty',
  Labs: 'Labs',
  Library: 'Library',
  Toilets: 'Washrooms',
};

// Vibrant Chic Palette: Berry Rose, Soft Lavender, Coral Peach, Mint & Warm Gold
const BLOCK_STYLES: Record<StyleKey, Palette> = {
  default: {
    fill: '#2a162d',
    selectedFill: '#4a1d4f',
    stroke: '#e879f9',
    text: '#fdf4ff',
    sub: '#f5d0fe',
    badgeClass: 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/35',
  },
  green: {
    fill: '#0f2f2b',
    selectedFill: '#115e59',
    stroke: '#34d399',
    text: '#ecfdf5',
    sub: '#6ee7b7',
    badgeClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/35',
  },
  library: {
    fill: '#3f2209',
    selectedFill: '#713f12',
    stroke: '#fbbf24',
    text: '#fef3c7',
    sub: '#fde68a',
    badgeClass: 'bg-amber-500/25 text-amber-200 border-amber-400/40',
  },
  food: {
    fill: '#431424',
    selectedFill: '#831843',
    stroke: '#fb7185',
    text: '#ffe4e6',
    sub: '#fda4af',
    badgeClass: 'bg-rose-500/25 text-rose-200 border-rose-400/40',
  },
  lab: {
    fill: '#261742',
    selectedFill: '#4c1d95',
    stroke: '#c084fc',
    text: '#f3e8ff',
    sub: '#e9d5ff',
    badgeClass: 'bg-purple-500/25 text-purple-200 border-purple-400/40',
  },
  admin: {
    fill: '#481329',
    selectedFill: '#881337',
    stroke: '#f43f5e',
    text: '#fff1f2',
    sub: '#fecdd3',
    badgeClass: 'bg-pink-500/25 text-pink-200 border-pink-400/40',
  },
  classroom: {
    fill: '#1e1b4b',
    selectedFill: '#3730a3',
    stroke: '#a78bfa',
    text: '#ede9fe',
    sub: '#ddd6fe',
    badgeClass: 'bg-violet-500/25 text-violet-200 border-violet-400/40',
  },
  gate: {
    fill: '#13383b',
    selectedFill: '#155e75',
    stroke: '#2dd4bf',
    text: '#ccfbf1',
    sub: '#99f6e4',
    badgeClass: 'bg-teal-500/20 text-teal-200 border-teal-400/35',
  },
};

// ============================================================================
// SMALL REUSABLE PIECES
// ============================================================================

/**
 * <img> that falls back gracefully. It remembers failure per `src`, so a broken
 * photo for one room no longer hides the photo of the next room you open.
 */
function SafeImage({ src, alt, className, fallback = null }: { src: string; alt: string; className?: string; fallback?: React.ReactNode }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (failedSrc === src) return <>{fallback}</>;
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(src)}
      className={className}
    />
  );
}

// Official BIT Crest Emblem Component with Real Wikimedia Logo + Custom Vector Crest Fallback
function BitPatnaCrest({ className = 'w-10 h-10' }: { className?: string }) {
  const fallback = (
    <div className={`${className} rounded-xl bg-gradient-to-br from-rose-600 via-fuchsia-700 to-amber-500 p-[2px] shadow-md shadow-rose-500/30 shrink-0`}>
      <div className="w-full h-full rounded-[10px] bg-[#1a0d1e] flex flex-col items-center justify-center">
        <span className="text-[11px] font-black tracking-tighter text-amber-300 leading-none">BIT</span>
        <span className="text-[7px] font-bold tracking-widest text-rose-200 uppercase mt-0.5">PATNA</span>
      </div>
    </div>
  );
  return (
    <SafeImageFrame className={className} fallback={fallback}>
      {(onError) => (
        <img
          src={BIT_PATNA_BRAND.logoUrl}
          alt={`${BIT_PATNA_BRAND.fullName} crest`}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={onError}
          className="w-full h-full object-contain"
        />
      )}
    </SafeImageFrame>
  );
}

function SafeImageFrame({
  className,
  fallback,
  children,
}: {
  className: string;
  fallback: React.ReactNode;
  children: (onError: () => void) => React.ReactNode;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) return <>{fallback}</>;
  return (
    <div className={`${className} rounded-xl bg-white p-1 shadow-md shadow-rose-500/25 ring-2 ring-amber-400/70 flex items-center justify-center overflow-hidden shrink-0`}>
      {children(() => setFailed(true))}
    </div>
  );
}

// ============================================================================
// CAMPUS DATA (unchanged except Central Library G: y 724→734, h 68→58 so it no
// longer overlaps Electrical Maintenance)
// ============================================================================

// Campus Overview Nodes (View 1: #/)
const CAMPUS_ITEMS: MapItem[] = [
  {
    id: 'bh-1',
    floor: 'campus',
    badge: 'BH-1',
    name: "Boys' Hostel 1",
    subtitle: 'Residential Hall • West Wing',
    category: 'Hostel',
    hours: '24 Hours (Residents & Mess)',
    image: BIT_PATNA_BRAND.campusPhotos.hostel,
    description: 'First-year & sophomore boys residential hostel with dedicated mess, reading room, and LAN connectivity west of the central playground.',
    x: 365,
    y: 365,
    w: 115,
    h: 135,
    style: 'default',
    doors: [{ x: 480, y: 432 }],
  },
  {
    id: 'bh-2',
    floor: 'campus',
    badge: 'BH-2',
    name: "Boys' Hostel 2",
    subtitle: 'Residential Hall • North-Center',
    category: 'Hostel',
    hours: '24 Hours (Residents & Mess)',
    image: BIT_PATNA_BRAND.campusPhotos.aerial,
    description: 'Pre-final year boys residential block overlooking the main Play Ground.',
    x: 505,
    y: 265,
    w: 190,
    h: 78,
    style: 'default',
    doors: [{ x: 600, y: 343 }],
  },
  {
    id: 'bh-3',
    floor: 'campus',
    badge: 'BH-3',
    name: "Boys' Hostel 3",
    subtitle: 'Residential Hall • North Wing',
    category: 'Hostel',
    hours: '24 Hours (Residents & Mess)',
    image: BIT_PATNA_BRAND.campusPhotos.hostel,
    description: 'Senior boys residential block adjacent to the Badminton Court and north boundary.',
    x: 505,
    y: 170,
    w: 190,
    h: 82,
    style: 'default',
    doors: [{ x: 600, y: 252 }],
  },
  {
    id: 'gh-1',
    floor: 'campus',
    badge: 'GH-1',
    name: "Girls' Hostel",
    subtitle: 'Residential Hall • East Wing',
    category: 'Hostel',
    hours: '24 Hours (24x7 Security & Mess)',
    image: BIT_PATNA_BRAND.campusPhotos.aerial,
    description: 'Exclusive girls residential hall featuring private dining mess, common room, indoor games, and garden courtyard.',
    x: 725,
    y: 375,
    w: 110,
    h: 125,
    style: 'food',
    doors: [{ x: 725, y: 437 }],
  },
  {
    id: 'guest-house',
    floor: 'campus',
    badge: 'GH',
    name: 'Guest House',
    subtitle: 'Executive & Parent Stay',
    category: 'Admin',
    hours: '8:00 am to 9:00 pm',
    image: BIT_PATNA_BRAND.campusPhotos.academic,
    description: 'BIT Patna official guest accommodation & dining lounge for visiting faculty and parents.',
    x: 662,
    y: 362,
    w: 48,
    h: 72,
    style: 'default',
    doors: [{ x: 686, y: 434 }],
  },
  {
    id: 'main-building',
    floor: 'campus',
    badge: 'MB',
    name: 'Main Academic Building',
    subtitle: 'Academic Block • Tap to explore floors',
    category: 'Academic',
    hours: '7:30 am to 8:30 pm',
    image: BIT_PATNA_BRAND.campusPhotos.academic,
    description: 'Iconic brick-and-glass BIT Patna Main Academic Complex housing Engineering departments, Central Library, Auditorium, T&P Cell, and Lecture Halls.',
    x: 425,
    y: 580,
    w: 350,
    h: 175,
    style: 'admin',
    isMainBuilding: true,
    doors: [
      { x: 525, y: 580 },
      { x: 600, y: 580 },
      { x: 675, y: 580 },
      { x: 600, y: 755 },
    ],
  },
  {
    id: 'sq-a',
    floor: 'campus',
    badge: 'SQ-A',
    name: 'Staff Quarter (Block A)',
    subtitle: 'Building',
    category: 'Residential',
    hours: 'Residential Zone',
    description: 'Faculty and staff residential quarters Block A.',
    x: 715,
    y: 230,
    w: 55,
    h: 72,
    style: 'default',
    doors: [{ x: 742, y: 302 }],
  },
  {
    id: 'sq-b',
    floor: 'campus',
    badge: 'SQ-B',
    name: 'Staff Quarter (Block B)',
    subtitle: 'Building',
    category: 'Residential',
    hours: 'Residential Zone',
    description: 'Faculty and staff residential quarters Block B.',
    x: 780,
    y: 230,
    w: 55,
    h: 72,
    style: 'default',
    doors: [{ x: 807, y: 302 }],
  },
  {
    id: 'playground',
    floor: 'campus',
    badge: 'PG',
    name: 'Play Ground',
    subtitle: 'Sports Field',
    category: 'Sports',
    hours: '6:00 am to 9:00 pm',
    description: 'Main campus cricket, football, and athletics field.',
    x: 500,
    y: 362,
    w: 156,
    h: 202,
    style: 'green',
    doors: [{ x: 578, y: 362 }, { x: 500, y: 460 }],
  },
  {
    id: 'badminton-court',
    floor: 'campus',
    badge: 'BC',
    name: 'Badminton Court',
    subtitle: 'Sports Court',
    category: 'Sports',
    hours: '6:00 am to 9:00 pm',
    description: 'Outdoor badminton courts north of Boys Hostel 3.',
    x: 560,
    y: 112,
    w: 80,
    h: 42,
    style: 'green',
    doors: [],
  },
  {
    id: 'tennis-1',
    floor: 'campus',
    badge: 'TC-1',
    name: 'Lawn Tennis Court',
    subtitle: 'Sports Court',
    category: 'Sports',
    hours: '6:00 am to 8:30 pm',
    description: 'North-west synthetic lawn tennis court.',
    x: 405,
    y: 245,
    w: 75,
    h: 46,
    style: 'green',
    doors: [{ x: 480, y: 268 }],
  },
  {
    id: 'basketball-boys',
    floor: 'campus',
    badge: 'BB-1',
    name: "Boys' Basketball Court",
    subtitle: 'Sports Court',
    category: 'Sports',
    hours: '6:00 am to 9:00 pm',
    description: 'Outdoor floodlit basketball court near BH-1.',
    x: 405,
    y: 300,
    w: 75,
    h: 44,
    style: 'green',
    doors: [{ x: 480, y: 322 }],
  },
  {
    id: 'tennis-2',
    floor: 'campus',
    badge: 'TC-2',
    name: 'Lawn Tennis Court (South)',
    subtitle: 'Sports Court',
    category: 'Sports',
    hours: '6:00 am to 8:30 pm',
    description: 'South-west lawn tennis court beside Main Building.',
    x: 405,
    y: 515,
    w: 75,
    h: 46,
    style: 'green',
    doors: [{ x: 480, y: 538 }],
  },
  {
    id: 'basketball-girls',
    floor: 'campus',
    badge: 'GB-1',
    name: "Girls' Basketball Court",
    subtitle: 'Sports Court',
    category: 'Sports',
    hours: '6:00 am to 8:30 pm',
    description: 'Basketball court adjacent to Girls Hostel GH-1.',
    x: 725,
    y: 512,
    w: 72,
    h: 52,
    style: 'green',
    doors: [{ x: 725, y: 538 }],
  },
  {
    id: 'nescafe-store',
    floor: 'campus',
    badge: 'CAFE',
    name: 'Nescafé Store',
    subtitle: 'Coffee, Maggi & Quick Bites',
    category: 'Food',
    hours: '8:30 am to 8:30 pm',
    description: 'Campus Nescafé kiosk serving hot & iced coffee, Maggi, sandwiches, and evening snacks right beside the Main Academic Building.',
    x: 795,
    y: 580,
    w: 64,
    h: 54,
    style: 'food',
    doors: [{ x: 795, y: 607 }],
  },
  {
    id: 'parking-west',
    floor: 'campus',
    badge: 'P-1',
    name: 'Parking (West)',
    subtitle: 'Parking Area',
    category: 'Facility',
    hours: '24 Hours',
    description: 'Student and visitor two-wheeler/four-wheeler parking lot.',
    x: 390,
    y: 785,
    w: 195,
    h: 58,
    style: 'default',
    doors: [],
  },
  {
    id: 'parking-east',
    floor: 'campus',
    badge: 'P-2',
    name: 'Parking (East)',
    subtitle: 'Parking Area',
    category: 'Facility',
    hours: '24 Hours',
    description: 'Faculty and staff parking lot east of the main entrance road.',
    x: 615,
    y: 785,
    w: 195,
    h: 58,
    style: 'default',
    doors: [],
  },
];

// Ground Floor Rooms (View 2: #/floor/main-G) - Symmetrical Double-Courtyard Grid
const GROUND_FLOOR_ITEMS: MapItem[] = [
  // Gates & Entrances
  {
    id: 'back-gate-physics',
    floor: 'main-G',
    badge: 'Gate',
    name: 'Back Gate',
    subtitle: 'Near Physics Lab, open 8:00 am to 6:00 pm',
    category: 'Entrance',
    hours: '8:00 am to 6:00 pm',
    description: 'West corridor entrance near Physics and Chemistry laboratories.',
    x: 342,
    y: 418,
    w: 44,
    h: 54,
    style: 'gate',
  },
  {
    id: 'back-gate-exam',
    floor: 'main-G',
    badge: 'Gate',
    name: 'Back Gate (North)',
    subtitle: 'Near Examination Office, open 8:00 am to 6:00 pm',
    category: 'Entrance',
    hours: '8:00 am to 6:00 pm',
    description: 'North-west access gate adjacent to the Examination Office.',
    x: 368,
    y: 232,
    w: 58,
    h: 42,
    style: 'gate',
  },
  {
    id: 'big-back-gate',
    floor: 'main-G',
    badge: 'Gate',
    name: 'Big Back Gate',
    subtitle: 'Entrance',
    category: 'Entrance',
    hours: '7:00 am to 8:00 pm',
    description: 'Primary northern entrance leading towards the Play Ground and Hostels.',
    x: 562,
    y: 122,
    w: 76,
    h: 44,
    style: 'gate',
  },
  {
    id: 'main-gate',
    floor: 'main-G',
    badge: 'Gate',
    name: 'Main Gate',
    subtitle: 'Entrance',
    category: 'Entrance',
    hours: '7:00 am to 9:00 pm',
    description: 'Main southern entrance foyer of the BIT Patna Academic Building.',
    x: 540,
    y: 806,
    w: 84,
    h: 48,
    style: 'gate',
  },

  // Classrooms (Ground Floor)
  {
    id: 'lg-01',
    floor: 'main-G',
    badge: '150',
    name: 'LG-01',
    subtitle: 'Classroom',
    category: 'Classrooms',
    hours: '8:00 am to 6:00 pm',
    description: 'Ground floor lecture gallery LG-01 (Room 150), capacity 90 students.',
    x: 392,
    y: 500,
    w: 72,
    h: 52,
    style: 'classroom',
  },
  {
    id: 'lg-02',
    floor: 'main-G',
    badge: '151',
    name: 'LG-02',
    subtitle: 'Classroom',
    category: 'Classrooms',
    hours: '8:00 am to 6:00 pm',
    description: 'Ground floor lecture gallery LG-02 (Room 151), capacity 90 students.',
    x: 392,
    y: 558,
    w: 72,
    h: 52,
    style: 'classroom',
  },
  {
    id: 'lh-01',
    floor: 'main-G',
    badge: 'LH-01',
    name: 'LH-01',
    subtitle: 'Classroom',
    category: 'Classrooms',
    hours: '8:00 am to 6:00 pm',
    description: 'Lecture Hall 01 on the south-west wing.',
    x: 392,
    y: 616,
    w: 72,
    h: 54,
    style: 'classroom',
  },
  {
    id: 'lh-02',
    floor: 'main-G',
    badge: 'LH-02',
    name: 'LH-02',
    subtitle: 'Classroom',
    category: 'Classrooms',
    hours: '8:00 am to 6:00 pm',
    description: 'Lecture Hall 02 on the south corridor.',
    x: 430,
    y: 682,
    w: 74,
    h: 48,
    style: 'classroom',
  },
  {
    id: 'lh-03',
    floor: 'main-G',
    badge: 'LH-03',
    name: 'LH-03',
    subtitle: 'Classroom',
    category: 'Classrooms',
    hours: '8:00 am to 6:00 pm',
    description: 'Lecture Hall 03 adjacent to Central Library wing.',
    x: 510,
    y: 682,
    w: 74,
    h: 48,
    style: 'classroom',
  },

  // Central Spine (Between Upper & Lower Courtyards)
  {
    id: 'tnp-cell',
    floor: 'main-G',
    badge: 'T&P',
    name: 'Training & Placement',
    subtitle: 'Placement & Career Office',
    category: 'Admin',
    hours: '9:00 am to 6:00 pm',
    description: 'Training & Placement Cell, interview cabins, and corporate relations office.',
    x: 478,
    y: 416,
    w: 118,
    h: 64,
    style: 'admin',
  },
  {
    id: 'computer-lab-g',
    floor: 'main-G',
    badge: 'CL-1',
    name: 'Computer Lab',
    subtitle: 'Central Computing Facility',
    category: 'Labs',
    hours: '8:30 am to 7:00 pm',
    description: 'High-speed central computer laboratory with 120 workstations.',
    x: 602,
    y: 416,
    w: 118,
    h: 64,
    style: 'lab',
  },

  // North Wing & Upper Courtyard Perimeter
  {
    id: 'auditorium',
    floor: 'main-G',
    badge: 'AUD',
    name: 'Auditorium',
    subtitle: 'Main Seminar & Event Hall',
    category: 'Facility',
    hours: '9:00 am to 8:00 pm',
    description: 'Air-conditioned 350-seat main auditorium in the north-east wing.',
    x: 626,
    y: 196,
    w: 142,
    h: 68,
    style: 'admin',
  },
  {
    id: 'exam-office',
    floor: 'main-G',
    badge: 'EXAM',
    name: 'Examination Office',
    subtitle: 'Controller of Examinations',
    category: 'Admin',
    hours: '9:30 am to 5:30 pm',
    description: 'Academic records, transcripts, and examination control office.',
    x: 432,
    y: 232,
    w: 88,
    h: 42,
    style: 'admin',
  },
  {
    id: 'director-office',
    floor: 'main-G',
    badge: 'DIR',
    name: 'Dean & Director Office',
    subtitle: 'Administration',
    category: 'Teachers',
    hours: '9:30 am to 5:30 pm',
    description: 'Office of the Director and Dean of Academic Affairs.',
    x: 526,
    y: 174,
    w: 94,
    h: 46,
    style: 'admin',
  },
  {
    id: 'admin-block',
    floor: 'main-G',
    badge: 'ADM',
    name: 'Administrative Block',
    subtitle: 'General Administration',
    category: 'Admin',
    hours: '9:30 am to 5:30 pm',
    description: 'Student admissions, scholarship desk, and general office.',
    x: 526,
    y: 226,
    w: 94,
    h: 44,
    style: 'admin',
  },
  {
    id: 'accounts-section',
    floor: 'main-G',
    badge: 'ACC',
    name: 'Accounts Section',
    subtitle: 'Finance & Fee Counter',
    category: 'Admin',
    hours: '10:00 am to 4:30 pm',
    description: 'Student fee payment and institute finance office.',
    x: 734,
    y: 274,
    w: 74,
    h: 54,
    style: 'lab',
  },
  {
    id: 'ece-lab-1',
    floor: 'main-G',
    badge: 'ECE-1',
    name: 'ECE Lab 1',
    subtitle: 'Electronics Laboratory',
    category: 'Labs',
    hours: '8:30 am to 5:30 pm',
    description: 'Analog & Communication Electronics laboratory.',
    x: 734,
    y: 334,
    w: 74,
    h: 58,
    style: 'lab',
  },
  {
    id: 'basic-electronics-lab',
    floor: 'main-G',
    badge: 'BEL',
    name: 'Basic Electronics Lab',
    subtitle: 'First-Year Engineering Lab',
    category: 'Labs',
    hours: '8:30 am to 5:30 pm',
    description: 'Introductory circuits, oscilloscope, and breadboard laboratory.',
    x: 734,
    y: 398,
    w: 74,
    h: 58,
    style: 'lab',
  },
  {
    id: 'physics-lab',
    floor: 'main-G',
    badge: 'PHY',
    name: 'Physics Lab',
    subtitle: 'Applied Physics Laboratory',
    category: 'Labs',
    hours: '8:30 am to 5:30 pm',
    description: 'Optics, solid-state, and applied physics laboratory near West Back Gate.',
    x: 392,
    y: 282,
    w: 72,
    h: 62,
    style: 'lab',
  },
  {
    id: 'chemistry-lab',
    floor: 'main-G',
    badge: 'CHM',
    name: 'Chemistry Lab',
    subtitle: 'Applied Chemistry Laboratory',
    category: 'Labs',
    hours: '8:30 am to 5:30 pm',
    description: 'Engineering chemistry analytical and wet lab.',
    x: 392,
    y: 350,
    w: 72,
    h: 62,
    style: 'lab',
  },
  {
    id: 'workshop',
    floor: 'main-G',
    badge: 'WKS',
    name: 'Engineering Workshop',
    subtitle: 'Mechanical & Manufacturing Lab',
    category: 'Labs',
    hours: '8:30 am to 5:00 pm',
    description: 'Carpentry, fitting, machining, and welding workshop.',
    x: 734,
    y: 462,
    w: 74,
    h: 64,
    style: 'lab',
  },

  // South Wing & Lower Courtyard Perimeter
  {
    id: 'central-library-g',
    floor: 'main-G',
    badge: 'LIB',
    name: 'Central Library',
    subtitle: 'Library • Ground Floor Circulation',
    category: 'Library',
    hours: '8:00 am to 9:00 pm',
    description: 'Central Library main issue/return desk, reference stacks, and digital archive (Room 140).',
    x: 646,
    y: 734,
    w: 122,
    h: 58,
    style: 'library',
  },
  {
    id: 'canteen-g',
    floor: 'main-G',
    badge: 'FOOD',
    name: 'Canteen / Cafeteria',
    subtitle: 'Food & Refreshments',
    category: 'Food',
    hours: '8:00 am to 8:00 pm',
    description: 'Campus cafeteria serving meals, snacks, tea, and coffee.',
    x: 734,
    y: 652,
    w: 74,
    h: 64,
    style: 'food',
  },
  {
    id: 'medical-room',
    floor: 'main-G',
    badge: 'MED',
    name: 'Medical Room',
    subtitle: 'Campus Health Center',
    category: 'Facility',
    hours: '8:00 am to 8:00 pm',
    description: 'First-aid, resident doctor consultation, and emergency medical care.',
    x: 472,
    y: 736,
    w: 76,
    h: 56,
    style: 'default',
  },
  {
    id: 'washroom-boys-g',
    floor: 'main-G',
    badge: 'WC-M',
    name: "Boys' Washroom (G)",
    subtitle: 'Toilets • Ground Floor',
    category: 'Toilets',
    hours: '7:00 am to 9:00 pm',
    description: 'Ground floor gents restroom and drinking water point.',
    x: 734,
    y: 532,
    w: 74,
    h: 54,
    style: 'gate',
  },
  {
    id: 'washroom-girls-g',
    floor: 'main-G',
    badge: 'WC-F',
    name: "Girls' Washroom (G)",
    subtitle: 'Toilets • Ground Floor',
    category: 'Toilets',
    hours: '7:00 am to 9:00 pm',
    description: 'Ground floor ladies restroom and common room.',
    x: 734,
    y: 592,
    w: 74,
    h: 54,
    style: 'gate',
  },
  {
    id: 'server-room',
    floor: 'main-G',
    badge: 'NET',
    name: 'Server Room',
    subtitle: 'IT & Campus Network NOC',
    category: 'Labs',
    hours: '9:00 am to 6:00 pm',
    description: 'Central campus fiber-optic backbone and Wi-Fi controller room.',
    x: 590,
    y: 682,
    w: 70,
    h: 48,
    style: 'default',
  },
  {
    id: 'electrical-maint',
    floor: 'main-G',
    badge: 'ELEC',
    name: 'Electrical Maintenance',
    subtitle: 'Estate & Power Control',
    category: 'Facility',
    hours: '8:00 am to 6:00 pm',
    description: 'Main building power distribution and maintenance office.',
    x: 666,
    y: 682,
    w: 62,
    h: 48,
    style: 'default',
  },
];

// 1st Floor Rooms (View 3: #/floor/main-1) - E-Shaped Multi-Wing Architectural Layout
const FIRST_FLOOR_ITEMS: MapItem[] = [
  // Central Spine Lecture Halls (LH-04 to LH-11 with exact room badges)
  {
    id: 'lh-04',
    floor: 'main-1',
    badge: '239',
    name: 'LH-04',
    subtitle: 'Classroom',
    category: 'Classrooms',
    hours: '8:00 am to 6:00 pm',
    description: 'First floor smart lecture hall LH-04 (Room 239).',
    x: 422,
    y: 432,
    w: 66,
    h: 64,
    style: 'classroom',
  },
  {
    id: 'lh-05',
    floor: 'main-1',
    badge: '237',
    name: 'LH-05',
    subtitle: 'Classroom',
    category: 'Classrooms',
    hours: '8:00 am to 6:00 pm',
    description: 'First floor lecture hall LH-05 (Room 237).',
    x: 494,
    y: 432,
    w: 66,
    h: 64,
    style: 'classroom',
  },
  {
    id: 'lh-06',
    floor: 'main-1',
    badge: '236',
    name: 'LH-06',
    subtitle: 'Classroom',
    category: 'Classrooms',
    hours: '8:00 am to 6:00 pm',
    description: 'First floor lecture hall LH-06 (Room 236).',
    x: 566,
    y: 432,
    w: 66,
    h: 64,
    style: 'classroom',
  },
  {
    id: 'lh-07',
    floor: 'main-1',
    badge: '218',
    name: 'LH-07',
    subtitle: 'Classroom',
    category: 'Classrooms',
    hours: '8:00 am to 6:00 pm',
    description: 'First floor lecture hall LH-07 (Room 218).',
    x: 638,
    y: 432,
    w: 66,
    h: 64,
    style: 'classroom',
  },
  {
    id: 'lh-08',
    floor: 'main-1',
    badge: '216',
    name: 'LH-08',
    subtitle: 'Classroom',
    category: 'Classrooms',
    hours: '8:00 am to 6:00 pm',
    description: 'First floor lecture hall LH-08 (Room 216).',
    x: 422,
    y: 504,
    w: 66,
    h: 62,
    style: 'classroom',
  },
  {
    id: 'lh-09',
    floor: 'main-1',
    badge: '217',
    name: 'LH-09',
    subtitle: 'Classroom',
    category: 'Classrooms',
    hours: '8:00 am to 6:00 pm',
    description: 'First floor lecture hall LH-09 (Room 217).',
    x: 494,
    y: 504,
    w: 66,
    h: 62,
    style: 'classroom',
  },
  {
    id: 'lh-10',
    floor: 'main-1',
    badge: '215',
    name: 'LH-10',
    subtitle: 'Classroom',
    category: 'Classrooms',
    hours: '8:00 am to 6:00 pm',
    description: 'First floor lecture hall LH-10 (Room 215).',
    x: 566,
    y: 504,
    w: 66,
    h: 62,
    style: 'classroom',
  },
  {
    id: 'lh-11',
    floor: 'main-1',
    badge: '214',
    name: 'LH-11',
    subtitle: 'Classroom',
    category: 'Classrooms',
    hours: '8:00 am to 6:00 pm',
    description: 'First floor lecture hall LH-11 (Room 214).',
    x: 638,
    y: 504,
    w: 66,
    h: 62,
    style: 'classroom',
  },

  // North Wing (Management & Departmental Labs)
  {
    id: 'dsd-lab',
    floor: 'main-1',
    badge: 'DSD',
    name: 'Digital System Design Lab',
    subtitle: 'ECE Laboratory • 1st Floor',
    category: 'Labs',
    hours: '8:30 am to 5:30 pm',
    description: 'FPGA, Verilog, and Digital Logic Design laboratory.',
    x: 582,
    y: 162,
    w: 94,
    h: 54,
    style: 'lab',
  },
  {
    id: 'signals-lab',
    floor: 'main-1',
    badge: 'DSP',
    name: 'Signals & Systems Lab',
    subtitle: 'ECE / EEE Laboratory',
    category: 'Labs',
    hours: '8:30 am to 5:30 pm',
    description: 'Digital Signal Processing & MATLAB simulation lab.',
    x: 682,
    y: 162,
    w: 94,
    h: 54,
    style: 'lab',
  },
  {
    id: 'microprocessor-lab',
    floor: 'main-1',
    badge: 'MPMC',
    name: 'Microprocessor Lab',
    subtitle: 'Embedded Systems Lab',
    category: 'Labs',
    hours: '8:30 am to 5:30 pm',
    description: '8085/8086, ARM microcontroller, and embedded interfacing lab.',
    x: 472,
    y: 234,
    w: 112,
    h: 52,
    style: 'lab',
  },
  {
    id: 'cad-lab',
    floor: 'main-1',
    badge: 'CAD',
    name: 'CAD / Simulation Lab',
    subtitle: 'Computing & Design Lab',
    category: 'Labs',
    hours: '8:30 am to 6:00 pm',
    description: 'AutoCAD, VLSI, and engineering simulation workstation room.',
    x: 590,
    y: 234,
    w: 112,
    h: 52,
    style: 'lab',
  },

  // East Connector Wing (Faculty Cabins & Washrooms)
  {
    id: 'ece-faculty',
    floor: 'main-1',
    badge: 'FAC-E',
    name: 'ECE Faculty Cabin',
    subtitle: 'Teachers • Dept. of Electronics',
    category: 'Teachers',
    hours: '9:00 am to 5:30 pm',
    description: 'Faculty offices for Electronics & Communication Engineering.',
    x: 724,
    y: 280,
    w: 76,
    h: 58,
    style: 'admin',
  },
  {
    id: 'cse-faculty',
    floor: 'main-1',
    badge: 'FAC-C',
    name: 'CSE Faculty Cabin',
    subtitle: 'Teachers • Dept. of Computer Science',
    category: 'Teachers',
    hours: '9:00 am to 5:30 pm',
    description: 'Faculty offices for Computer Science & Engineering.',
    x: 724,
    y: 344,
    w: 76,
    h: 58,
    style: 'admin',
  },
  {
    id: 'eee-faculty',
    floor: 'main-1',
    badge: 'FAC-L',
    name: 'EEE Faculty Cabin',
    subtitle: 'Teachers • Dept. of Electrical Engg.',
    category: 'Teachers',
    hours: '9:00 am to 5:30 pm',
    description: 'Faculty offices for Electrical & Electronics Engineering.',
    x: 724,
    y: 408,
    w: 76,
    h: 58,
    style: 'admin',
  },
  {
    id: 'hod-ece',
    floor: 'main-1',
    badge: 'HOD',
    name: 'HOD Office (ECE)',
    subtitle: 'Teachers • Head of Department',
    category: 'Teachers',
    hours: '9:30 am to 5:30 pm',
    description: 'Head of Department office and departmental meeting room.',
    x: 724,
    y: 472,
    w: 76,
    h: 54,
    style: 'admin',
  },
  {
    id: 'washroom-boys-1',
    floor: 'main-1',
    badge: 'WC-M1',
    name: "Boys' Washroom (1st Floor)",
    subtitle: 'Toilets • 1st Floor',
    category: 'Toilets',
    hours: '7:00 am to 9:00 pm',
    description: 'First floor gents restroom near central staircase.',
    x: 724,
    y: 532,
    w: 76,
    h: 46,
    style: 'gate',
  },
  {
    id: 'washroom-girls-1',
    floor: 'main-1',
    badge: 'WC-F1',
    name: "Girls' Washroom (1st Floor)",
    subtitle: 'Toilets • 1st Floor',
    category: 'Toilets',
    hours: '7:00 am to 9:00 pm',
    description: 'First floor ladies restroom near central staircase.',
    x: 724,
    y: 584,
    w: 76,
    h: 46,
    style: 'gate',
  },
  {
    id: 'water-station-1',
    floor: 'main-1',
    badge: 'H2O',
    name: 'Drinking Water Station',
    subtitle: 'Food & Refreshments • RO Water',
    category: 'Food',
    hours: '24 Hours',
    description: 'Chilled RO drinking water and snack vending area on 1st floor.',
    x: 364,
    y: 470,
    w: 50,
    h: 56,
    style: 'food',
  },

  // South Wing (Seminar Hall & Central Library 1st Floor Reading Hall)
  {
    id: 'seminar-hall-1',
    floor: 'main-1',
    badge: 'SEM-1',
    name: 'Seminar Hall 1',
    subtitle: 'Departmental Presentation Hall',
    category: 'Classrooms',
    hours: '9:00 am to 6:00 pm',
    description: 'Audio-visual equipped seminar and thesis defense hall.',
    x: 446,
    y: 668,
    w: 136,
    h: 58,
    style: 'admin',
  },
  {
    id: 'central-library-1',
    floor: 'main-1',
    badge: 'LIB-1',
    name: 'Central Library (1st Floor)',
    subtitle: 'Library • Reading Hall & Periodicals',
    category: 'Library',
    hours: '8:00 am to 9:00 pm',
    description: 'Quiet study reading hall, technical journals, and thesis archive.',
    x: 646,
    y: 668,
    w: 134,
    h: 92,
    style: 'library',
  },
];


const ALL_ITEMS: MapItem[] = [...CAMPUS_ITEMS, ...GROUND_FLOOR_ITEMS, ...FIRST_FLOOR_ITEMS];
const ITEM_BY_ID = new Map<string, MapItem>(ALL_ITEMS.map((item) => [item.id, item]));
const ITEMS_BY_FLOOR: Record<FloorId, MapItem[]> = {
  campus: CAMPUS_ITEMS,
  'main-G': GROUND_FLOOR_ITEMS,
  'main-1': FIRST_FLOOR_ITEMS,
};

// ============================================================================
// GEOMETRY HELPERS
// ============================================================================

const VIEW_W = 1200;
const VIEW_H = 1000;
const VIEW_CX = VIEW_W / 2;
const VIEW_CY = VIEW_H / 2;

const clampNum = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const rectCenter = (r: Rect): Point => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
const clampToRect = (p: Point, r: Rect): Point => ({
  x: clampNum(p.x, r.x, r.x + r.w),
  y: clampNum(p.y, r.y, r.y + r.h),
});

function boundsOf(rects: Rect[]): Bounds {
  const b = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const r of rects) {
    b.minX = Math.min(b.minX, r.x);
    b.minY = Math.min(b.minY, r.y);
    b.maxX = Math.max(b.maxX, r.x + r.w);
    b.maxY = Math.max(b.maxY, r.y + r.h);
  }
  return b;
}

function boundsOfPoints(points: Point[]): Bounds {
  return boundsOf(points.map((p) => ({ x: p.x, y: p.y, w: 0, h: 0 })));
}

function projectOnSegment(p: Point, a: Point, b: Point) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : clampNum(((p.x - a.x) * dx + (p.y - a.y) * dy) / len2, 0, 1);
  const point = { x: a.x + t * dx, y: a.y + t * dy };
  return { point, dist: dist(p, point) };
}

function segmentIntersection(p: Point, p2: Point, q: Point, q2: Point): Point | null {
  const rx = p2.x - p.x;
  const ry = p2.y - p.y;
  const sx = q2.x - q.x;
  const sy = q2.y - q.y;
  const denom = rx * sy - ry * sx;
  if (Math.abs(denom) < 1e-9) return null;
  const t = ((q.x - p.x) * sy - (q.y - p.y) * sx) / denom;
  const u = ((q.x - p.x) * ry - (q.y - p.y) * rx) / denom;
  if (t < -1e-9 || t > 1 + 1e-9 || u < -1e-9 || u > 1 + 1e-9) return null;
  return { x: p.x + t * rx, y: p.y + t * ry };
}

function pointRectDistance(p: Point, r: Rect): number {
  const dx = Math.max(r.x - p.x, 0, p.x - (r.x + r.w));
  const dy = Math.max(r.y - p.y, 0, p.y - (r.y + r.h));
  return Math.hypot(dx, dy);
}

/** Exact distance between a rectangle (or a point, when w = h = 0) and a segment. */
function rectSegmentDistance(r: Rect, a: Point, b: Point): number {
  const corners = [
    { x: r.x, y: r.y },
    { x: r.x + r.w, y: r.y },
    { x: r.x + r.w, y: r.y + r.h },
    { x: r.x, y: r.y + r.h },
  ];
  if (r.w > 0 && r.h > 0) {
    if (pointRectDistance(a, r) === 0 || pointRectDistance(b, r) === 0) return 0;
    for (let i = 0; i < 4; i++) if (segmentIntersection(a, b, corners[i], corners[(i + 1) % 4])) return 0;
  }
  let d = Math.min(pointRectDistance(a, r), pointRectDistance(b, r));
  for (const c of corners) d = Math.min(d, projectOnSegment(c, a, b).dist);
  return d;
}

// ============================================================================
// FLOORS
// ============================================================================

// Floor-plan shells (also used to work out how much of the canvas each floor needs)
const GROUND_SHELL: Rect = { x: 384, y: 166, w: 432, h: 634 };
const FIRST_FLOOR_SHELLS: Rect[] = [
  { x: 462, y: 152, w: 324, h: 144 },
  { x: 714, y: 270, w: 96, h: 390 },
  { x: 356, y: 420, w: 364, h: 156 },
  { x: 436, y: 656, w: 354, h: 114 },
];

const FLOOR_BOUNDS: Record<FloorId, Bounds> = {
  // Items + the entrance avenue and its road label
  campus: boundsOf([...CAMPUS_ITEMS, { x: 470, y: 768, w: 260, h: 136 }]),
  'main-G': boundsOf([...GROUND_FLOOR_ITEMS, GROUND_SHELL]),
  'main-1': boundsOf([...FIRST_FLOOR_ITEMS, ...FIRST_FLOOR_SHELLS]),
};

// ============================================================================
// BIT PATNA GEOGRAPHIC CALIBRATION & DEVICE GPS PROJECTOR
// ============================================================================
// BIT Patna Campus coordinates (~25.59556° N, 85.08639° E, near JPNI Airport)
// mapped to the Campus Map SVG coordinate space (viewBox="0 0 1200 1000").
const BIT_PATNA_GEO_BOUNDS = {
  centerLat: 25.59556,
  centerLng: 85.08639,
  // Approximate degree span per SVG unit around Patna latitude (~111 km lat, ~100.4 km lng)
  latPerSvgUnit: 0.0000034,
  lngPerSvgUnit: 0.0000038,
  centerSvgX: 600,
  centerSvgY: 485,
};

/**
 * One scale for everything on the campus map: the GPS calibration above says
 * one SVG unit ≈ 0.38 m, so walking distances use the same figure. (They used
 * 0.28 m before, which disagreed with the GPS projection.) Floor plans are drawn
 * at their own scale and keep the original 0.28 m per unit.
 */
const CAMPUS_METERS_PER_UNIT = BIT_PATNA_GEO_BOUNDS.latPerSvgUnit * 111_320;
const WALKING_METERS_PER_MIN = 75;

interface FloorMeta {
  tag: string;
  superTitle: string;
  title: string;
  listHeader: string;
  disclaimer: string;
  metersPerUnit: number;
  focusPxPerUnit: number;
}

const INDOOR_DISCLAIMER = "Room sizes and walking distances are approximate, and some rooms don't have names yet.";

const FLOORS: Record<FloorId, FloorMeta> = {
  campus: {
    tag: 'Campus',
    superTitle: 'BIT Patna',
    title: 'Campus',
    listHeader: 'Around campus',
    disclaimer: 'Distances are approximate.',
    metersPerUnit: CAMPUS_METERS_PER_UNIT,
    focusPxPerUnit: 1.2,
  },
  'main-G': {
    tag: 'Ground Floor',
    superTitle: 'Main Building',
    title: 'Ground floor',
    listHeader: 'On the ground floor',
    disclaimer: INDOOR_DISCLAIMER,
    metersPerUnit: 0.28,
    focusPxPerUnit: 1.35,
  },
  'main-1': {
    tag: '1st Floor',
    superTitle: 'Main Building',
    title: '1st floor',
    listHeader: 'On the 1st floor',
    disclaimer: INDOOR_DISCLAIMER,
    metersPerUnit: 0.28,
    focusPxPerUnit: 1.35,
  },
};

/** Sensible starting points when you ask for directions without GPS. */
const DEFAULT_ORIGINS: Record<FloorId, [string, string]> = {
  campus: ['main-building', 'bh-1'],
  'main-G': ['main-gate', 'central-library-g'],
  'main-1': ['lh-04', 'central-library-1'],
};

function defaultOriginFor(target: MapItem): string {
  const [first, second] = DEFAULT_ORIGINS[target.floor];
  return target.id === first ? second : first;
}

interface CampusFix extends Point {
  onCampus: boolean;
  distanceM: number;
}

function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = Math.PI / 180;
  const dLat = (lat2 - lat1) * toRad;
  const dLng = (lng2 - lng1) * toRad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(a));
}

/**
 * Projects a GPS fix into campus-map coordinates. Positions outside the campus are
 * reported as off-campus instead of being pinned to the edge of the map.
 */
function projectGpsToCampus(lat: number, lng: number): CampusFix {
  const g = BIT_PATNA_GEO_BOUNDS;
  const x = g.centerSvgX + (lng - g.centerLng) / g.lngPerSvgUnit;
  const y = g.centerSvgY - (lat - g.centerLat) / g.latPerSvgUnit;
  const b = FLOOR_BOUNDS.campus;
  const margin = 60; // ≈ 23 m of slack for GPS error at the boundary
  const onCampus = x >= b.minX - margin && x <= b.maxX + margin && y >= b.minY - margin && y <= b.maxY + margin;
  return { x, y, onCampus, distanceM: distanceMeters(lat, lng, g.centerLat, g.centerLng) };
}

function formatDistance(m: number): string {
  return m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`;
}

// ============================================================================
// WALKWAY & CORRIDOR NETWORK (SHORTEST-PATH ROUTING)
// ============================================================================
// Routes are found with Dijkstra over the walkways below, so they follow corridors
// instead of a fixed spine. Each room joins the network at the corridor it faces
// (or through its doors, when it has them).

type CorridorKind = 'main' | 'lane';

interface Corridor {
  a: Point;
  b: Point;
  kind: CorridorKind;
}

const corridor = (x1: number, y1: number, x2: number, y2: number, kind: CorridorKind = 'lane'): Corridor => ({
  a: { x: x1, y: y1 },
  b: { x: x2, y: y2 },
  kind,
});

const CORRIDORS: Record<FloorId, Corridor[]> = {
  campus: [
    corridor(490, 162, 490, 572, 'main'), // West walkway (hostels & courts)
    corridor(418, 572, 782, 572, 'main'), // Plaza in front of the Main Building
    corridor(718, 312, 718, 572, 'main'), // East walkway (Girls' Hostel side)
    corridor(718, 312, 845, 312, 'main'), // Staff quarters road
    corridor(600, 762, 600, 868, 'main'), // Entrance avenue to Airport Road
    corridor(490, 162, 600, 162), // Path to the Badminton Court
    corridor(490, 258, 700, 258), // Lane between BH-3 and BH-2
    corridor(490, 352, 718, 352), // Lane between BH-2 and the Play Ground
    corridor(418, 572, 418, 762), // Main Building, west side
    corridor(782, 572, 782, 762), // Main Building, east side
    corridor(418, 762, 782, 762), // Main Building, south side
  ],
  'main-G': [
    corridor(400, 278, 730, 278), // North corridor
    corridor(468, 278, 468, 678), // West corridor
    corridor(730, 278, 730, 730), // East corridor, down to the library
    corridor(468, 410, 730, 410), // Between the north courtyard and T&P / Computer Lab
    corridor(468, 486, 730, 486), // Between T&P / Computer Lab and the south courtyard
    corridor(468, 678, 730, 678), // South corridor
    corridor(386, 445, 468, 445), // West back gate
    corridor(623, 166, 623, 278), // Big back gate passage
    corridor(587, 678, 587, 806), // Main gate foyer
    corridor(548, 758, 646, 758), // Entrance lobby (Medical Room ↔ Library)
  ],
  'main-1': [
    corridor(470, 225, 714, 225), // North wing corridor
    corridor(714, 225, 714, 662), // East wing corridor
    corridor(418, 500, 714, 500), // Lecture hall corridor
    corridor(446, 662, 714, 662), // South wing corridor
  ],
};

interface RouteEndpoint {
  id: string;
  name: string;
  rect: Rect;
  doors?: Point[];
}

interface Attachment {
  door: Point;
  access: Point;
  cost: number;
}

type StepIcon = 'start' | 'left' | 'right' | 'straight' | 'arrive';

interface RouteStep {
  icon: StepIcon;
  text: string;
}

interface RouteResult {
  points: Point[];
  d: string;
  meters: number;
  minutes: number;
  steps: RouteStep[];
  bounds: Bounds;
}

interface Graph {
  nodes: Point[];
  adj: Array<Array<[number, number]>>;
  idOf: (p: Point) => number | undefined;
}

const ATTACH_SLACK = 12;

function endpointForItem(item: MapItem): RouteEndpoint {
  return {
    id: item.id,
    name: item.name,
    rect: { x: item.x, y: item.y, w: item.w, h: item.h },
    doors: item.doors && item.doors.length > 0 ? item.doors : undefined,
  };
}

/** Where an endpoint can step onto the network: its nearest corridor, plus any other corridor it faces almost as closely. */
function attachmentsFor(ep: RouteEndpoint, segs: Corridor[]): Attachment[] {
  const sources: Array<{ rect: Rect; door?: Point }> = ep.doors
    ? ep.doors.map((d) => ({ rect: { x: d.x, y: d.y, w: 0, h: 0 }, door: d }))
    : [{ rect: ep.rect }];
  const out: Attachment[] = [];
  for (const src of sources) {
    const dists = segs.map((s) => rectSegmentDistance(src.rect, s.a, s.b));
    const best = Math.min(...dists);
    const center = rectCenter(src.rect);
    segs.forEach((s, i) => {
      if (dists[i] > best + ATTACH_SLACK) return;
      const access = projectOnSegment(center, s.a, s.b).point;
      const door = src.door ?? clampToRect(access, src.rect);
      const straight = Math.abs(door.x - access.x) < 0.5 || Math.abs(door.y - access.y) < 0.5;
      // Secondary entrances must face the corridor squarely; no diagonal shortcuts through walls.
      if (dists[i] > best && !straight) return;
      out.push({ door, access, cost: dist(door, access) });
    });
  }
  return out;
}

function buildGraph(segs: Corridor[], extraPoints: Point[]): Graph {
  const nodes: Point[] = [];
  const index = new Map<string, number>();
  const keyOf = (p: Point) => `${Math.round(p.x * 10)},${Math.round(p.y * 10)}`;
  const nodeId = (p: Point) => {
    const key = keyOf(p);
    let id = index.get(key);
    if (id === undefined) {
      id = nodes.length;
      nodes.push(p);
      index.set(key, id);
    }
    return id;
  };

  const pointsOnSeg: Point[][] = segs.map((s) => [s.a, s.b]);
  for (let i = 0; i < segs.length; i++) {
    for (let j = i + 1; j < segs.length; j++) {
      const p = segmentIntersection(segs[i].a, segs[i].b, segs[j].a, segs[j].b);
      if (p) {
        pointsOnSeg[i].push(p);
        pointsOnSeg[j].push(p);
      }
    }
  }
  for (const p of extraPoints) {
    segs.forEach((s, i) => {
      if (projectOnSegment(p, s.a, s.b).dist < 0.05) pointsOnSeg[i].push(p);
    });
  }

  const adj: Array<Array<[number, number]>> = [];
  const link = (u: number, v: number, w: number) => {
    if (!adj[u]) adj[u] = [];
    if (!adj[v]) adj[v] = [];
    adj[u].push([v, w]);
    adj[v].push([u, w]);
  };
  segs.forEach((s, i) => {
    const sorted = pointsOnSeg[i]
      .map((p) => ({ p, t: dist(s.a, p) }))
      .sort((m, n) => m.t - n.t);
    for (let k = 1; k < sorted.length; k++) {
      const u = nodeId(sorted[k - 1].p);
      const v = nodeId(sorted[k].p);
      if (u !== v) link(u, v, sorted[k].t - sorted[k - 1].t);
    }
  });

  return { nodes, adj, idOf: (p) => index.get(keyOf(p)) };
}

function shortestPath(graph: Graph, starts: Map<number, Attachment>, ends: Map<number, Attachment>) {
  const n = graph.nodes.length;
  const best = new Array<number>(n).fill(Infinity);
  const prev = new Array<number>(n).fill(-1);
  const done = new Array<boolean>(n).fill(false);
  starts.forEach((att, id) => {
    best[id] = Math.min(best[id], att.cost);
  });
  let total = Infinity;
  let exit = -1;
  for (;;) {
    let u = -1;
    let du = Infinity;
    for (let i = 0; i < n; i++) {
      if (!done[i] && best[i] < du) {
        du = best[i];
        u = i;
      }
    }
    if (u === -1 || du >= total) break;
    done[u] = true;
    const endAtt = ends.get(u);
    if (endAtt && du + endAtt.cost < total) {
      total = du + endAtt.cost;
      exit = u;
    }
    for (const [v, w] of graph.adj[u] ?? []) {
      if (du + w < best[v]) {
        best[v] = du + w;
        prev[v] = u;
      }
    }
  }
  if (exit === -1) return null;
  const path: number[] = [];
  for (let v = exit; v !== -1; v = prev[v]) path.unshift(v);
  return path;
}

function simplifyPath(points: Point[]): Point[] {
  const out: Point[] = [];
  for (const p of points) {
    const last = out[out.length - 1];
    if (last && dist(last, p) < 0.01) continue;
    if (out.length >= 2) {
      const a = out[out.length - 2];
      const cross = (last.x - a.x) * (p.y - last.y) - (last.y - a.y) * (p.x - last.x);
      const dot = (last.x - a.x) * (p.x - last.x) + (last.y - a.y) * (p.y - last.y);
      if (Math.abs(cross) < 0.01 && dot > 0) {
        out[out.length - 1] = p;
        continue;
      }
    }
    out.push(p);
  }
  return out;
}

const COMPASS_POINTS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];

function compassOf(ux: number, uy: number): string {
  const deg = (Math.atan2(ux, -uy) * 180) / Math.PI;
  return COMPASS_POINTS[((Math.round(deg / 45) % 8) + 8) % 8];
}

function formatMeters(m: number): string {
  const r = m < 20 ? Math.max(1, Math.round(m)) : Math.round(m / 5) * 5;
  return `${r} m`;
}

/** Turn-by-turn steps from a route polyline (SVG y points down, the map is north-up). */
function buildSteps(points: Point[], metersPerUnit: number, destination: string): RouteStep[] {
  interface Leg {
    ux: number;
    uy: number;
    m: number;
  }
  const legs: Leg[] = [];
  for (let i = 1; i < points.length; i++) {
    const dx = points[i].x - points[i - 1].x;
    const dy = points[i].y - points[i - 1].y;
    const len = Math.hypot(dx, dy);
    if (len > 1e-6) legs.push({ ux: dx / len, uy: dy / len, m: len * metersPerUnit });
  }
  if (legs.length === 0) return [{ icon: 'arrive', text: `Arrive at ${destination}` }];

  const MIN_STEP_M = 4.5;
  // Which side the destination's door is on, when that last door step is too short to mention
  let side = '';
  const lastLeg = legs[legs.length - 1];
  if (legs.length >= 2 && lastLeg.m < MIN_STEP_M) {
    const before = legs[legs.length - 2];
    const cross = before.ux * lastLeg.uy - before.uy * lastLeg.ux;
    if (Math.abs(cross) > 0.5) side = cross > 0 ? 'right' : 'left';
  }

  let mainLegs = legs.filter((l) => l.m >= MIN_STEP_M);
  if (mainLegs.length === 0) mainLegs = [legs.reduce((a, b) => (b.m > a.m ? b : a))];
  const merged: Leg[] = [];
  for (const leg of mainLegs) {
    const last = merged[merged.length - 1];
    if (last && last.ux * leg.ux + last.uy * leg.uy > 0.97) last.m += leg.m;
    else merged.push({ ...leg });
  }

  const steps: RouteStep[] = [
    { icon: 'start', text: `Head ${compassOf(merged[0].ux, merged[0].uy)} for ${formatMeters(merged[0].m)}` },
  ];
  for (let i = 1; i < merged.length; i++) {
    const a = merged[i - 1];
    const b = merged[i];
    const angle = (Math.atan2(a.ux * b.uy - a.uy * b.ux, a.ux * b.ux + a.uy * b.uy) * 180) / Math.PI;
    const walk = formatMeters(b.m);
    if (Math.abs(angle) < 25) steps.push({ icon: 'straight', text: `Continue straight for ${walk}` });
    else if (Math.abs(angle) > 155) steps.push({ icon: 'left', text: `Turn around and walk ${walk}` });
    else {
      const dir = angle > 0 ? 'right' : 'left';
      steps.push({ icon: dir, text: `Turn ${Math.abs(angle) < 60 ? 'slight ' : ''}${dir}, walk ${walk}` });
    }
  }
  steps.push({ icon: 'arrive', text: side ? `Arrive at ${destination}, on your ${side}` : `Arrive at ${destination}` });
  return steps;
}

function computeRoute(floor: FloorId, from: RouteEndpoint, to: RouteEndpoint): RouteResult | null {
  if (from.id === to.id) return null;
  const segs = CORRIDORS[floor];
  const startAtts = attachmentsFor(from, segs);
  const endAtts = attachmentsFor(to, segs);
  const graph = buildGraph(segs, [...startAtts, ...endAtts].map((a) => a.access));

  const bestPerNode = (atts: Attachment[]) => {
    const m = new Map<number, Attachment>();
    for (const att of atts) {
      const id = graph.idOf(att.access);
      if (id === undefined) continue;
      const current = m.get(id);
      if (!current || att.cost < current.cost) m.set(id, att);
    }
    return m;
  };
  const starts = bestPerNode(startAtts);
  const ends = bestPerNode(endAtts);
  const path = shortestPath(graph, starts, ends);
  if (!path) return null;

  const first = starts.get(path[0]);
  const last = ends.get(path[path.length - 1]);
  if (!first || !last) return null;
  const points = simplifyPath([first.door, ...path.map((id) => graph.nodes[id]), last.door]);

  let units = 0;
  for (let i = 1; i < points.length; i++) units += dist(points[i - 1], points[i]);
  const metersPerUnit = FLOORS[floor].metersPerUnit;
  const meters = Math.max(5, Math.round(units * metersPerUnit));
  return {
    points,
    d: points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' '),
    meters,
    minutes: Math.max(1, Math.ceil(meters / WALKING_METERS_PER_MIN)),
    steps: buildSteps(points, metersPerUnit, to.name),
    bounds: boundsOfPoints(points),
  };
}

// ============================================================================
// SEARCH
// ============================================================================

const normalizeText = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const SEARCH_INDEX = ALL_ITEMS.map((item, order) => ({
  item,
  order,
  name: normalizeText(item.name),
  badge: normalizeText(item.badge),
  haystack: normalizeText(
    [item.name, item.badge, item.subtitle, item.category, item.description, item.id.replace(/-/g, ' '), FLOORS[item.floor].tag].join(' '),
  ),
}));

/** All words must match. Name and room-code hits rank first, then the floor you're on. */
function searchItems(query: string, category: ItemCategory | null, floor: FloorId): MapItem[] {
  const q = normalizeText(query.trim());
  const tokens = q.split(/\s+/).filter(Boolean);
  if (tokens.length === 0 && !category) return ITEMS_BY_FLOOR[floor];

  const hits: Array<{ item: MapItem; score: number; order: number }> = [];
  for (const entry of SEARCH_INDEX) {
    if (category && entry.item.category !== category) continue;
    if (!tokens.every((t) => entry.haystack.includes(t))) continue;
    let score = 0;
    if (q) {
      if (entry.badge === q || entry.name === q) score = 100;
      else if (entry.name.startsWith(q) || entry.badge.startsWith(q)) score = 80;
      else if (entry.name.includes(q)) score = 60;
      else if (tokens.every((t) => entry.name.includes(t) || entry.badge.includes(t))) score = 40;
    }
    if (entry.item.floor === floor) score += 5;
    hits.push({ item: entry.item, score, order: entry.order });
  }
  hits.sort((a, b) => b.score - a.score || a.order - b.order);
  return hits.map((h) => h.item);
}

// ============================================================================
// OPENING HOURS (always evaluated in campus time, IST)
// ============================================================================

interface ParsedHours {
  open: number;
  close: number;
  openLabel: string;
  closeLabel: string;
}

const HOURS_CACHE = new Map<string, ParsedHours | 'always' | null>();

function parseHours(hours: string): ParsedHours | 'always' | null {
  const cached = HOURS_CACHE.get(hours);
  if (cached !== undefined) return cached;
  let result: ParsedHours | 'always' | null = null;
  if (/^\s*24\s*hours/i.test(hours)) result = 'always';
  else {
    const m = hours.match(/(\d{1,2}):(\d{2})\s*(am|pm)\s*(?:to|-|–)\s*(\d{1,2}):(\d{2})\s*(am|pm)/i);
    if (m) {
      const toMin = (h: string, mm: string, ap: string) => ((Number(h) % 12) + (ap.toLowerCase() === 'pm' ? 12 : 0)) * 60 + Number(mm);
      result = {
        open: toMin(m[1], m[2], m[3]),
        close: toMin(m[4], m[5], m[6]),
        openLabel: `${m[1]}:${m[2]} ${m[3].toLowerCase()}`,
        closeLabel: `${m[4]}:${m[5]} ${m[6].toLowerCase()}`,
      };
    }
  }
  HOURS_CACHE.set(hours, result);
  return result;
}

function openStatus(hours: string, nowMin: number): { open: boolean; label: string } | null {
  const parsed = parseHours(hours);
  if (!parsed) return null;
  if (parsed === 'always') return { open: true, label: 'Open 24 hours' };
  const { open, close } = parsed;
  const isOpen = close > open ? nowMin >= open && nowMin < close : nowMin >= open || nowMin < close;
  if (isOpen) {
    const left = (close - nowMin + 1440) % 1440;
    return { open: true, label: left <= 30 ? `Closes soon, at ${parsed.closeLabel}` : `Open now, until ${parsed.closeLabel}` };
  }
  return { open: false, label: `Closed, opens at ${parsed.openLabel}` };
}

let campusClockFormatter: Intl.DateTimeFormat | null | undefined;

function campusMinutesNow(): number {
  const now = new Date();
  if (campusClockFormatter === undefined) {
    try {
      campusClockFormatter = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    } catch {
      campusClockFormatter = null;
    }
  }
  if (!campusClockFormatter) return now.getHours() * 60 + now.getMinutes();
  const parts = campusClockFormatter.formatToParts(now);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return (get('hour') % 24) * 60 + get('minute');
}

function useCampusClock(): number {
  const [minutes, setMinutes] = useState(campusMinutesNow);
  useEffect(() => {
    const id = window.setInterval(() => setMinutes(campusMinutesNow()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  return minutes;
}

// ============================================================================
// MAP LABELS: measured so they always fit inside their room or building
// ============================================================================

const MAP_FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const LINE_HEIGHT = 1.12;
const textWidthCache = new Map<string, number>();
let measureCtx: CanvasRenderingContext2D | null | undefined;

function textWidth(text: string, size: number, weight: number): number {
  const key = `${weight}|${text}`;
  let at100 = textWidthCache.get(key);
  if (at100 === undefined) {
    if (measureCtx === undefined) {
      try {
        measureCtx = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d');
      } catch {
        measureCtx = null;
      }
    }
    if (measureCtx) {
      measureCtx.font = `${weight} 100px ${MAP_FONT}`;
      at100 = measureCtx.measureText(text).width;
    } else {
      at100 = text.length * 60;
    }
    textWidthCache.set(key, at100);
  }
  return (at100 * size) / 100;
}

function wrapWords(text: string, size: number, weight: number, maxW: number): string[] | null {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    if (textWidth(word, size, weight) > maxW) return null;
    const candidate = line ? `${line} ${word}` : word;
    if (textWidth(candidate, size, weight) <= maxW) line = candidate;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function fitText(
  text: string,
  o: { maxW: number; maxH: number; size: number; minSize: number; weight: number; maxLines: number },
): { lines: string[]; size: number } | null {
  for (let s = o.size; s >= o.minSize - 1e-6; s -= 0.5) {
    const lines = wrapWords(text, s, o.weight, o.maxW);
    if (lines && lines.length <= o.maxLines && lines.length * s * LINE_HEIGHT <= o.maxH) return { lines, size: s };
  }
  return null;
}

type SignKind = 'parking' | 'house' | 'sports' | 'food' | 'library' | 'gate' | 'classroom' | 'room';

function signKindOf(item: MapItem): SignKind {
  const id = item.id.toLowerCase();
  const name = item.name.toLowerCase();
  const cat = item.category;
  if (id.includes('parking') || name.includes('parking')) return 'parking';
  if (cat === 'Hostel' || cat === 'Residential' || name.includes('hostel') || name.includes('quarter') || name.includes('guest house')) return 'house';
  if (cat === 'Sports' || name.includes('court') || name.includes('play ground')) return 'sports';
  if (cat === 'Food' || name.includes('nescaf') || name.includes('canteen') || name.includes('water')) return 'food';
  if (cat === 'Library' || name.includes('library')) return 'library';
  if (cat === 'Entrance' || name.includes('gate')) return 'gate';
  if (cat === 'Classrooms') return 'classroom';
  return 'room';
}

interface SignLayout {
  kind: SignKind;
  showIcon: boolean;
  iconCy: number;
  lines: string[];
  size: number;
  weight: number;
  lineYs: number[];
  code: { text: string; size: number; y: number } | null;
}

const HOSTEL_CODES = new Set(['BH-1', 'BH-2', 'BH-3', 'GH-1']);
const BASELINE_SHIFT = 0.35; // em offset from a line's centre to its baseline

function computeSignLayout(item: MapItem): SignLayout {
  const kind = signKindOf(item);
  const isSmall = item.w < 85 || item.h < 52;
  const isCampus = item.floor === 'campus';
  const pad = item.w < 60 || item.h < 50 ? 3 : 5;
  const maxW = item.w - pad * 2;
  const availH = item.h - pad * 2;

  let size = isSmall ? 9.5 : 11;
  let minSize = 7;
  let weight = 800;
  let maxLines = 2;
  let iconBand = 0;
  let code: { text: string; size: number } | null = null;

  switch (kind) {
    case 'parking':
      size = 12;
      minSize = 8;
      maxLines = 1;
      iconBand = 22;
      break;
    case 'house':
      size = item.w > 140 ? 14 : 11.5;
      maxLines = 3;
      iconBand = item.h >= 70 ? 26 : 0;
      if (isCampus && HOSTEL_CODES.has(item.badge)) code = { text: item.badge, size: 10.5 };
      break;
    case 'sports':
      size = lowerName(item).includes('play ground') ? 15 : item.w < 80 ? 9.5 : 11;
      break;
    case 'food':
      size = isSmall ? 9.5 : 10.5;
      maxLines = 3;
      iconBand = isSmall ? 0 : 22;
      break;
    case 'library':
      size = 11.5;
      minSize = 7.5;
      iconBand = 24;
      break;
    case 'gate':
      size = 9.5;
      iconBand = 14;
      break;
    case 'classroom':
      maxLines = 1;
      minSize = 7.5;
      if (/^\d+$/.test(item.badge)) code = { text: item.badge, size: 8.5 };
      break;
    default:
      size = isCampus ? (item.w > 150 ? 15 : item.w > 95 ? 13 : 10) : size;
      weight = 700;
      maxLines = item.h >= 56 ? 3 : 2;
  }

  const attempt = (useIcon: boolean, useCode: boolean): SignLayout | null => {
    const band = useIcon ? iconBand : 0;
    const codeH = useCode && code ? code.size * 1.25 : 0;
    const fit = fitText(item.name, { maxW, maxH: availH - band - codeH, size, minSize, weight, maxLines });
    if (!fit) return null;
    const textH = fit.lines.length * fit.size * LINE_HEIGHT;
    // Centre the whole group (icon + name + code) vertically inside the box
    const groupTop = item.y + pad + (availH - (band + textH + codeH)) / 2;
    const textTop = groupTop + band;
    return {
      kind,
      showIcon: band > 0,
      iconCy: groupTop + band / 2,
      lines: fit.lines,
      size: fit.size,
      weight,
      lineYs: fit.lines.map((_, i) => textTop + (i + 0.5) * fit.size * LINE_HEIGHT + fit.size * BASELINE_SHIFT),
      code: useCode && code ? { ...code, y: textTop + textH + codeH / 2 + code.size * BASELINE_SHIFT } : null,
    };
  };

  return (
    attempt(true, true) ??
    attempt(false, true) ??
    attempt(true, false) ??
    attempt(false, false) ?? {
      // Last resort for tiny boxes: the short badge
      kind,
      showIcon: false,
      iconCy: 0,
      lines: [item.badge],
      size: clampNum(maxW / Math.max(1, textWidth(item.badge, 1, 800)), 5, 9),
      weight: 800,
      lineYs: [item.y + item.h / 2 + 3],
      code: null,
    }
  );
}

function lowerName(item: MapItem) {
  return item.name.toLowerCase();
}

// ============================================================================
// URL HASH ROUTING (#/, #/place/bh-1, #/floor/main-G, #/floor/main-G/lh-03)
// ============================================================================

function parseHash(hash: string): { floor: FloorId; itemId: string | null } {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (parts[0] === 'floor' && (parts[1] === 'main-G' || parts[1] === 'main-1')) {
    const floor = parts[1];
    const item = parts[2] ? ITEM_BY_ID.get(decodeURIComponent(parts[2])) : undefined;
    return { floor, itemId: item && item.floor === floor ? item.id : null };
  }
  if (parts[0] === 'place' && parts[1]) {
    const item = ITEM_BY_ID.get(decodeURIComponent(parts[1]));
    if (item) return { floor: item.floor, itemId: item.id };
  }
  return { floor: 'campus', itemId: null };
}

function buildHash(floor: FloorId, itemId: string | null): string {
  if (floor === 'campus') return itemId ? `#/place/${itemId}` : '#/';
  return itemId ? `#/floor/${floor}/${itemId}` : `#/floor/${floor}`;
}

const currentHash = () => (window.location.hash && window.location.hash !== '#' ? window.location.hash : '#/');

// ============================================================================
// TINY STORES & HOOKS
// ============================================================================

/** Hover lives outside React state so hovering one room re-renders only that room. */
function createStore<T>(initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set: (next: T) => {
      if (Object.is(next, value)) return;
      value = next;
      listeners.forEach((l) => l());
    },
    subscribe: (l: () => void) => {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
  };
}

const hoverStore = createStore<string | null>(null);

function useIsHovered(id: string): boolean {
  return useSyncExternalStore(hoverStore.subscribe, () => hoverStore.get() === id, () => false);
}

function setHover(id: string, e: React.PointerEvent) {
  if (e.pointerType === 'mouse') hoverStore.set(id);
}

function clearHover(id: string, e: React.PointerEvent) {
  if (e.pointerType === 'mouse' && hoverStore.get() === id) hoverStore.set(null);
}

function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query);
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}

// --- Device GPS -------------------------------------------------------------

interface GpsFix extends CampusFix {
  lat: number;
  lng: number;
  accuracy: number;
  heading: number | null;
  speed: number | null;
}

type GpsStatus = 'off' | 'locating' | 'active' | 'error';

interface GpsState {
  status: GpsStatus;
  fix: GpsFix | null;
  error: string;
  weakSignal: boolean;
}

const GPS_OFF: GpsState = { status: 'off', fix: null, error: '', weakSignal: false };

function useDeviceGps() {
  const [state, setState] = useState<GpsState>(GPS_OFF);
  const watchId = useRef<number | null>(null);

  const clearWatch = () => {
    if (watchId.current !== null) {
      navigator.geolocation?.clearWatch(watchId.current);
      watchId.current = null;
    }
  };

  const stop = useCallback(() => {
    clearWatch();
    setState(GPS_OFF);
  }, []);

  const start = useCallback(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setState({ ...GPS_OFF, status: 'error', error: 'Geolocation is not supported by this browser.' });
      return;
    }
    if (window.isSecureContext === false) {
      setState({ ...GPS_OFF, status: 'error', error: 'Location needs a secure (https://) connection.' });
      return;
    }
    clearWatch();
    setState({ ...GPS_OFF, status: 'locating' });
    // watchPosition already delivers the first fix, so no separate getCurrentPosition call
    watchId.current = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude, accuracy, heading, speed } = pos.coords;
        const projected = projectGpsToCampus(latitude, longitude);
        setState((prev) => {
          const old = prev.fix;
          // Skip re-renders for sub-metre jitter
          if (old && prev.status === 'active' && !prev.weakSignal && dist(old, projected) < 1 && Math.abs(old.accuracy - accuracy) < 2) return prev;
          return {
            status: 'active',
            error: '',
            weakSignal: false,
            fix: {
              ...projected,
              lat: latitude,
              lng: longitude,
              accuracy: accuracy || 15,
              heading: typeof heading === 'number' && Number.isFinite(heading) ? heading : null,
              speed: typeof speed === 'number' && Number.isFinite(speed) ? speed : null,
            },
          };
        });
      },
      (err) => {
        if (err.code === 1) {
          clearWatch();
          setState({ ...GPS_OFF, status: 'error', error: 'Location permission was denied. Allow it in your browser settings, then try again.' });
          return;
        }
        // Timeouts and brief signal loss keep the last good fix instead of dropping to an error
        setState((prev) => {
          if (prev.fix) return prev.weakSignal ? prev : { ...prev, weakSignal: true };
          if (err.code === 3) return prev.status === 'locating' ? prev : { ...GPS_OFF, status: 'locating' };
          return { ...GPS_OFF, status: 'error', error: err.message || 'Unable to get a GPS fix. Try moving outdoors.' };
        });
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 },
    );
  }, []);

  useEffect(() => () => clearWatch(), []);

  return { ...state, start, stop };
}

// --- Map camera: pan, zoom, pinch (no React re-render per frame) -------------

interface CameraState {
  x: number;
  y: number;
  s: number;
}


interface CameraApi {
  fitFloor: (floor: FloorId, animate?: boolean) => void;
  fitBounds: (b: Bounds, opts?: { animate?: boolean; maxPxPerUnit?: number; padding?: number }) => void;
  focusItem: (item: MapItem, animate?: boolean) => void;
  focusPoint: (p: Point, pxPerUnit: number) => void;
  zoomBy: (factor: number) => void;
  panBy: (dx: number, dy: number) => void;
}

const DRAG_THRESHOLD_PX = 6;

function useMapCamera(opts: {
  containerRef: React.RefObject<HTMLElement | null>;
  svgRef: React.RefObject<SVGSVGElement | null>;
  floor: FloorId;
  /** Candidate screen areas not covered by panels, best first. */
  getSafeAreas: () => Rect[];
  reducedMotion: boolean;
  onBackgroundTap: () => void;
}): CameraApi {
  const { containerRef, svgRef } = opts;
  const cam = useRef<CameraState>({ x: 0, y: 0, s: 1 });
  const size = useRef({ w: 0, h: 0 });
  const latest = useRef(opts);
  const pristine = useRef(true);
  const frame = useRef(0);
  const settleTimer = useRef(0);

  useLayoutEffect(() => {
    latest.current = opts;
  });

  const api = useMemo(() => {
    const fitK = () => Math.min(size.current.w / VIEW_W, size.current.h / VIEW_H) || 1;
    const scaleLimits = () => ({ min: 0.45, max: Math.max(3.5, 4.5 / fitK()) });

    const clampCam = (c: CameraState): CameraState => {
      const { min, max } = scaleLimits();
      const s = clampNum(c.s, min, max);
      const { w: W, h: H } = size.current;
      const kk = fitK() * s;
      const b = FLOOR_BOUNDS[latest.current.floor];
      const margin = Math.min(120, W * 0.25, H * 0.25);
      // Keep at least `margin` px of the drawing on screen so the map can't get lost
      const xLo = margin - W / 2 - kk * (b.maxX - VIEW_CX);
      const xHi = W / 2 - margin - kk * (b.minX - VIEW_CX);
      const yLo = margin - H / 2 - kk * (b.maxY - VIEW_CY);
      const yHi = H / 2 - margin - kk * (b.minY - VIEW_CY);
      return {
        s,
        x: clampNum(c.x, Math.min(xLo, xHi), Math.max(xLo, xHi)),
        y: clampNum(c.y, Math.min(yLo, yHi), Math.max(yLo, yHi)),
      };
    };

    const write = (animate: boolean) => {
      const el = svgRef.current;
      if (!el) return;
      const { x, y, s } = cam.current;
      el.style.transition = animate && !latest.current.reducedMotion ? 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none';
      el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
    };

    const commit = (next: CameraState, animate: boolean) => {
      cam.current = clampCam(next);
      if (animate) {
        if (frame.current) cancelAnimationFrame(frame.current);
        frame.current = 0;
        write(true);
      } else if (!frame.current) {
        frame.current = requestAnimationFrame(() => {
          frame.current = 0;
          write(false);
        });
      }
    };

    // Rasterise once while a gesture runs, then re-render crisp vectors when it settles
    const beginGesture = () => {
      pristine.current = false;
      window.clearTimeout(settleTimer.current);
      const el = svgRef.current;
      if (el) el.style.willChange = 'transform';
    };
    const endGesture = (delay = 0) => {
      window.clearTimeout(settleTimer.current);
      settleTimer.current = window.setTimeout(() => {
        const el = svgRef.current;
        if (el) el.style.willChange = 'auto';
      }, delay);
    };

    const safeAreas = (): Rect[] => {
      const areas = latest.current.getSafeAreas().filter((r) => r.w >= 160 && r.h >= 140);
      return areas.length > 0 ? areas : [{ x: 0, y: 0, w: size.current.w, h: size.current.h }];
    };
    /** The free area where `scaleFor` is largest (earlier areas win ties). */
    const bestArea = (scaleFor: (r: Rect) => number) => {
      let best = { r: safeAreas()[0], s: -Infinity };
      for (const r of safeAreas()) {
        const s = scaleFor(r);
        if (s > best.s + 1e-6) best = { r, s };
      }
      return best;
    };

    const placePoint = (p: Point, s: number, r: Rect, animate: boolean) => {
      const { w: W, h: H } = size.current;
      const { min, max } = scaleLimits();
      const scale = clampNum(s, min, max);
      const kk = fitK() * scale;
      commit(
        {
          s: scale,
          x: r.x + r.w / 2 - W / 2 - kk * (p.x - VIEW_CX),
          y: r.y + r.h / 2 - H / 2 - kk * (p.y - VIEW_CY),
        },
        animate,
      );
    };

    const zoomAt = (pt: Point, factor: number, animate: boolean) => {
      const c = cam.current;
      const { min, max } = scaleLimits();
      const s = clampNum(c.s * factor, min, max);
      const ratio = s / c.s;
      const ox = pt.x - size.current.w / 2;
      const oy = pt.y - size.current.h / 2;
      commit({ s, x: ox - ratio * (ox - c.x), y: oy - ratio * (oy - c.y) }, animate);
    };

    const fitBounds: CameraApi['fitBounds'] = (b, o = {}) => {
      const { animate = true, maxPxPerUnit = Infinity, padding = 28 } = o;
      const k = fitK();
      const bw = Math.max(1, b.maxX - b.minX);
      const bh = Math.max(1, b.maxY - b.minY);
      const { r, s } = bestArea((a) => Math.min((a.w - 2 * padding) / (k * bw), (a.h - 2 * padding) / (k * bh), maxPxPerUnit / k));
      placePoint({ x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 }, s, r, animate);
    };

    const fitFloor: CameraApi['fitFloor'] = (floor, animate = false) => {
      fitBounds(FLOOR_BOUNDS[floor], { animate, padding: 16 });
      pristine.current = true;
    };

    const focusItem: CameraApi['focusItem'] = (item, animate = true) => {
      const k = fitK();
      // A little less zoom on narrow screens so you keep some context around the room
      const preferred = (FLOORS[item.floor].focusPxPerUnit * clampNum(size.current.w / 1000, 0.75, 1)) / k;
      const { r, s } = bestArea((a) =>
        Math.min(Math.max(cam.current.s, preferred), (a.w - 48) / (k * (item.w + 40)), (a.h - 48) / (k * (item.h + 40))),
      );
      placePoint(rectCenter(item), s, r, animate);
      pristine.current = false;
    };

    const focusPoint: CameraApi['focusPoint'] = (p, pxPerUnit) => {
      placePoint(p, Math.max(cam.current.s, pxPerUnit / fitK()), safeAreas()[0], true);
      pristine.current = false;
    };

    const zoomBy: CameraApi['zoomBy'] = (factor) => {
      const r = safeAreas()[0];
      zoomAt({ x: r.x + r.w / 2, y: r.y + r.h / 2 }, factor, true);
      pristine.current = false;
    };

    const panBy: CameraApi['panBy'] = (dx, dy) => {
      commit({ ...cam.current, x: cam.current.x + dx, y: cam.current.y + dy }, true);
      pristine.current = false;
    };

    return { fitFloor, fitBounds, focusItem, focusPoint, zoomBy, panBy, internals: { commit, zoomAt, fitK, beginGesture, endGesture } };
  }, [svgRef]);

  // Track the viewport size; refit while the user hasn't moved the map yet
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w === size.current.w && h === size.current.h) return;
      size.current = { w, h };
      if (pristine.current) api.fitFloor(latest.current.floor, false);
      else api.internals.commit(cam.current, false);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [api, containerRef]);

  // Native gesture listeners: passive:false wheel, pointer capture only once a drag starts
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const { commit, zoomAt, fitK, beginGesture, endGesture } = api.internals;
    const pointers = new Map<number, Point>();
    let mode: 'idle' | 'pending' | 'pan' | 'pinch' = 'idle';
    let start: Point = { x: 0, y: 0 };
    let startCam = cam.current;
    let pinch = { dist: 1, svg: { x: 0, y: 0 }, s: 1 };
    let suppressClick = false;
    let lastTap = { t: 0, x: 0, y: 0 };

    const local = (e: { clientX: number; clientY: number }): Point => {
      const r = el.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const toSvg = (p: Point, c: CameraState): Point => {
      const kk = fitK() * c.s;
      return {
        x: VIEW_CX + (p.x - size.current.w / 2 - c.x) / kk,
        y: VIEW_CY + (p.y - size.current.h / 2 - c.y) / kk,
      };
    };
    const startPinch = () => {
      const [p1, p2] = [...pointers.values()];
      const mid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
      mode = 'pinch';
      suppressClick = true;
      pinch = { dist: Math.max(1, dist(p1, p2)), svg: toSvg(mid, cam.current), s: cam.current.s };
      beginGesture();
    };

    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      pointers.set(e.pointerId, local(e));
      if (pointers.size === 1) {
        mode = 'pending';
        start = local(e);
        startCam = { ...cam.current };
        suppressClick = false;
      } else if (pointers.size === 2) {
        startPinch();
      }
    };

    const onMove = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return;
      const p = local(e);
      pointers.set(e.pointerId, p);
      if (mode === 'pending' && dist(p, start) > DRAG_THRESHOLD_PX) {
        mode = 'pan';
        suppressClick = true;
        beginGesture();
        try {
          el.setPointerCapture(e.pointerId);
        } catch {
          /* pointer already released */
        }
      }
      if (mode === 'pan') {
        commit({ ...startCam, x: startCam.x + p.x - start.x, y: startCam.y + p.y - start.y }, false);
      } else if (mode === 'pinch' && pointers.size >= 2) {
        const [p1, p2] = [...pointers.values()];
        const mid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
        const s = pinch.s * (Math.max(1, dist(p1, p2)) / pinch.dist);
        const kk = fitK() * s;
        commit(
          {
            s,
            x: mid.x - size.current.w / 2 - kk * (pinch.svg.x - VIEW_CX),
            y: mid.y - size.current.h / 2 - kk * (pinch.svg.y - VIEW_CY),
          },
          false,
        );
      }
    };

    const onUp = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.delete(e.pointerId);
      if (mode === 'pinch') {
        if (pointers.size === 1) {
          // Keep panning with the finger that's still down
          start = [...pointers.values()][0];
          startCam = { ...cam.current };
          mode = 'pan';
        } else if (pointers.size === 0) {
          mode = 'idle';
          endGesture(120);
        }
        return;
      }
      if (mode === 'pan') endGesture(120);
      else if (mode === 'pending' && e.type === 'pointerup') {
        // Double-tap / double-click on empty map zooms in
        const p = local(e);
        const now = performance.now();
        const onItem = e.target instanceof Element && e.target.closest('[data-item-id]');
        if (!onItem && now - lastTap.t < 320 && dist(p, lastTap) < 30) {
          beginGesture();
          zoomAt(p, 1.8, true);
          endGesture(420);
          lastTap = { t: 0, x: 0, y: 0 };
        } else {
          lastTap = { t: now, x: p.x, y: p.y };
        }
      }
      if (pointers.size === 0) mode = 'idle';
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 16;
      else if (e.deltaMode === 2) dy *= size.current.h;
      beginGesture();
      zoomAt(local(e), Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0018)), false);
      endGesture(180);
    };

    // A drag that ends over a room must not also select it
    const onClickCapture = (e: MouseEvent) => {
      if (suppressClick) {
        e.stopPropagation();
        e.preventDefault();
        suppressClick = false;
      }
    };
    const onClick = (e: MouseEvent) => {
      if (e.target instanceof Element && !e.target.closest('[data-item-id]')) latest.current.onBackgroundTap();
    };

    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('click', onClickCapture, true);
    el.addEventListener('click', onClick);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('click', onClickCapture, true);
      el.removeEventListener('click', onClick);
      window.clearTimeout(settleTimer.current);
      if (frame.current) cancelAnimationFrame(frame.current);
    };
  }, [api, containerRef]);

  return api;
}

// ============================================================================
// SVG MAP LAYERS
// ============================================================================

function SignIcon({ kind, x, y, palette }: { kind: SignKind; x: number; y: number; palette: Palette }) {
  switch (kind) {
    case 'parking':
      return (
        <g transform={`translate(${x} ${y})`}>
          <rect x="-10" y="-8.5" width="20" height="17" rx="4" fill={palette.fill} stroke="#fbbf24" strokeWidth="1.4" />
          <text y="4" textAnchor="middle" fill="#fbbf24" fontSize="11" fontWeight="900">
            P
          </text>
        </g>
      );
    case 'house':
      return (
        <g transform={`translate(${x} ${y - 0.5})`}>
          <polygon points="0,-9 -12,0 12,0" fill="none" stroke="#fbbf24" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="-8" y="0" width="16" height="10" fill={palette.fill} stroke={palette.stroke} strokeWidth="1.2" />
          <rect x="-2.5" y="4" width="5" height="6" fill="#fbbf24" opacity="0.85" />
        </g>
      );
    case 'food':
      return (
        <g transform={`translate(${x - 2} ${y + 1})`}>
          <path d="M -6 -2 L 6 -2 L 4.5 7 L -4.5 7 Z" fill="none" stroke="#fbbf24" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M 6 0 Q 10 0 10 3 Q 10 5.5 5.5 5.5" fill="none" stroke="#fbbf24" strokeWidth="1.3" />
          <path d="M -2 -5 Q -1 -7 -2 -9 M 2 -5 Q 3 -7 2 -9" fill="none" stroke="#fda4af" strokeWidth="1.2" strokeLinecap="round" />
        </g>
      );
    case 'library':
      return (
        <g transform={`translate(${x} ${y + 1})`}>
          <path
            d="M 0 5 C -5 1 -11 1 -14 3 L -14 -6 C -11 -8 -5 -8 0 -4 C 5 -8 11 -8 14 -6 L 14 3 C 11 1 5 1 0 5 Z"
            fill="none"
            stroke="#fbbf24"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <line x1="0" y1="-4" x2="0" y2="5" stroke="#fbbf24" strokeWidth="1.3" />
        </g>
      );
    case 'gate':
      return <path d={`M ${x - 8} ${y + 4} A 8 8 0 0 1 ${x + 8} ${y + 4}`} fill="none" stroke="#2dd4bf" strokeWidth="1.5" />;
    default:
      return null;
  }
}

/** Parking bays and court markings drawn behind the label. */
function SignDecorations({ item, kind, palette }: { item: MapItem; kind: SignKind; palette: Palette }) {
  if (kind === 'parking') {
    const bayCount = Math.max(3, Math.floor((item.w - 28) / 24));
    const spacing = (item.w - 28) / bayCount;
    return (
      <>
        {Array.from({ length: bayCount + 1 }, (_, idx) => (
          <line
            key={idx}
            x1={item.x + 14 + idx * spacing}
            y1={item.y + 8}
            x2={item.x + 14 + idx * spacing}
            y2={item.y + item.h - 8}
            stroke={palette.stroke}
            strokeWidth="1.2"
            strokeDasharray="5 4"
            opacity="0.4"
          />
        ))}
      </>
    );
  }
  if (kind === 'sports') {
    const isField = lowerName(item).includes('play ground');
    const cx = item.x + item.w / 2;
    const cy = item.y + item.h / 2;
    return (
      <>
        <rect
          x={item.x + 5}
          y={item.y + 5}
          width={Math.max(0, item.w - 10)}
          height={Math.max(0, item.h - 10)}
          rx="3"
          fill="none"
          stroke={palette.stroke}
          strokeWidth="1"
          strokeDasharray={isField ? '6 4' : '4 3'}
          opacity="0.55"
        />
        {isField && (
          <>
            <line x1={item.x + 5} y1={cy} x2={item.x + item.w - 5} y2={cy} stroke={palette.stroke} strokeWidth="1" opacity="0.45" />
            <circle cx={cx} cy={cy} r="22" fill="none" stroke={palette.stroke} strokeWidth="1" opacity="0.5" />
          </>
        )}
      </>
    );
  }
  return null;
}

interface MapItemShapeProps {
  item: MapItem;
  isSelected: boolean;
  isMatched: boolean;
  isDimmed: boolean;
  onSelect: (id: string) => void;
  onEnterBuilding: () => void;
}

const MapItemShape = React.memo(function MapItemShape({ item, isSelected, isMatched, isDimmed, onSelect, onEnterBuilding }: MapItemShapeProps) {
  const isHovered = useIsHovered(item.id);
  const palette = BLOCK_STYLES[item.style];
  const layout = useMemo(() => computeSignLayout(item), [item]);
  const cx = item.x + item.w / 2;
  const highlighted = isSelected || isMatched;

  return (
    <g
      data-item-id={item.id}
      role="button"
      tabIndex={0}
      aria-label={`${item.name}, ${item.subtitle}`}
      aria-pressed={isSelected}
      className="map-item cursor-pointer"
      opacity={isDimmed ? 0.32 : 1}
      style={{ transition: 'opacity 200ms' }}
      filter={highlighted ? 'url(#jewelGlow)' : undefined}
      onClick={() => onSelect(item.id)}
      onDoubleClick={item.isMainBuilding ? onEnterBuilding : undefined}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (item.isMainBuilding && isSelected && e.key === 'Enter') onEnterBuilding();
          else onSelect(item.id);
        }
      }}
      onPointerEnter={(e) => setHover(item.id, e)}
      onPointerLeave={(e) => clearHover(item.id, e)}
    >
      <rect
        x={item.x}
        y={item.y}
        width={item.w}
        height={item.h}
        rx="5"
        fill={isSelected ? palette.selectedFill : palette.fill}
        stroke={highlighted ? '#fbbf24' : isHovered ? '#ffffff' : palette.stroke}
        strokeWidth={highlighted ? 2.6 : isHovered ? 2.1 : 1.5}
      />
      {item.doors?.map((door, idx) => (
        <circle key={idx} cx={door.x} cy={door.y} r="4" fill="#1a0d1e" stroke="#fbbf24" strokeWidth="1.5" />
      ))}
      <g className="pointer-events-none">
        <SignDecorations item={item} kind={layout.kind} palette={palette} />
        {layout.showIcon && <SignIcon kind={layout.kind} x={cx} y={layout.iconCy} palette={palette} />}
        <text textAnchor="middle" fill={palette.text} fontSize={layout.size} fontWeight={layout.weight}>
          {layout.lines.map((line, i) => (
            <tspan key={i} x={cx} y={layout.lineYs[i]}>
              {line}
            </tspan>
          ))}
        </text>
        {layout.code && (
          <text x={cx} y={layout.code.y} textAnchor="middle" fill={palette.sub} fontSize={layout.code.size} fontWeight="700">
            {layout.code.text}
          </text>
        )}
      </g>
    </g>
  );
});

const EMPTY_IDS: ReadonlySet<string> = new Set();

const MapItemsLayer = React.memo(function MapItemsLayer({
  floor,
  selectedId,
  matchedIds,
  filterActive,
  onSelect,
  onEnterBuilding,
}: {
  floor: FloorId;
  selectedId: string | null;
  matchedIds: ReadonlySet<string>;
  filterActive: boolean;
  onSelect: (id: string) => void;
  onEnterBuilding: () => void;
}) {
  return (
    <g>
      {ITEMS_BY_FLOOR[floor].map((item) => {
        const isSelected = item.id === selectedId;
        const isMatched = matchedIds.has(item.id);
        return (
          <MapItemShape
            key={item.id}
            item={item}
            isSelected={isSelected}
            isMatched={isMatched}
            isDimmed={filterActive && !isMatched && !isSelected}
            onSelect={onSelect}
            onEnterBuilding={onEnterBuilding}
          />
        );
      })}
    </g>
  );
});

const FloorBackdrop = React.memo(function FloorBackdrop({ floor }: { floor: FloorId }) {
  if (floor === 'campus') {
    return (
      <g className="campus-roads-and-compound pointer-events-none">
        {/* North Hostel & Playground Compound Boundary */}
        <rect x="490" y="160" width="220" height="412" rx="8" fill="rgba(74, 29, 79, 0.18)" stroke="#701a75" strokeWidth="1.5" />
        {/* Campus walkways: the same network the router uses */}
        {CORRIDORS.campus.map((c, i) => (
          <line
            key={i}
            x1={c.a.x}
            y1={c.a.y}
            x2={c.b.x}
            y2={c.b.y}
            stroke="#86198f"
            strokeWidth={c.kind === 'main' ? 6 : 3.5}
            strokeOpacity={c.kind === 'main' ? 1 : 0.75}
            strokeLinecap="round"
          />
        ))}
        {/* Main Building Outer Compound Wall */}
        <rect x="412" y="568" width="376" height="200" rx="8" fill="rgba(136, 19, 55, 0.16)" stroke="#9f1239" strokeWidth="1.5" />
        {/* Central Entrance Avenue between Parking Lots */}
        <rect x="593" y="768" width="14" height="112" rx="3" fill="#1a0d1e" stroke="#f43f5e" strokeWidth="1.5" />
        <circle cx="600" cy="868" r="4.5" fill="#2a162d" stroke="#fbbf24" strokeWidth="1.5" />
        <text x="600" y="898" textAnchor="middle" fill="#fda4af" fontSize="10" fontWeight="700" letterSpacing="1.5">
          B.V. COLLEGE / AIRPORT ROAD ENTRANCE
        </text>
      </g>
    );
  }

  const shells = floor === 'main-G' ? [GROUND_SHELL] : FIRST_FLOOR_SHELLS;
  return (
    <g className="pointer-events-none">
      {shells.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} rx={floor === 'main-G' ? 10 : 8} fill="rgba(26, 13, 30, 0.78)" stroke="#be185d" strokeWidth="2" />
      ))}
      {floor === 'main-G' ? (
        <>
          <rect x="472" y="282" width="254" height="122" rx="6" fill="#0e0612" stroke="#831843" strokeWidth="1.5" />
          <text x="599" y="347" textAnchor="middle" fill="#f472b6" fontSize="11" fontWeight="700" letterSpacing="2">
            NORTH COURTYARD
          </text>
          <rect x="472" y="492" width="254" height="182" rx="6" fill="#0e0612" stroke="#831843" strokeWidth="1.5" />
          <text x="599" y="587" textAnchor="middle" fill="#f472b6" fontSize="11" fontWeight="700" letterSpacing="2">
            SOUTH COURTYARD
          </text>
          {/* Staircases */}
          <g stroke="#e879f9" strokeWidth="1" fill="#2a162d">
            <rect x="472" y="174" width="46" height="46" rx="3" />
            <line x1="472" y1="186" x2="518" y2="186" />
            <line x1="472" y1="197" x2="518" y2="197" />
            <line x1="472" y1="208" x2="518" y2="208" />
            <rect x="392" y="736" width="72" height="56" rx="3" />
            <line x1="392" y1="750" x2="464" y2="750" />
            <line x1="392" y1="764" x2="464" y2="764" />
            <line x1="392" y1="778" x2="464" y2="778" />
          </g>
        </>
      ) : (
        <>
          <text x="555" y="362" textAnchor="middle" fill="#f472b6" fontSize="11" fontWeight="700" letterSpacing="2">
            UPPER ATRIUM VOID
          </text>
          <text x="555" y="618" textAnchor="middle" fill="#f472b6" fontSize="11" fontWeight="700" letterSpacing="2">
            LOWER ATRIUM VOID
          </text>
          <circle cx="762" cy="644" r="14" fill="#2a162d" stroke="#fbbf24" strokeWidth="1.5" />
        </>
      )}
      {/* Corridor centre-lines (the walking network) */}
      {CORRIDORS[floor].map((c, i) => (
        <line key={`c${i}`} x1={c.a.x} y1={c.a.y} x2={c.b.x} y2={c.b.y} stroke="#f9a8d4" strokeOpacity="0.22" strokeWidth="1.6" strokeDasharray="1 6" strokeLinecap="round" />
      ))}
    </g>
  );
});

const RouteOverlay = React.memo(function RouteOverlay({ route, animate }: { route: RouteResult; animate: boolean }) {
  const start = route.points[0];
  const end = route.points[route.points.length - 1];
  const b = route.bounds;
  return (
    <g className="pointer-events-none">
      <defs>
        {/* userSpaceOnUse: a perfectly straight route has a zero-width bounding box */}
        <linearGradient id="routeGradient" gradientUnits="userSpaceOnUse" x1={b.minX} y1={b.minY} x2={b.maxX + 1} y2={b.maxY + 1}>
          <stop offset="0%" stopColor="#fb7185" />
          <stop offset="50%" stopColor="#e879f9" />
          <stop offset="100%" stopColor="#fbbf24" />
        </linearGradient>
      </defs>
      <path d={route.d} fill="none" stroke="#fb7185" strokeWidth="8" strokeOpacity="0.25" strokeLinecap="round" strokeLinejoin="round" />
      <path d={route.d} fill="none" stroke="url(#routeGradient)" strokeWidth="3.5" strokeDasharray="9 6" strokeLinecap="round" strokeLinejoin="round">
        {animate && <animate attributeName="stroke-dashoffset" from="30" to="0" dur="0.9s" repeatCount="indefinite" />}
      </path>
      <circle cx={start.x} cy={start.y} r="5.5" fill="#10b981" stroke="#ffffff" strokeWidth="2" />
      <g transform={`translate(${end.x} ${end.y})`}>
        <path d="M 0 0 C -2 -6 -8 -9 -8 -15 A 8 8 0 1 1 8 -15 C 8 -9 2 -6 0 0 Z" fill="#f43f5e" stroke="#ffffff" strokeWidth="1.6" />
        <circle cy="-15" r="3" fill="#ffffff" />
      </g>
    </g>
  );
});

function GpsBeacon({ fix, animate }: { fix: GpsFix; animate: boolean }) {
  const radius = clampNum(fix.accuracy / CAMPUS_METERS_PER_UNIT, 10, 220);
  const moving = fix.heading !== null && (fix.speed ?? 0) > 0.6;
  return (
    <g transform={`translate(${fix.x.toFixed(1)} ${fix.y.toFixed(1)})`} className="pointer-events-none">
      {/* Accuracy radius ring, to scale */}
      <circle r={radius} fill="rgba(52, 211, 153, 0.12)" stroke="#34d399" strokeWidth="1" strokeDasharray="4 3" />
      {animate && (
        <circle r="11" fill="none" stroke="#34d399" strokeWidth="2" opacity="0.85">
          <animate attributeName="r" from="6" to="18" dur="1.6s" repeatCount="indefinite" />
          <animate attributeName="opacity" from="0.9" to="0" dur="1.6s" repeatCount="indefinite" />
        </circle>
      )}
      {moving && <path d="M 0 -17 L 6 -8 L -6 -8 Z" fill="#34d399" transform={`rotate(${fix.heading})`} />}
      <circle r="6" fill="#10b981" stroke="#ffffff" strokeWidth="2" />
      <text y="-14" textAnchor="middle" fill="#a7f3d0" fontSize="9.5" fontWeight="800">
        YOU (GPS)
      </text>
    </g>
  );
}

// ============================================================================
// PANELS
// ============================================================================

const GPS_ORIGIN_ID = 'my-gps-location';

interface DirectionsState {
  from: string;
  to: string;
}

const OPTION_GROUPS: Record<FloorId, Array<{ label: string; items: MapItem[] }>> = (() => {
  const out = {} as Record<FloorId, Array<{ label: string; items: MapItem[] }>>;
  (Object.keys(ITEMS_BY_FLOOR) as FloorId[]).forEach((floor) => {
    const groups = new Map<string, MapItem[]>();
    for (const item of ITEMS_BY_FLOOR[floor]) {
      const label = CATEGORY_GROUP_LABEL[item.category];
      const list = groups.get(label);
      if (list) list.push(item);
      else groups.set(label, [item]);
    }
    out[floor] = [...groups].map(([label, items]) => ({ label, items }));
  });
  return out;
})();

const STEP_ICONS: Record<StepIcon, LucideIcon> = {
  start: ArrowUp,
  straight: ArrowUp,
  left: CornerUpLeft,
  right: CornerUpRight,
  arrive: Flag,
};

function DirectionsPanel({
  floor,
  directions,
  route,
  gpsOption,
  onChange,
  onSwap,
  onClose,
  compact,
}: {
  floor: FloorId;
  directions: DirectionsState;
  route: RouteResult | null;
  gpsOption: string | null;
  onChange: (next: DirectionsState) => void;
  onSwap: () => void;
  onClose: () => void;
  compact: boolean;
}) {
  const groups = OPTION_GROUPS[floor];
  const renderOptions = (prefix: string) =>
    groups.map((g) => (
      <optgroup key={g.label} label={g.label}>
        {g.items.map((i) => (
          <option key={i.id} value={i.id}>
            {prefix} {i.name}
          </option>
        ))}
      </optgroup>
    ));
  const samePlace = directions.from === directions.to;
  // On phones the steps start folded so the map keeps most of the screen
  const [showSteps, setShowSteps] = useState(!compact);

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
          <div className="p-1.5 rounded-lg bg-amber-500/15 border border-amber-400/30">
            <Footprints className="w-3.5 h-3.5 text-amber-300" />
          </div>
          <span>Campus Walkway Navigator</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close directions"
          className="text-rose-300 hover:text-white p-1 rounded-lg hover:bg-rose-950 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex items-stretch gap-2">
        <div className="flex-1 min-w-0 space-y-2">
          <select
            aria-label="Start point"
            value={directions.from}
            onChange={(e) => onChange({ ...directions, from: e.target.value })}
            className="w-full bg-[#120817]/90 border border-rose-400/25 rounded-xl px-3 py-2 text-xs text-rose-50 focus:outline-none focus:border-amber-400"
          >
            {gpsOption && <option value={GPS_ORIGIN_ID}>From: {gpsOption}</option>}
            {renderOptions('From:')}
          </select>
          <select
            aria-label="Destination"
            value={directions.to}
            onChange={(e) => onChange({ ...directions, to: e.target.value })}
            className="w-full bg-[#120817]/90 border border-rose-400/25 rounded-xl px-3 py-2 text-xs text-rose-50 focus:outline-none focus:border-rose-400"
          >
            {renderOptions('To:')}
          </select>
        </div>
        <button
          type="button"
          onClick={onSwap}
          disabled={directions.from === GPS_ORIGIN_ID}
          title="Swap start and destination"
          aria-label="Swap start and destination"
          className="shrink-0 w-9 rounded-xl bg-[#120817]/90 border border-rose-400/25 text-amber-300 hover:border-amber-300 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer"
        >
          <ArrowUpDown className="w-4 h-4" />
        </button>
      </div>

      {route ? (
        <>
          <div className="mt-3 pt-2.5 border-t border-rose-400/15 flex items-center justify-between text-xs">
            <span className="text-rose-200/80">
              Distance: <strong className="text-white">~{route.meters} m</strong>
            </span>
            <span className="px-2.5 py-1 rounded-full bg-gradient-to-r from-rose-500/25 to-amber-500/25 border border-amber-400/35 text-amber-200 font-bold">
              ~{route.minutes} min walk
            </span>
          </div>
          {compact && (
            <button
              type="button"
              onClick={() => setShowSteps((v) => !v)}
              aria-expanded={showSteps}
              className="mt-2 w-full flex items-center justify-between text-[11px] font-bold text-amber-200/90 hover:text-amber-100 cursor-pointer"
            >
              <span>{showSteps ? 'Hide steps' : `Show ${route.steps.length} steps`}</span>
              {showSteps ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            </button>
          )}
          {showSteps && (
          <ol className={`mt-2.5 space-y-1 overflow-y-auto overscroll-contain pr-1 ${compact ? 'max-h-40' : 'max-h-56'}`}>
            {route.steps.map((step, i) => {
              const Icon = STEP_ICONS[step.icon];
              return (
                <li key={i} className="flex items-start gap-2 text-[11px] leading-snug text-rose-100/85">
                  <span
                    className={`mt-px shrink-0 w-5 h-5 rounded-md flex items-center justify-center border ${
                      step.icon === 'arrive' ? 'bg-rose-500/25 border-rose-400/40 text-rose-200' : 'bg-amber-500/10 border-amber-400/25 text-amber-300'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                  </span>
                  <span className="pt-0.5">{step.text}</span>
                </li>
              );
            })}
          </ol>
          )}
        </>
      ) : (
        <p className="mt-3 pt-2.5 border-t border-rose-400/15 text-[11px] text-rose-200/75">
          {samePlace ? 'Start and destination are the same place. Pick a different start.' : 'No walkway connects these two places on this map.'}
        </p>
      )}
    </div>
  );
}

function PlaceDetails({
  item,
  compact,
  onClose,
  onDirections,
  onEnterBuilding,
}: {
  item: MapItem;
  compact: boolean;
  onClose: () => void;
  onDirections: () => void;
  onEnterBuilding: () => void;
}) {
  const now = useCampusClock();
  const status = openStatus(item.hours, now);
  const [shareState, setShareState] = useState<'idle' | 'copied' | 'failed'>('idle');

  useEffect(() => setShareState('idle'), [item.id]);

  const share = async () => {
    const url = window.location.href;
    try {
      if (compact && typeof navigator.share === 'function') {
        await navigator.share({ title: item.name, text: `${item.name} on the BIT Patna campus map`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setShareState('copied');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setShareState('failed');
    }
    window.setTimeout(() => setShareState('idle'), 1800);
  };

  const palette = BLOCK_STYLES[item.style];
  const photo = item.image || BIT_PATNA_BRAND.campusPhotos.academic;

  return (
    <div>
      {/* Real Campus Photo Banner */}
      <div className={`relative w-full bg-gradient-to-r from-rose-900 via-fuchsia-900 to-amber-900 overflow-hidden ${compact ? 'h-20' : 'h-32'}`}>
        <SafeImage key={photo} src={photo} alt={item.name} className="w-full h-full object-cover opacity-85" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1d0f24] via-[#1d0f24]/30 to-transparent" />
        <div className="absolute top-2.5 left-3 flex items-center gap-1.5 bg-black/55 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/15 text-[10px] font-semibold text-amber-200">
          <Camera className="w-3 h-3 text-rose-300" />
          <span>BIT Patna Campus View</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close details"
          className="absolute top-2.5 right-2.5 bg-black/55 hover:bg-black/80 text-white p-1.5 rounded-full backdrop-blur-md cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="p-4 pt-2">
        <div className="flex items-center gap-3">
          <span className={`px-2.5 py-1 rounded-xl border text-xs font-extrabold tracking-wide ${palette.badgeClass}`}>{item.badge}</span>
          <div className="min-w-0">
            <h3 className="text-base font-bold text-white leading-tight">{item.name}</h3>
            <p className="text-xs text-rose-300/85 mt-0.5">
              {FLOORS[item.floor].tag} • {item.category}
            </p>
          </div>
        </div>

        <p className="mt-2.5 text-xs text-rose-100/85 leading-relaxed">{item.description}</p>

        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-amber-200/90 bg-[#120817]/65 px-3 py-2 rounded-xl border border-rose-400/15">
          <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>{item.hours}</span>
          {status && (
            <span className={`ml-auto flex items-center gap-1 font-bold ${status.open ? 'text-emerald-300' : 'text-rose-300'}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${status.open ? 'bg-emerald-400' : 'bg-rose-400'}`} />
              {status.label}
            </span>
          )}
        </div>

        <div className="mt-3.5 flex items-center gap-2">
          <button
            type="button"
            onClick={onDirections}
            className="flex-1 bg-gradient-to-r from-rose-500 via-fuchsia-600 to-amber-500 hover:brightness-110 text-white text-xs font-bold py-2.5 px-3.5 rounded-xl flex items-center justify-center gap-1.5 shadow-lg shadow-rose-500/25 transition-[filter] cursor-pointer"
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>Show Walking Route</span>
          </button>

          {item.isMainBuilding && (
            <button
              type="button"
              onClick={onEnterBuilding}
              className="bg-rose-950/90 hover:bg-rose-900 border border-amber-400/35 text-amber-200 text-xs font-bold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5 text-amber-300" />
              <span>Inside</span>
            </button>
          )}

          <button
            type="button"
            onClick={share}
            title="Share a link to this place"
            aria-label={shareState === 'copied' ? 'Link copied' : 'Share a link to this place'}
            className="bg-rose-950/90 hover:bg-rose-900 border border-rose-400/30 text-rose-100 text-xs font-bold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            {shareState === 'copied' ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Share2 className="w-3.5 h-3.5 text-amber-300" />}
            <span className={compact ? 'sr-only' : ''}>{shareState === 'copied' ? 'Copied' : shareState === 'failed' ? 'Copy failed' : 'Share'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function CampusSnapshotCard({ onExplore }: { onExplore: () => void }) {
  return (
    <div className="hidden xl:block pointer-events-auto bg-[#1d0f24]/80 backdrop-blur-2xl border border-rose-300/20 rounded-2xl overflow-hidden shadow-[0_16px_40px_rgba(0,0,0,0.55)]">
      <div className="relative h-28 w-full overflow-hidden bg-gradient-to-r from-rose-900 via-fuchsia-900 to-amber-900">
        <SafeImage src={BIT_PATNA_BRAND.campusPhotos.academic} alt="BIT Patna Main Building" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1d0f24] via-[#1d0f24]/35 to-transparent" />
        <div className="absolute bottom-2 left-3 right-3 flex items-end justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">GFTI • BIT Mesra Off-Campus</span>
            <h4 className="text-sm font-extrabold text-white leading-tight">BIT Patna Campus</h4>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-rose-500/30 border border-rose-300/30 text-[10px] font-bold text-rose-100">Patna, Bihar</span>
        </div>
      </div>
      <div className="p-3.5 space-y-2 text-[11px] text-rose-100/80">
        <div className="flex items-start gap-2">
          <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
          <span>{BIT_PATNA_BRAND.location}</span>
        </div>
        <div className="flex items-center justify-between pt-1.5 border-t border-rose-400/15 text-[10px] text-amber-200/90">
          <span className="flex items-center gap-1">
            <Award className="w-3 h-3 text-amber-400" />
            Technika & Prakrida Fest Hub
          </span>
          <button type="button" onClick={onExplore} className="text-rose-300 hover:text-white font-bold underline cursor-pointer">
            Explore Main Building →
          </button>
        </div>
      </div>
    </div>
  );
}

function GpsBanner({
  gps,
  floor,
  onCenter,
  onRoute,
  onRetry,
  onShowOnCampus,
}: {
  gps: GpsState;
  floor: FloorId;
  onCenter: () => void;
  onRoute: () => void;
  onRetry: () => void;
  onShowOnCampus: () => void;
}) {
  if (gps.status === 'off') return null;
  const fix = gps.fix;
  const accuracy = fix ? `±${Math.round(fix.accuracy)}m` : '';
  const actionClass = 'px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer border';

  let body: React.ReactNode;
  if (gps.status === 'error') {
    body = (
      <>
        <div className="text-rose-200 text-[11px] leading-snug min-w-0">
          <strong className="text-rose-300 block">GPS Unavailable</strong>
          <span>{gps.error}</span>
        </div>
        <button type="button" onClick={onRetry} className={`${actionClass} shrink-0 bg-rose-500/20 hover:bg-rose-500/30 border-rose-400/40 text-rose-100`}>
          Retry
        </button>
      </>
    );
  } else if (!fix) {
    body = (
      <div className="flex items-center gap-2 text-amber-200 text-[11px]">
        <LocateFixed className="w-4 h-4 text-emerald-300 animate-spin" />
        <span>Acquiring device GPS signal...</span>
      </div>
    );
  } else if (!fix.onCampus) {
    body = (
      <div className="text-[11px] leading-snug min-w-0">
        <strong className="text-amber-200 block">You're about {formatDistance(fix.distanceM)} from campus</strong>
        <span className="text-rose-200/75">Your live position and GPS routes appear once you're on campus.</span>
      </div>
    );
  } else {
    body = (
      <>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-emerald-300 font-bold text-[11px]">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span>
              Live GPS Locked ({accuracy}){gps.weakSignal ? ' • weak signal' : ''}
            </span>
          </div>
          <p className="text-[10px] text-rose-200/75 truncate mt-0.5">
            {floor === 'campus' ? `${fix.lat.toFixed(5)}°N, ${fix.lng.toFixed(5)}°E` : 'Your position is shown on the Campus Map'}
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {floor === 'campus' ? (
            <>
              <button type="button" onClick={onCenter} className={`${actionClass} bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-400/40 text-emerald-200`}>
                Center
              </button>
              <button type="button" onClick={onRoute} className={`${actionClass} bg-amber-500/20 hover:bg-amber-500/30 border-amber-400/40 text-amber-200`}>
                Route
              </button>
            </>
          ) : (
            <button type="button" onClick={onShowOnCampus} className={`${actionClass} bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-400/40 text-emerald-200`}>
              Show me
            </button>
          )}
        </div>
      </>
    );
  }

  return (
    <div
      role="status"
      className="pointer-events-auto bg-[#1d0f24]/90 backdrop-blur-2xl border border-emerald-400/35 rounded-2xl px-3.5 py-2.5 shadow-[0_14px_35px_rgba(0,0,0,0.6)] flex items-center justify-between gap-2 text-xs"
    >
      {body}
    </div>
  );
}

const DirectoryRow = React.memo(function DirectoryRow({
  item,
  isSelected,
  showFloorTag,
  onSelect,
}: {
  item: MapItem;
  isSelected: boolean;
  showFloorTag: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(item.id)}
      onPointerEnter={(e) => setHover(item.id, e)}
      onPointerLeave={(e) => clearHover(item.id, e)}
      aria-current={isSelected ? 'true' : undefined}
      className={`w-full text-left px-3 py-2.5 rounded-2xl flex items-center gap-3 border transition-colors cursor-pointer ${
        isSelected
          ? 'bg-gradient-to-r from-rose-500/25 to-amber-500/15 border-amber-300/60 shadow-md shadow-rose-950/60'
          : 'bg-[#120817]/45 border-transparent hover:bg-rose-950/55 hover:border-rose-400/25'
      }`}
    >
      {/* Vibrant Code Badge */}
      <div className={`min-w-[46px] h-9 px-2 rounded-xl border flex items-center justify-center text-[11px] font-extrabold tracking-tight shrink-0 ${BLOCK_STYLES[item.style].badgeClass}`}>
        {item.badge}
      </div>

      {/* Title & Subtitle */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs sm:text-sm font-semibold text-rose-50 truncate">{item.name}</p>
          {showFloorTag && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-200 border border-amber-400/30 shrink-0">
              {FLOORS[item.floor].tag}
            </span>
          )}
        </div>
        <p className="text-[11px] text-rose-200/60 truncate mt-0.5">{item.subtitle}</p>
      </div>
    </button>
  );
});

function DirectoryPanel({
  floor,
  items,
  filterActive,
  selectedId,
  onSelect,
  onClear,
  headerActions,
  disclaimerAtEnd,
}: {
  floor: FloorId;
  items: MapItem[];
  filterActive: boolean;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onClear: () => void;
  headerActions?: React.ReactNode;
  disclaimerAtEnd: boolean;
}) {
  const meta = FLOORS[floor];
  const disclaimer = (
    <div className="bg-amber-500/10 border border-amber-400/25 rounded-xl px-3 py-2 text-[11px] leading-relaxed text-amber-100/90">{meta.disclaimer}</div>
  );
  return (
    <>
      {/* Drawer Header */}
      <div className="px-4 pt-3.5 pb-2.5 border-b border-rose-400/15 shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-amber-300">{meta.superTitle}</span>
            <h2 className="text-base font-bold text-white">{filterActive ? `Results (${items.length})` : meta.listHeader}</h2>
          </div>
          <div className="flex items-center gap-1.5">
            {filterActive && (
              <button
                type="button"
                onClick={onClear}
                className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-200 border border-rose-400/35 hover:bg-rose-500/30 cursor-pointer"
              >
                Clear
              </button>
            )}
            {headerActions}
          </div>
        </div>
        {!disclaimerAtEnd && <div className="mt-2.5">{disclaimer}</div>}
      </div>

      {/* Scrollable Directory List */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-2.5 space-y-1.5">
        {items.length === 0 ? (
          <div className="p-6 text-center text-xs text-rose-200/60 space-y-2">
            <p>No matching rooms, labs, or faculty cabins found.</p>
            <button type="button" onClick={onClear} className="text-amber-300 hover:underline font-semibold">
              Reset search filters
            </button>
          </div>
        ) : (
          items.map((item) => (
            <DirectoryRow key={item.id} item={item} isSelected={item.id === selectedId} showFloorTag={item.floor !== floor} onSelect={onSelect} />
          ))
        )}
        {disclaimerAtEnd && <div className="pt-1.5">{disclaimer}</div>}
      </div>
    </>
  );
}

const GLOBAL_CSS = `
.no-scrollbar::-webkit-scrollbar{display:none}
.no-scrollbar{-ms-overflow-style:none;scrollbar-width:none}
.map-item{outline:none}
.map-item:focus-visible>rect:first-of-type{stroke:#ffffff;stroke-width:3px}
`;

// ============================================================================
// MAIN APPLICATION COMPONENT
// ============================================================================

export default function App() {
  const initialRoute = useMemo(() => parseHash(window.location.hash), []);
  const [currentFloor, setCurrentFloor] = useState<FloorId>(initialRoute.floor);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(initialRoute.itemId);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ItemCategory | null>(null);
  const [directions, setDirections] = useState<DirectionsState | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(false);

  const gps = useDeviceGps();
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');

  const rootRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const leftStackRef = useRef<HTMLDivElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const isDesktopRef = useRef(isDesktop);

  // --- Derived data ---------------------------------------------------------

  const filterActive = searchQuery.trim().length > 0 || selectedCategory !== null;
  const sidebarItems = useMemo(() => searchItems(searchQuery, selectedCategory, currentFloor), [searchQuery, selectedCategory, currentFloor]);
  const matchedIds = useMemo<ReadonlySet<string>>(
    () => (filterActive ? new Set(sidebarItems.filter((i) => i.floor === currentFloor).map((i) => i.id)) : EMPTY_IDS),
    [filterActive, sidebarItems, currentFloor],
  );
  const selectedItem = selectedItemId ? ITEM_BY_ID.get(selectedItemId) ?? null : null;

  const gpsFix = gps.fix;
  const gpsOnMap = gpsFix !== null && gpsFix.onCampus && currentFloor === 'campus';
  const gpsOptionLabel = gpsOnMap && gpsFix ? `My Live GPS Location (±${Math.round(gpsFix.accuracy)}m)` : null;

  // Walking route (recomputed as GPS moves; the camera only refits when from/to change)
  const gpsX = gpsOnMap && gpsFix ? Math.round(gpsFix.x) : null;
  const gpsY = gpsOnMap && gpsFix ? Math.round(gpsFix.y) : null;
  const activeRoute = useMemo(() => {
    if (!directions) return null;
    const resolve = (id: string): RouteEndpoint | null => {
      if (id === GPS_ORIGIN_ID) {
        return gpsX === null || gpsY === null ? null : { id, name: 'Your location', rect: { x: gpsX, y: gpsY, w: 0, h: 0 } };
      }
      const item = ITEM_BY_ID.get(id);
      return item && item.floor === currentFloor ? endpointForItem(item) : null;
    };
    const from = resolve(directions.from);
    const to = resolve(directions.to);
    return from && to ? computeRoute(currentFloor, from, to) : null;
  }, [directions, currentFloor, gpsX, gpsY]);
  const routeKey = directions ? `${currentFloor}:${directions.from}>${directions.to}` : null;

  // GPS turned off (or left campus) while it was the route's start: fall back to a default origin
  useEffect(() => {
    if (directions?.from === GPS_ORIGIN_ID && !gpsOnMap) {
      const target = ITEM_BY_ID.get(directions.to);
      setDirections(target ? { from: defaultOriginFor(target), to: target.id } : null);
    }
  }, [directions, gpsOnMap]);

  // --- Actions (stable, so memoised layers don't re-render) -----------------

  const navigateToFloor = useCallback((floor: FloorId) => {
    setCurrentFloor(floor);
    setSelectedItemId(null);
    setDirections(null);
  }, []);

  const selectItem = useCallback((id: string) => {
    const item = ITEM_BY_ID.get(id);
    if (!item) return;
    setCurrentFloor(item.floor);
    setSelectedItemId(id);
    setMobileSheetExpanded(false);
    // While the navigator is open, picking a place makes it the destination
    setDirections((prev) => {
      if (!prev) return prev;
      const routeFloor = prev.to === GPS_ORIGIN_ID ? 'campus' : ITEM_BY_ID.get(prev.to)?.floor;
      if (routeFloor !== item.floor) return null;
      if (prev.from === id) return { from: prev.to, to: id };
      return { ...prev, to: id };
    });
  }, []);

  const clearSelection = useCallback(() => setSelectedItemId(null), []);
  const enterMainBuilding = useCallback(() => navigateToFloor('main-G'), [navigateToFloor]);
  const clearFilters = useCallback(() => {
    setSearchQuery('');
    setSelectedCategory(null);
  }, []);

  const openDirectionsTo = (target: MapItem) => {
    setDirections({ from: gpsOnMap && target.floor === 'campus' ? GPS_ORIGIN_ID : defaultOriginFor(target), to: target.id });
  };

  // The destination stays selected, so the directory highlight and the shareable URL follow the route
  const changeDirections = (next: DirectionsState) => {
    setDirections(next);
    setSelectedItemId(next.to);
  };
  const swapDirections = () => {
    if (directions && directions.from !== GPS_ORIGIN_ID) changeDirections({ from: directions.to, to: directions.from });
  };

  const toggleGps = () => (gps.status === 'off' ? gps.start() : gps.stop());

  // --- Layout measurements the camera relies on -------------------------------

  // Panels sit just below the header, whatever height it wraps to
  useLayoutEffect(() => {
    const root = rootRef.current;
    const header = headerRef.current;
    if (!root || !header) return;
    const update = () => root.style.setProperty('--stack-top', `${Math.round(header.getBoundingClientRect().bottom + 12)}px`);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(header);
    return () => ro.disconnect();
  }, []);

  // --- Mobile bottom sheet: publish its height for the controls above it -------

  const sheetMode: 'list' | 'details' | 'directions' = directions ? 'directions' : selectedItem ? 'details' : 'list';
  const sheetVisible = !isDesktop && (drawerOpen || sheetMode !== 'list');
  useLayoutEffect(() => {
    const root = rootRef.current;
    const sheet = drawerRef.current;
    if (!root) return;
    if (isDesktop || !sheetVisible || !sheet) {
      root.style.setProperty('--sheet-h', '0px');
      return;
    }
    const update = () => root.style.setProperty('--sheet-h', `${sheet.offsetHeight}px`);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(sheet);
    return () => ro.disconnect();
  }, [isDesktop, sheetVisible]);

  // --- Camera ----------------------------------------------------------------

  const getSafeAreas = useCallback((): Rect[] => {
    const root = rootRef.current;
    if (!root) return [];
    const W = root.clientWidth;
    const H = root.clientHeight;
    const rectOf = (el: Element | null) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 ? r : null;
    };
    const header = rectOf(headerRef.current);
    const stack = rectOf(leftStackRef.current);
    const dock = rectOf(dockRef.current);
    const drawer = rectOf(drawerRef.current);
    const top = header ? header.bottom + 8 : 0;

    if (!isDesktopRef.current) {
      // Phones: between the header (or GPS banner) and the floor dock / bottom sheet
      const t = stack ? Math.max(top, stack.bottom + 8) : top;
      const lowest = Math.min(drawer ? drawer.top : H, dock ? dock.top : H);
      return [{ x: 0, y: t, w: W, h: lowest - 8 - t }];
    }
    // Desktop & tablet: beside the left panel, or below it when the panels leave no gap
    const right = drawer ? drawer.left - 12 : W;
    const bottom = dock ? dock.top - 8 : H;
    const besideLeft = stack ? stack.right + 12 : 0;
    const areas: Rect[] = [{ x: besideLeft, y: top, w: right - besideLeft, h: bottom - top }];
    if (stack) areas.push({ x: 0, y: stack.bottom + 12, w: right, h: bottom - stack.bottom - 12 });
    areas.push({ x: 0, y: top, w: right, h: bottom - top });
    return areas;
  }, []);

  // Latest values for callbacks that run outside render (keyboard, map taps, camera)
  const routeRef = useRef(activeRoute);
  const keyState = useRef({ directions, selectedItemId, filterActive });
  useLayoutEffect(() => {
    isDesktopRef.current = isDesktop;
    routeRef.current = activeRoute;
    keyState.current = { directions, selectedItemId, filterActive };
  });

  // Tapping empty map closes the details card (but never an open route)
  const onBackgroundTap = useCallback(() => {
    if (!keyState.current.directions) setSelectedItemId(null);
  }, []);

  const camera = useMapCamera({ containerRef: mapRef, svgRef, floor: currentFloor, getSafeAreas, reducedMotion, onBackgroundTap });

  // Move the camera after the DOM has updated (panels change size with the selection)
  const lastView = useRef<{ floor: FloorId; selectedItemId: string | null; routeKey: string | null } | null>(null);
  useLayoutEffect(() => {
    const prev = lastView.current;
    lastView.current = { floor: currentFloor, selectedItemId, routeKey };
    const item = selectedItemId ? ITEM_BY_ID.get(selectedItemId) : undefined;
    if (!prev) {
      if (item) camera.focusItem(item, false);
      return;
    }
    const route = routeRef.current;
    if (route && routeKey !== prev.routeKey && directions) {
      // Frame the whole route plus both endpoints, so start and destination are fully visible
      const ends = [directions.from, directions.to].map((id) => ITEM_BY_ID.get(id)).filter((i): i is MapItem => !!i && i.floor === currentFloor);
      const pts = boundsOf([...ends, { x: route.bounds.minX, y: route.bounds.minY, w: route.bounds.maxX - route.bounds.minX, h: route.bounds.maxY - route.bounds.minY }]);
      camera.fitBounds(pts, { padding: 40, maxPxPerUnit: FLOORS[currentFloor].focusPxPerUnit });
    } else if (item && selectedItemId !== prev.selectedItemId) {
      camera.focusItem(item, currentFloor === prev.floor);
    } else if (currentFloor !== prev.floor) {
      camera.fitFloor(currentFloor, false);
    }
  }, [camera, currentFloor, selectedItemId, routeKey]);

  const pendingGpsFocus = useRef(false);
  const centerOnGps = useCallback(() => {
    if (!gpsFix || !gpsFix.onCampus) return;
    camera.focusPoint(gpsFix, 1.45);
  }, [camera, gpsFix]);
  const showGpsOnCampus = () => {
    pendingGpsFocus.current = true;
    navigateToFloor('campus');
  };
  useEffect(() => {
    if (pendingGpsFocus.current && currentFloor === 'campus') {
      pendingGpsFocus.current = false;
      centerOnGps();
    }
  }, [currentFloor, centerOnGps]);

  const routeFromGps = () => {
    if (!gpsOnMap) return;
    const target = directions?.to ?? (selectedItem?.floor === 'campus' ? selectedItem.id : DEFAULT_ORIGINS.campus[0]);
    setDirections({ from: GPS_ORIGIN_ID, to: target });
  };

  // --- URL hash <-> state ------------------------------------------------------

  useEffect(() => {
    const syncFromUrl = () => {
      const next = parseHash(window.location.hash);
      setCurrentFloor(next.floor);
      setSelectedItemId(next.itemId);
      setDirections((d) => (d && ITEM_BY_ID.get(d.to)?.floor === next.floor ? d : null));
    };
    window.addEventListener('hashchange', syncFromUrl);
    window.addEventListener('popstate', syncFromUrl);
    return () => {
      window.removeEventListener('hashchange', syncFromUrl);
      window.removeEventListener('popstate', syncFromUrl);
    };
  }, []);

  useEffect(() => {
    const target = buildHash(currentFloor, selectedItemId);
    if (currentHash() === target) return;
    try {
      // New history entry per floor so the Back button steps between floors;
      // selecting rooms just updates the current entry (and makes the link shareable).
      if (parseHash(currentHash()).floor !== currentFloor) window.history.pushState(null, '', target);
      else window.history.replaceState(null, '', target);
    } catch {
      /* sandboxed iframes can block history access */
    }
  }, [currentFloor, selectedItemId]);

  // --- Keyboard shortcuts ------------------------------------------------------

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
      if (e.key === 'Escape') {
        if (t === searchRef.current) {
          if (searchRef.current?.value) setSearchQuery('');
          else searchRef.current?.blur();
          return;
        }
        const s = keyState.current;
        if (s.directions) setDirections(null);
        else if (s.selectedItemId) setSelectedItemId(null);
        else if (s.filterActive) clearFilters();
        return;
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      const pan = 90;
      switch (e.key) {
        case '/':
          e.preventDefault();
          searchRef.current?.focus();
          break;
        case '+':
        case '=':
          camera.zoomBy(1.3);
          break;
        case '-':
        case '_':
          camera.zoomBy(1 / 1.3);
          break;
        case '0':
          camera.fitFloor(lastView.current?.floor ?? 'campus', true);
          break;
        case 'ArrowLeft':
          e.preventDefault();
          camera.panBy(pan, 0);
          break;
        case 'ArrowRight':
          e.preventDefault();
          camera.panBy(-pan, 0);
          break;
        case 'ArrowUp':
          e.preventDefault();
          camera.panBy(0, pan);
          break;
        case 'ArrowDown':
          e.preventDefault();
          camera.panBy(0, -pan);
          break;
        default:
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [camera, clearFilters]);

  // --- Render ----------------------------------------------------------------

  const meta = FLOORS[currentFloor];

  const directionsPanel = directions && (
    <DirectionsPanel
      floor={currentFloor}
      directions={directions}
      route={activeRoute}
      gpsOption={gpsOptionLabel}
      onChange={changeDirections}
      onSwap={swapDirections}
      onClose={() => setDirections(null)}
      compact={!isDesktop}
    />
  );

  const detailsPanel = selectedItem && (
    <PlaceDetails
      item={selectedItem}
      compact={!isDesktop}
      onClose={clearSelection}
      onDirections={() => openDirectionsTo(selectedItem)}
      onEnterBuilding={enterMainBuilding}
    />
  );

  const gpsBanner = (
    <GpsBanner gps={gps} floor={currentFloor} onCenter={centerOnGps} onRoute={routeFromGps} onRetry={gps.start} onShowOnCampus={showGpsOnCampus} />
  );

  const directoryPanel = (headerActions: React.ReactNode, disclaimerAtEnd: boolean) => (
    <DirectoryPanel
      floor={currentFloor}
      items={sidebarItems}
      filterActive={filterActive}
      selectedId={selectedItemId}
      onSelect={selectItem}
      onClear={clearFilters}
      headerActions={headerActions}
      disclaimerAtEnd={disclaimerAtEnd}
    />
  );

  const zoomButtonClass =
    'w-10 h-10 rounded-xl flex items-center justify-center text-rose-100 hover:bg-rose-500/20 hover:text-amber-300 transition-colors cursor-pointer';

  return (
    <div
      ref={rootRef}
      className="relative h-screen w-screen overflow-hidden bg-[#120916] text-rose-50 select-none font-sans"
      // dvh keeps the bottom sheet above mobile browser toolbars (ignored where unsupported)
      style={{ height: '100dvh' }}
    >
      <style>{GLOBAL_CSS}</style>

      {/* ====================================================================
          FULL-BLEED INTERACTIVE ARCHITECTURAL MAP CANVAS (100vw x 100vh)
      ==================================================================== */}
      <main
        ref={mapRef}
        aria-label="Interactive BIT Patna campus map"
        className="absolute inset-0 overflow-hidden touch-none cursor-grab active:cursor-grabbing"
        style={{ background: 'radial-gradient(circle at 50% 45%, #24102c 0%, #160a1d 55%, #0c0511 100%)' }}
      >
        {/* Subtle Architectural Rose-Lavender & Gold Blueprint Grid Overlay */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(244, 114, 182, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(244, 114, 182, 0.08) 1px, transparent 1px), radial-gradient(rgba(251, 191, 36, 0.16) 1px, transparent 1px)',
            backgroundSize: '32px 32px, 32px 32px, 32px 32px',
          }}
        />

        {/* SVG ARCHITECTURAL VECTOR MAP (viewBox="0 0 1200 1000") */}
        <svg ref={svgRef} viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className="absolute inset-0 w-full h-full" style={{ transformOrigin: 'center center', fontFamily: MAP_FONT }}>
          <defs>
            {/* Warm Gold & Rose Glow Filter for Selected & Filtered Rooms */}
            <filter id="jewelGlow" x="-25%" y="-25%" width="150%" height="150%">
              <feDropShadow dx="0" dy="0" stdDeviation="5" floodColor="#fbbf24" floodOpacity="0.9" />
            </filter>
          </defs>
          <FloorBackdrop floor={currentFloor} />
          <MapItemsLayer
            floor={currentFloor}
            selectedId={selectedItemId}
            matchedIds={matchedIds}
            filterActive={filterActive}
            onSelect={selectItem}
            onEnterBuilding={enterMainBuilding}
          />
          {activeRoute && <RouteOverlay route={activeRoute} animate={!reducedMotion} />}
          {gpsOnMap && gpsFix && <GpsBeacon fix={gpsFix} animate={!reducedMotion} />}
        </svg>
      </main>

      {/* ==================================================================
          FLOATING TOP-CENTER GLASS COMMAND DOCK (Official BIT Crest + Search + Pills)
      ================================================================== */}
      <header
        ref={headerRef}
        className="absolute top-3 md:top-4 left-1/2 -translate-x-1/2 z-30 w-[96%] max-w-5xl bg-[#1d0f24]/85 backdrop-blur-2xl border border-rose-300/20 rounded-2xl px-3.5 py-2.5 shadow-[0_14px_45px_rgba(0,0,0,0.6)] flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5"
      >
        {/* Official BIT Patna Logo & Motto Header */}
        <div className="flex items-center justify-between lg:justify-start gap-2.5 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <BitPatnaCrest className="w-10 h-10" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-extrabold tracking-tight bg-gradient-to-r from-white via-rose-100 to-amber-200 bg-clip-text text-transparent">BIT Patna</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-200 border border-rose-400/30 whitespace-nowrap">{meta.title}</span>
              </div>
              <p className="text-[10px] text-amber-300/90 font-medium leading-none mt-1 truncate" title={BIT_PATNA_BRAND.mottoMeaning}>
                {BIT_PATNA_BRAND.motto} • <span className="text-rose-200/70">Patna Campus</span>
              </p>
            </div>
          </div>

          {/* GPS + Mobile/Tablet Directory Drawer Toggle */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={toggleGps}
              title="Toggle Live Device GPS"
              aria-pressed={gps.status !== 'off'}
              className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                gps.status !== 'off' ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200' : 'bg-rose-950/80 border-rose-400/30 text-rose-100'
              }`}
            >
              {gps.status !== 'off' ? <LocateFixed className="w-3.5 h-3.5 text-emerald-300 animate-pulse" /> : <LocateOff className="w-3.5 h-3.5 text-amber-300" />}
              <span className="hidden sm:inline">{gps.status !== 'off' ? 'GPS On' : 'GPS'}</span>
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              aria-expanded={drawerOpen}
              aria-label="Toggle directory"
              className="lg:hidden px-2.5 py-1.5 rounded-xl bg-rose-950/80 border border-rose-400/30 text-xs font-semibold text-rose-100 flex items-center gap-1.5 cursor-pointer"
            >
              {drawerOpen ? <PanelRightClose className="w-3.5 h-3.5 text-amber-300" /> : <PanelRightOpen className="w-3.5 h-3.5 text-amber-300" />}
              <span className="hidden sm:inline">Directory</span>
            </button>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative flex-1 flex items-center min-w-[200px]">
          <Search className="w-4 h-4 text-rose-300/80 absolute left-3.5 pointer-events-none" />
          <input
            ref={searchRef}
            type="text"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && sidebarItems.length > 0 && filterActive) {
                selectItem(sidebarItems[0].id);
                e.currentTarget.blur();
              }
            }}
            aria-label="Search rooms, labs and faculty"
            placeholder="Search LH-04, library, labs..."
            className="w-full bg-[#120817]/80 text-xs sm:text-sm text-rose-50 placeholder:text-rose-200/45 pl-9 pr-8 py-2 rounded-xl border border-rose-400/20 focus:outline-none focus:border-amber-400/70 focus:ring-2 focus:ring-rose-500/25 transition-colors"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 text-rose-300 hover:text-white p-0.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <kbd className="hidden lg:flex absolute right-2.5 h-5 min-w-[20px] px-1.5 items-center justify-center rounded-md border border-rose-400/25 text-[10px] font-bold text-rose-200/60 pointer-events-none">
              /
            </kbd>
          )}
        </div>
        <p className="sr-only" aria-live="polite">
          {filterActive ? `${sidebarItems.length} results` : ''}
        </p>

        {/* Vibrant Category Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto touch-pan-x pb-0.5 lg:pb-0 no-scrollbar shrink-0">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const isActive = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setSelectedCategory(isActive ? null : cat.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap border flex items-center gap-1.5 transition-colors cursor-pointer ${
                  isActive
                    ? `${cat.activeBg} shadow-md`
                    : 'bg-rose-950/45 border-rose-400/20 text-rose-100/85 hover:bg-rose-900/55 hover:border-rose-300/45 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* ==================================================================
          FLOATING LEFT-SIDE ROOM INSPECTOR (WITH REAL CAMPUS PHOTOS) & DIRECTIONS
          (on phones only the GPS banner floats here; details live in the bottom sheet)
      ================================================================== */}
      <div
        ref={leftStackRef}
        className="absolute left-3 md:left-4 z-20 w-[calc(100%-1.5rem)] md:w-[calc(100%-2rem)] max-w-sm flex flex-col gap-3 pointer-events-none overflow-y-auto no-scrollbar"
        style={{
          top: 'var(--stack-top, 6rem)',
          // On desktop, stop above the zoom/GPS controls in the bottom-left corner
          maxHeight: isDesktop ? 'calc(100% - var(--stack-top, 6rem) - 300px)' : 'calc(100% - var(--stack-top, 6rem) - 6.5rem)',
        }}
      >
        {isDesktop && directionsPanel && (
          <div className="pointer-events-auto bg-[#1d0f24]/90 backdrop-blur-2xl border border-amber-400/35 rounded-2xl shadow-[0_16px_40px_rgba(0,0,0,0.65)] shrink-0">
            {directionsPanel}
          </div>
        )}
        {gpsBanner}
        {/* While the navigator is open it replaces the details card, keeping the corner clear */}
        {isDesktop &&
          !directionsPanel &&
          (detailsPanel ? (
            <div className="pointer-events-auto bg-[#1d0f24]/90 backdrop-blur-2xl border border-rose-300/25 rounded-2xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.7)] shrink-0">
              {detailsPanel}
            </div>
          ) : (
            <CampusSnapshotCard onExplore={() => navigateToFloor('main-G')} />
          ))}
      </div>

      {/* ==================================================================
          DIRECTORY: right drawer on desktop, bottom sheet on phones
      ================================================================== */}
      {isDesktop ? (
        drawerOpen ? (
          <aside
            ref={drawerRef}
            className="absolute z-30 right-5 bottom-5 w-[345px] bg-[#1d0f24]/85 backdrop-blur-2xl border border-rose-300/20 rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.65)] flex flex-col"
            style={{ top: 'var(--stack-top, 6rem)' }}
          >
            {directoryPanel(
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                title="Collapse Directory"
                aria-label="Collapse directory"
                className="flex p-1.5 rounded-xl bg-rose-950/70 hover:bg-rose-900 text-rose-200 hover:text-white border border-rose-400/25 transition-colors cursor-pointer"
              >
                <PanelRightClose className="w-4 h-4" />
              </button>,
              false,
            )}
          </aside>
        ) : (
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex absolute right-5 z-30 bg-[#1d0f24]/90 backdrop-blur-2xl border border-rose-300/30 hover:border-amber-300/60 text-rose-50 px-4 py-2.5 rounded-2xl shadow-xl items-center gap-2 text-xs font-bold cursor-pointer transition-colors"
            style={{ top: 'var(--stack-top, 6rem)' }}
          >
            <PanelRightOpen className="w-4 h-4 text-amber-300" />
            <span>Campus Directory ({sidebarItems.length})</span>
          </button>
        )
      ) : (
        sheetVisible && (
          <aside
            ref={drawerRef}
            aria-label={sheetMode === 'list' ? 'Campus directory' : sheetMode === 'details' ? 'Place details' : 'Walking directions'}
            className="fixed z-30 inset-x-0 bottom-0 bg-[#1d0f24]/92 backdrop-blur-2xl border-t border-rose-300/20 rounded-t-3xl shadow-[0_-12px_40px_rgba(0,0,0,0.6)] flex flex-col overflow-hidden transition-[height] duration-300"
            style={{
              height: sheetMode === 'list' ? (mobileSheetExpanded ? '68vh' : '200px') : 'auto',
              maxHeight: '72vh',
              paddingBottom: 'env(safe-area-inset-bottom)',
            }}
          >
            {sheetMode === 'list' ? (
              <>
                {/* Mobile Drag Handle */}
                <button
                  type="button"
                  onClick={() => setMobileSheetExpanded((v) => !v)}
                  className="flex items-center justify-center py-1.5 text-rose-300 hover:text-white border-b border-rose-400/15 shrink-0 cursor-pointer"
                  aria-label={mobileSheetExpanded ? 'Collapse directory' : 'Expand directory'}
                  aria-expanded={mobileSheetExpanded}
                >
                  {mobileSheetExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                </button>
                {directoryPanel(null, true)}
              </>
            ) : (
              <div className="overflow-y-auto overscroll-contain touch-pan-y">{sheetMode === 'directions' ? directionsPanel : detailsPanel}</div>
            )}
          </aside>
        )
      )}

      {/* ==================================================================
          FLOATING BOTTOM-CENTER HORIZONTAL FLOOR & VIEW SWITCHER DOCK
      ================================================================== */}
      <div
        ref={dockRef}
        className="absolute left-1/2 -translate-x-1/2 z-30 bg-[#1d0f24]/90 backdrop-blur-2xl border border-rose-300/25 rounded-2xl p-1.5 shadow-[0_14px_40px_rgba(0,0,0,0.65)] flex items-center gap-1.5 max-w-[calc(100%-1.5rem)]"
        style={{ bottom: isDesktop ? 24 : 'calc(var(--sheet-h, 0px) + 12px)' }}
      >
        {/* Primary Option 1: Campus Map */}
        <button
          type="button"
          onClick={() => navigateToFloor('campus')}
          aria-pressed={currentFloor === 'campus'}
          className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
            currentFloor === 'campus'
              ? 'bg-gradient-to-r from-rose-500 via-fuchsia-600 to-amber-500 text-white shadow-md shadow-rose-500/30'
              : 'text-rose-200/80 hover:text-white hover:bg-rose-950/60'
          }`}
        >
          <MapPin className="w-3.5 h-3.5" />
          <span>Campus Map</span>
        </button>

        {/* Primary Option 2: Academic Building (with nested Ground / 1st Floor switcher) */}
        <div className={`flex items-center rounded-xl transition-colors ${currentFloor !== 'campus' ? 'bg-rose-950/75 border border-amber-400/35 p-0.5 pl-3 gap-2' : ''}`}>
          <button
            type="button"
            onClick={() => {
              if (currentFloor === 'campus') navigateToFloor('main-G');
            }}
            className={`text-xs font-bold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
              currentFloor !== 'campus' ? 'text-amber-200 py-1.5' : 'px-3.5 sm:px-4 py-2 rounded-xl text-rose-200/80 hover:text-white hover:bg-rose-950/60'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span className={currentFloor !== 'campus' ? 'hidden sm:inline' : ''}>Academic Building</span>
          </button>

          {/* Sub-options for Ground Floor & 1st Floor when inside Academic Building */}
          {currentFloor !== 'campus' && (
            <div className="flex items-center bg-[#120817]/90 rounded-lg p-0.5 border border-rose-400/20">
              {(['main-G', 'main-1'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => navigateToFloor(f)}
                  aria-pressed={currentFloor === f}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    currentFloor === f ? 'bg-gradient-to-r from-rose-500 via-fuchsia-600 to-amber-500 text-white shadow-sm' : 'text-rose-200/75 hover:text-white'
                  }`}
                >
                  {f === 'main-G' ? 'Ground (G)' : '1st Floor (1)'}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ==================================================================
          ZOOM, COMPASS & GPS CONTROLS (bottom-left on desktop, right edge on phones)
      ================================================================== */}
      {isDesktop ? (
        <div className="flex absolute left-5 bottom-6 z-20 flex-col items-center bg-[#1d0f24]/90 backdrop-blur-2xl border border-rose-300/25 rounded-2xl p-1.5 gap-1 shadow-[0_14px_40px_rgba(0,0,0,0.65)]">
          <button
            type="button"
            onClick={toggleGps}
            title={gps.status !== 'off' ? 'Disable Live Device GPS' : 'Enable Live Device GPS'}
            aria-label={gps.status !== 'off' ? 'Disable live device GPS' : 'Enable live device GPS'}
            aria-pressed={gps.status !== 'off'}
            className={`w-10 h-10 rounded-xl border flex flex-col items-center justify-center transition-colors cursor-pointer ${
              gps.status !== 'off'
                ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200 shadow-md shadow-emerald-500/20'
                : 'bg-[#120817]/80 border-rose-400/20 text-amber-300 hover:border-amber-300'
            }`}
          >
            <LocateFixed className={`w-4 h-4 ${gps.status === 'locating' ? 'animate-spin' : ''}`} />
            <span className="text-[8px] font-extrabold tracking-wider leading-none mt-0.5">GPS</span>
          </button>
          <div
            title="North Oriented • Patna Airport Side"
            className="w-10 h-9 rounded-xl bg-[#120817]/60 border border-rose-400/15 flex flex-col items-center justify-center text-amber-300"
          >
            <Compass className="w-3.5 h-3.5" />
            <span className="text-[7px] font-extrabold tracking-widest text-rose-300 leading-none mt-0.5">N</span>
          </div>
          <div className="h-[1px] w-6 bg-rose-400/20 my-0.5" />
          <button type="button" onClick={() => camera.zoomBy(1.25)} title="Zoom In (+)" aria-label="Zoom in" className={zoomButtonClass}>
            <Plus className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => camera.zoomBy(0.8)} title="Zoom Out (−)" aria-label="Zoom out" className={zoomButtonClass}>
            <Minus className="w-4 h-4" />
          </button>
          <div className="h-[1px] w-6 bg-rose-400/20 my-0.5" />
          <button type="button" onClick={() => camera.fitFloor(currentFloor, true)} title="Reset & Fit to Screen (0)" aria-label="Fit map to screen" className={zoomButtonClass}>
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div
          className="flex absolute right-3 z-20 flex-col items-center bg-[#1d0f24]/90 backdrop-blur-2xl border border-rose-300/25 rounded-2xl p-1 gap-0.5 shadow-[0_14px_40px_rgba(0,0,0,0.65)]"
          style={{ bottom: 'calc(var(--sheet-h, 0px) + 70px)' }}
        >
          {gpsOnMap && (
            <button type="button" onClick={centerOnGps} aria-label="Center on my location" className={`${zoomButtonClass} text-emerald-300`}>
              <LocateFixed className="w-4 h-4" />
            </button>
          )}
          <button type="button" onClick={() => camera.zoomBy(1.4)} aria-label="Zoom in" className={zoomButtonClass}>
            <Plus className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => camera.zoomBy(1 / 1.4)} aria-label="Zoom out" className={zoomButtonClass}>
            <Minus className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => camera.fitFloor(currentFloor, true)} aria-label="Fit map to screen" className={zoomButtonClass}>
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
