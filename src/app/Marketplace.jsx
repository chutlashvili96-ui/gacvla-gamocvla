"use client";

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search, Plus, Heart, MessageCircle, Bell, User, MapPin, Filter,
  ChevronRight, ChevronLeft, ArrowLeftRight, Check, X, Star, Shield,
  Trash2, Edit3, Eye, Share2, Flag, Send, Camera, Sparkles, SlidersHorizontal,
  Smartphone, Laptop, Tv, Sofa, Home, Shirt, Footprints, Bike, Gamepad2,
  BookOpen, Baby, Sparkle, Music, Wrench, Package, LogOut, LogIn, UserPlus,
  CheckCircle2, AlertCircle, Clock, ArrowUpDown, LayoutDashboard, Users,
  FileText, Database, Code, ExternalLink, RefreshCw, Award, Tag, Menu,
  ChevronDown, ArrowUp, ArrowDown, Image as ImageIcon, Gift, HelpCircle
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot
} from 'firebase/firestore';
import { supabase } from '@/lib/supabase';

// ============================================================================
// FIREBASE INITIALIZATION (Safe & Resilient for Live Persistence)
// ============================================================================
let db = null;
let auth = null;
let appId = 'gacvla-gamocvla-ge';

try {
  if (typeof __firebase_config !== 'undefined' && __firebase_config) {
    const firebaseConfig = JSON.parse(__firebase_config);
    const app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    appId = typeof __app_id !== 'undefined' ? __app_id : 'gacvla-gamocvla-ge';
  }
} catch (err) {
  console.warn('Firebase initialization skipped, running in reactive memory mode:', err);
}

const toMarketplaceUser = (profile) => ({
  id: profile.id,
  name: profile.full_name,
  email: profile.email || '',
  city: profile.city || 'თბილისი',
  district: profile.district || '',
  bio: profile.bio || '',
  joinedDate: profile.created_at?.slice(0, 10) || '',
  rating: Number(profile.rating || 5),
  reviewsCount: 0,
  completedDeals: 0,
  role: profile.role === 'admin' ? 'admin' : 'user',
  status: profile.is_suspended ? 'suspended' : 'active',
  avatarColor: '#F97316'
});

// ============================================================================
// STRICT 15 CATEGORIES & SUBCATEGORIES (NO CARS, NO REAL ESTATE)
// ============================================================================
const CATEGORIES = [
  {
    id: 'electronics',
    name: 'ელექტრონიკა',
    icon: Tv,
    subcategories: ['ტელევიზორები', 'აუდიო სისტემები', 'ფოტო და ვიდეო', 'სათამაშო კონსოლები', 'საყოფაცხოვრებო ტექნიკა', 'მონიტორები']
  },
  {
    id: 'phones',
    name: 'ტელეფონები და აქსესუარები',
    icon: Smartphone,
    subcategories: ['სმარტფონები', 'ყურსასმენები', 'სმარტ საათები', 'დამტენები და კაბელები', 'ქეისები და ეკრანის დამცავები']
  },
  {
    id: 'computers',
    name: 'კომპიუტერები და ლეპტოპები',
    icon: Laptop,
    subcategories: ['ლეპტოპები', 'პერსონალური კომპიუტერები', 'მაკომპლექტებლები', 'პრინტერები და სკანერები', 'პერიფერია (მაუსი, კლავიატურა)']
  },
  {
    id: 'home-garden',
    name: 'სახლი და ბაღი',
    icon: Home,
    subcategories: ['დეკორი და განათება', 'სამზარეულოს ნივთები', 'ბაღის მოვლა და მცენარეები', 'ტექსტილი და ხალიჩები', 'ჭურჭელი']
  },
  {
    id: 'furniture',
    name: 'ავეჯი',
    icon: Sofa,
    subcategories: ['საოფისე ავეჯი', 'დივნები და სავარძლები', 'მაგიდები და სკამები', 'კარადები და თაროები', 'საძინებლის ავეჯი']
  },
  {
    id: 'clothing',
    name: 'ტანსაცმელი და მოდა',
    icon: Shirt,
    subcategories: ['ქალის ტანსაცმელი', 'მამაკაცის ტანსაცმელი', 'ქურთუკები და პალტოები', 'სპორტული ტანსაცმელი', 'ჩანთები და საფულეები']
  },
  {
    id: 'shoes',
    name: 'ფეხსაცმელი და აქსესუარები',
    icon: Footprints,
    subcategories: ['სპორტული ფეხსაცმელი', 'კლასიკური ფეხსაცმელი', 'საათები და სამკაულები', 'სათვალეები', 'ქამრები და შარფები']
  },
  {
    id: 'sports',
    name: 'სპორტი და დასვენება',
    icon: Bike,
    subcategories: ['ველოსიპედები და სკუტერები', 'ფიტნესი და ტრენაჟორები', 'ლაშქრობა და კემპინგი', 'ზამთრის სპორტი', 'წყლის სპორტი']
  },
  {
    id: 'hobbies',
    name: 'ჰობი და კოლექციები',
    icon: Gamepad2,
    subcategories: ['სამაგიდო თამაშები', 'ანტიკვარიატი და კოლექციები', 'ხელნაკეთი ნივთები', 'მონეტები და მარკები', 'მოდელირება']
  },
  {
    id: 'books',
    name: 'წიგნები და განათლება',
    icon: BookOpen,
    subcategories: ['მხატვრული ლიტერატურა', 'სასწავლო წიგნები', 'უცხოენოვანი წიგნები', 'საბავშვო წიგნები', 'საკანცელარიო ნივთები']
  },
  {
    id: 'kids',
    name: 'საბავშვო',
    icon: Baby,
    subcategories: ['საბავშვო ეტლები', 'სათამაშოები', 'საბავშვო ტანსაცმელი', 'საბავშვო ავეჯი', 'სასკოლო ნივთები']
  },
  {
    id: 'beauty',
    name: 'სილამაზე და თავის მოვლა',
    icon: Sparkle,
    subcategories: ['პარფიუმერია', 'თმის მოვლის ტექნიკა', 'კანის მოვლა', 'კოსმეტიკა', 'წვერის და თმის საკრეჭები']
  },
  {
    id: 'music',
    name: 'მუსიკალური ინსტრუმენტები',
    icon: Music,
    subcategories: ['გიტარები', 'კლავიშებიანი ინსტრუმენტები', 'სტუდიური აღჭურვილობა', 'დასარტყამი ინსტრუმენტები', 'სასულე და სიმებიანი']
  },
  {
    id: 'tools',
    name: 'ხელსაწყოები და აღჭურვილობა',
    icon: Wrench,
    subcategories: ['ელექტრო ხელსაწყოები', 'ხელის ინსტრუმენტები', 'საზომი ხელსაწყოები', 'სამშენებლო აღჭურვილობა', 'სახელოსნო ნივთები']
  },
  {
    id: 'other',
    name: 'სხვა',
    icon: Package,
    subcategories: ['საჩუქრები', 'ბილეთები და ვაუჩერები', 'ცხოველების აქსესუარები', 'სხვადასხვა']
  }
];

// ============================================================================
// GEOGRAPHICAL DATA (GEORGIA & TBILISI DISTRICTS)
// ============================================================================
const CITIES = [
  {
    id: 'tbilisi',
    name: 'თბილისი',
    districts: [
      'საბურთალო',
      'ვაკე',
      'ვერა',
      'ისანი',
      'გლდანი',
      'დიდი დიღომი',
      'ვარკეთილი',
      'დიდუბე',
      'ჩუღურეთი',
      'სამგორი',
      'მთაწმინდა',
      'ნაძალადევი'
    ]
  },
  { id: 'batumi', name: 'ბათუმი', districts: [] },
  { id: 'kutaisi', name: 'ქუთაისი', districts: [] },
  { id: 'rustavi', name: 'რუსთავი', districts: [] },
  { id: 'gori', name: 'გორი', districts: [] },
  { id: 'zugdidi', name: 'ზუგდიდი', districts: [] },
  { id: 'telavi', name: 'თელავი', districts: [] },
  { id: 'poti', name: 'ფოთი', districts: [] }
];

const LISTING_TYPES = {
  sale: {
    id: 'sale',
    label: 'იყიდება',
    description: 'გაყიდე ნივთი სასურველ ფასად ლარში (₾)',
    badgeClass: 'bg-[#0F2537] text-white border-[#0F2537]',
    pillClass: 'bg-slate-900/90 text-white'
  },
  exchange: {
    id: 'exchange',
    label: 'იცვლება',
    description: 'გაცვალე შენი ნივთი სხვა სასურველ ნივთში',
    badgeClass: 'bg-[#F97316] text-white border-[#F97316]',
    pillClass: 'bg-orange-500 text-white'
  },
  free: {
    id: 'free',
    label: 'უფასოდ',
    description: 'აჩუქე ნივთი სრულიად უფასოდ ვისაც სჭირდება',
    badgeClass: 'bg-emerald-600 text-white border-emerald-600',
    pillClass: 'bg-emerald-600 text-white'
  },
  wanted: {
    id: 'wanted',
    label: 'ვეძებ',
    description: 'გამოაქვეყნე მოთხოვნა ნივთზე, რომლის შეძენა ან გაცვლა გსურს',
    badgeClass: 'bg-indigo-600 text-white border-indigo-600',
    pillClass: 'bg-indigo-600 text-white'
  }
};

const CONDITIONS = [
  { id: 'new', label: 'ახალი (გაუხსნელი)' },
  { id: 'like_new', label: 'ახალივით (იდეალურ მდგომარეობაში)' },
  { id: 'good', label: 'კარგი (მცირე ხმარების კვალით)' },
  { id: 'fair', label: 'დამაკმაყოფილებელი' }
];

// ============================================================================
// CURATED SVG ARTWORK GENERATOR FOR REALISTIC ZERO-BROKEN-IMAGE GALLERY
// ============================================================================
const createProductIllustration = (title, accentHex, bgHex, iconType) => {
  const safeTitle = (title || 'ნივთი').slice(0, 26);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bgHex}"/>
        <stop offset="100%" stop-color="#E2E8F0"/>
      </linearGradient>
    </defs>
    <rect width="800" height="600" fill="url(#g)"/>
    <circle cx="660" cy="110" r="140" fill="${accentHex}" opacity="0.08"/>
    <circle cx="140" cy="510" r="180" fill="#0F2537" opacity="0.05"/>
    <rect x="240" y="130" width="320" height="240" rx="36" fill="#FFFFFF" stroke="${accentHex}" stroke-width="4" opacity="0.95"/>
    <g transform="translate(352, 195)" stroke="${accentHex}" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round">
      ${
        iconType === 'phone'
          ? '<rect x="18" y="4" width="60" height="96" rx="12"/><line x1="42" y1="84" x2="54" y2="84"/>'
          : iconType === 'laptop'
          ? '<rect x="10" y="14" width="76" height="52" rx="8"/><path d="M2 74h92l-8 10H10z"/>'
          : iconType === 'chair'
          ? '<path d="M26 12h44v40H26z"/><path d="M18 52h60v12H18z"/><line x1="48" y1="64" x2="48" y2="90"/><line x1="26" y1="90" x2="70" y2="90"/>'
          : iconType === 'bike'
          ? '<circle cx="22" cy="70" r="20"/><circle cx="76" cy="70" r="20"/><path d="M22 70l22-34h20l12 34M44 36l-8-14h16"/>'
          : iconType === 'music'
          ? '<path d="M64 14v56a14 14 0 1 1-10-13V26l32-8v44a14 14 0 1 1-10-13"/>'
          : iconType === 'coffee'
          ? '<rect x="20" y="12" width="56" height="76" rx="10"/><path d="M34 44h28v22a14 14 0 0 1-28 0z"/><line x1="16" y1="88" x2="80" y2="88"/>'
          : '<rect x="14" y="18" width="68" height="64" rx="14"/><path d="M32 50l14 14 22-26"/>'
      }
    </g>
    <rect x="170" y="415" width="460" height="64" rx="18" fill="#0F2537" opacity="0.92"/>
    <text x="400" y="454" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="700" fill="#FFFFFF" text-anchor="middle">${safeTitle}</text>
    <text x="400" y="518" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="600" fill="#475569" text-anchor="middle">გაცვლა ⇄ გამოცვლა • ვერიფიცირებული ფოტო</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

const PRESET_GALLERY_IMAGES = [
  { label: 'სმარტფონი / ტექნიკა', url: createProductIllustration('სმარტფონი iPhone / Android', '#F97316', '#FFF7ED', 'phone') },
  { label: 'ლეპტოპი / კომპიუტერი', url: createProductIllustration('ლეპტოპი / სამუშაო ტექნიკა', '#0F2537', '#F1F5F9', 'laptop') },
  { label: 'ავეჯი / ინტერიერი', url: createProductIllustration('თანამედროვე ავეჯი', '#0D9488', '#F0FDFA', 'chair') },
  { label: 'სპორტი / ველოსიპედი', url: createProductIllustration('სპორტი და აქტიური დასვენება', '#2563EB', '#EFF6FF', 'bike') },
  { label: 'მუსიკა / ჰობი', url: createProductIllustration('მუსიკალური ინსტრუმენტი', '#7C3AED', '#F5F3FF', 'music') },
  { label: 'საყოფაცხოვრებო ნივთი', url: createProductIllustration('სახლი და სამზარეულო', '#EA580C', '#FFF7ED', 'coffee') }
];

// ============================================================================
// INITIAL DEMO USERS & REALISTIC GEORGIAN MARKETPLACE LISTINGS
// ============================================================================
const INITIAL_USERS = [
  {
    id: 'user-giorgi',
    name: 'გიორგი მაისურაძე',
    email: 'giorgi@gacvla.ge',
    city: 'თბილისი',
    district: 'საბურთალო',
    bio: 'ტექნიკის მოყვარული. ვყიდი და ვცვლი მხოლოდ მოვლილ, ორიგინალ ნივთებს.',
    joinedDate: '2024-03-14',
    rating: 4.9,
    reviewsCount: 24,
    completedDeals: 19,
    role: 'admin',
    status: 'active',
    avatarColor: '#0F2537'
  },
  {
    id: 'user-nino',
    name: 'ნინო კვარაცხელია',
    email: 'nino@gacvla.ge',
    city: 'თბილისი',
    district: 'ვაკე',
    bio: 'სახლის დეკორი, წიგნები და საბავშვო ნივთები. მიყვარს ნივთებისთვის მეორე სიცოცხლის მიცემა.',
    joinedDate: '2024-06-02',
    rating: 5.0,
    reviewsCount: 16,
    completedDeals: 14,
    role: 'user',
    status: 'active',
    avatarColor: '#F97316'
  },
  {
    id: 'user-davit',
    name: 'დავით ბერიძე',
    email: 'davit@gacvla.ge',
    city: 'ბათუმი',
    district: '',
    bio: 'ველოსპორტი, მუსიკა და ხელსაწყოები ბათუმში.',
    joinedDate: '2024-08-19',
    rating: 4.8,
    reviewsCount: 11,
    completedDeals: 9,
    role: 'user',
    status: 'active',
    avatarColor: '#0D9488'
  }
];

const INITIAL_LISTINGS = [
  {
    id: 'lst-101',
    title: 'iPhone 14 Pro 256GB Deep Purple — იდეალურ მდგომარეობაში',
    description: 'იყიდება iPhone 14 Pro 256GB. ელემენტი 89%, არასდროს ყოფილა გახსნილი ან შეკეთებული. მოყვება ორიგინალი ყუთი, კაბელი და 2 ქეისი. შემოწმება შესაძლებელია ნებისმიერ სერვისცენტრში.',
    type: 'sale',
    price: 1450,
    exchangeWant: '',
    exchangeCashDiff: '',
    budget: null,
    categoryId: 'phones',
    subcategory: 'სმარტფონები',
    city: 'თბილისი',
    district: 'საბურთალო',
    condition: 'like_new',
    images: [
      createProductIllustration('iPhone 14 Pro 256GB', '#0F2537', '#F1F5F9', 'phone'),
      createProductIllustration('ორიგინალი ყუთი და კაბელი', '#F97316', '#FFF7ED', 'phone')
    ],
    sellerId: 'user-giorgi',
    sellerName: 'გიორგი მაისურაძე',
    sellerRating: 4.9,
    createdAt: '2026-11-28T18:30:00Z',
    views: 342,
    status: 'active'
  },
  {
    id: 'lst-102',
    title: 'MacBook Air M2 13.6" 8GB/256GB Midnight',
    description: 'იყიდება MacBook Air M2 ჩიპით. გამოყენებულია მხოლოდ საოფისე სამუშაოსთვის. ციკლების რაოდენობა 64, ელემენტი 96%. მოყვება ორიგინალი MagSafe დამტენი.',
    type: 'sale',
    price: 1800,
    exchangeWant: '',
    exchangeCashDiff: '',
    budget: null,
    categoryId: 'computers',
    subcategory: 'ლეპტოპები',
    city: 'თბილისი',
    district: 'ვაკე',
    condition: 'like_new',
    images: [
      createProductIllustration('MacBook Air M2 13.6"', '#0F2537', '#EFF6FF', 'laptop')
    ],
    sellerId: 'user-nino',
    sellerName: 'ნინო კვარაცხელია',
    sellerRating: 5.0,
    createdAt: '2026-11-28T15:10:00Z',
    views: 418,
    status: 'active'
  },
  {
    id: 'lst-103',
    title: 'ვცვლი PlayStation 5 Disc Edition-ს iPad Pro-ში ან Nintendo Switch OLED-ში',
    description: 'მაქვს იდეალურ მდგომარეობაში მყოფი PS5 (დისკიანი ვერსია), ორი DualSense ჯოისტიკით და 3 თამაშით (FIFA 25, Spider-Man 2, God of War). ვცვლი iPad Pro M1/M2-ში ან Nintendo Switch OLED-ში თქვენი მხრიდან თანხის დამატებით.',
    type: 'exchange',
    price: null,
    exchangeWant: 'iPad Pro M1/M2 ან Nintendo Switch OLED',
    exchangeCashDiff: 'შესაძლებელია თანხის დამატება ორივე მხრიდან',
    budget: null,
    categoryId: 'electronics',
    subcategory: 'სათამაშო კონსოლები',
    city: 'თბილისი',
    district: 'ვერა',
    condition: 'like_new',
    images: [
      createProductIllustration('PlayStation 5 + 2 ჯოისტიკი', '#F97316', '#FFF7ED', 'laptop')
    ],
    sellerId: 'user-giorgi',
    sellerName: 'გიორგი მაისურაძე',
    sellerRating: 4.9,
    createdAt: '2026-11-28T12:45:00Z',
    views: 289,
    status: 'active'
  },
  {
    id: 'lst-104',
    title: 'IKEA Markus ერგონომიული საოფისე სკამი',
    description: 'იყიდება IKEA-ს ორიგინალი საოფისე სკამი Markus. ძალიან კომფორტულია ხანგრძლივი მუშაობისთვის. მექანიზმები მუშაობს გამართულად, ნაჭერი სუფთაა.',
    type: 'sale',
    price: 180,
    exchangeWant: '',
    exchangeCashDiff: '',
    budget: null,
    categoryId: 'furniture',
    subcategory: 'საოფისე ავეჯი',
    city: 'თბილისი',
    district: 'დიდი დიღომი',
    condition: 'good',
    images: [
      createProductIllustration('IKEA Markus საოფისე სკამი', '#0F2537', '#F8FAFC', 'chair')
    ],
    sellerId: 'user-giorgi',
    sellerName: 'გიორგი მაისურაძე',
    sellerRating: 4.9,
    createdAt: '2026-11-27T20:15:00Z',
    views: 195,
    status: 'active'
  },
  {
    id: 'lst-105',
    title: 'Samsung 27" IPS Full HD 75Hz მონიტორი',
    description: 'თხელი ჩარჩოებით Samsung-ის მონიტორი, იდეალურია სამუშაოდ და ფილმებისთვის. არ აქვს მკვდარი პიქსელები. მოყვება HDMI კაბელი და კვების ბლოკი.',
    type: 'sale',
    price: 350,
    exchangeWant: '',
    exchangeCashDiff: '',
    budget: null,
    categoryId: 'electronics',
    subcategory: 'მონიტორები',
    city: 'თბილისი',
    district: 'გლდანი',
    condition: 'like_new',
    images: [
      createProductIllustration('Samsung 27" IPS მონიტორი', '#0F2537', '#F1F5F9', 'laptop')
    ],
    sellerId: 'user-davit',
    sellerName: 'დავით ბერიძე',
    sellerRating: 4.8,
    createdAt: '2026-11-27T17:00:00Z',
    views: 164,
    status: 'active'
  },
  {
    id: 'lst-106',
    title: 'სამთო ველოსიპედი Trek Marlin 5 (29" საბურავებით)',
    description: 'ალუმინის ჩარჩოთი, Shimano-ს გადამრთველებით და ჰიდრავლიკური დისკური მუხრუჭებით. გავლილი აქვს სრული ტექნიკური სერვისი.',
    type: 'sale',
    price: 500,
    exchangeWant: '',
    exchangeCashDiff: '',
    budget: null,
    categoryId: 'sports',
    subcategory: 'ველოსიპედები და სკუტერები',
    city: 'ბათუმი',
    district: '',
    condition: 'good',
    images: [
      createProductIllustration('Trek Marlin 5 სამთო ველოსიპედი', '#2563EB', '#EFF6FF', 'bike')
    ],
    sellerId: 'user-davit',
    sellerName: 'დავით ბერიძე',
    sellerRating: 4.8,
    createdAt: '2026-11-27T11:20:00Z',
    views: 271,
    status: 'active'
  },
  {
    id: 'lst-107',
    title: 'DeLonghi ესპრესოს ყავის აპარატი',
    description: 'მუშაობს იდეალურად, ამზადებს შესანიშნავ ესპრესოს და კაპუჩინოს. გაწმენდილია ნადებისგან.',
    type: 'sale',
    price: 120,
    exchangeWant: '',
    exchangeCashDiff: '',
    budget: null,
    categoryId: 'home-garden',
    subcategory: 'სამზარეულოს ნივთები',
    city: 'თბილისი',
    district: 'ისანი',
    condition: 'good',
    images: [
      createProductIllustration('DeLonghi ყავის აპარატი', '#EA580C', '#FFF7ED', 'coffee')
    ],
    sellerId: 'user-nino',
    sellerName: 'ნინო კვარაცხელია',
    sellerRating: 5.0,
    createdAt: '2026-11-26T19:40:00Z',
    views: 215,
    status: 'active'
  },
  {
    id: 'lst-108',
    title: 'ვაჩუქებ საბავშვო ეტლს (0-3 წლამდე) — სრულიად უფასოდ',
    description: 'ვაჩუქებ კარგ მდგომარეობაში მყოფ საბავშვო ეტლს ოჯახს, ვისაც ნამდვილად სჭირდება. იკეცება მარტივად, მოყვება საწვიმარი. გატანა შესაძლებელია ვაკიდან.',
    type: 'free',
    price: 0,
    exchangeWant: '',
    exchangeCashDiff: '',
    budget: null,
    categoryId: 'kids',
    subcategory: 'საბავშვო ეტლები',
    city: 'თბილისი',
    district: 'ვაკე',
    condition: 'good',
    images: [
      createProductIllustration('საბავშვო ეტლი (უფასოდ)', '#059669', '#ECFDF5', 'bike')
    ],
    sellerId: 'user-nino',
    sellerName: 'ნინო კვარაცხელია',
    sellerRating: 5.0,
    createdAt: '2026-11-26T14:10:00Z',
    views: 512,
    status: 'active'
  },
  {
    id: 'lst-109',
    title: 'ვცვლი აკუსტიკურ გიტარას Yamaha F310 ელექტრო გიტარაში ან სინთეზატორში',
    description: 'მაქვს ორიგინალი Yamaha F310 აკუსტიკური გიტარა ჩიხოლთან და ტუნერთან ერთად. ვცვლი დამწყები დონის ელექტრო გიტარაში ან MIDI კლავიატურაში.',
    type: 'exchange',
    price: null,
    exchangeWant: 'ელექტრო გიტარა ან MIDI კლავიატურა / სინთეზატორი',
    exchangeCashDiff: 'შემიძლია დავამატო 100-150 ₾',
    budget: null,
    categoryId: 'music',
    subcategory: 'გიტარები',
    city: 'ქუთაისი',
    district: '',
    condition: 'like_new',
    images: [
      createProductIllustration('Yamaha F310 აკუსტიკური გიტარა', '#F97316', '#FFF7ED', 'music')
    ],
    sellerId: 'user-davit',
    sellerName: 'დავით ბერიძე',
    sellerRating: 4.8,
    createdAt: '2026-11-26T10:05:00Z',
    views: 143,
    status: 'active'
  },
  {
    id: 'lst-110',
    title: 'ვეძებ Kindle Paperwhite ელექტრონულ წიგნს (მე-10 ან მე-11 თაობა)',
    description: 'ვეძებ კარგ მდგომარეობაში მყოფ Amazon Kindle Paperwhite-ს განათებით. სასურველია ქეისთან ერთად. განვიხილავ შემოთავაზებებს თბილისში.',
    type: 'wanted',
    price: null,
    exchangeWant: '',
    exchangeCashDiff: '',
    budget: 280,
    categoryId: 'books',
    subcategory: 'უცხოენოვანი წიგნები',
    city: 'თბილისი',
    district: 'საბურთალო',
    condition: 'like_new',
    images: [
      createProductIllustration('ვეძებ: Kindle Paperwhite', '#4F46E5', '#EEF2FF', 'laptop')
    ],
    sellerId: 'user-giorgi',
    sellerName: 'გიორგი მაისურაძე',
    sellerRating: 4.9,
    createdAt: '2026-11-25T21:00:00Z',
    views: 98,
    status: 'active'
  },
  {
    id: 'lst-111',
    title: 'ვაჩუქებ მხატვრული და ბიზნეს წიგნების კოლექციას (15 წიგნი)',
    description: 'ბიბლიოთეკის განახლების გამო უფასოდ გავცემ 15 წიგნს ქართულ და ინგლისურ ენებზე. ყველა წიგნი მოვლილია.',
    type: 'free',
    price: 0,
    exchangeWant: '',
    exchangeCashDiff: '',
    budget: null,
    categoryId: 'books',
    subcategory: 'მხატვრული ლიტერატურა',
    city: 'თბილისი',
    district: 'ჩუღურეთი',
    condition: 'good',
    images: [
      createProductIllustration('15 წიგნის კოლექცია (უფასოდ)', '#059669', '#ECFDF5', 'music')
    ],
    sellerId: 'user-nino',
    sellerName: 'ნინო კვარაცხელია',
    sellerRating: 5.0,
    createdAt: '2026-11-25T16:30:00Z',
    views: 310,
    status: 'active'
  },
  {
    id: 'lst-112',
    title: 'Bosch აკუმულატორული ბურღი-სახრახნისი GSR 18V',
    description: 'პროფესიონალური Bosch-ის დრელი 2 ელემენტით, დამტენით და ორიგინალი ქეისით. მუშაობს უპრობლემოდ.',
    type: 'sale',
    price: 290,
    exchangeWant: '',
    exchangeCashDiff: '',
    budget: null,
    categoryId: 'tools',
    subcategory: 'ელექტრო ხელსაწყოები',
    city: 'რუსთავი',
    district: '',
    condition: 'good',
    images: [
      createProductIllustration('Bosch GSR 18V ბურღი', '#0F2537', '#F1F5F9', 'laptop')
    ],
    sellerId: 'user-davit',
    sellerName: 'დავით ბერიძე',
    sellerRating: 4.8,
    createdAt: '2026-11-25T09:15:00Z',
    views: 132,
    status: 'active'
  }
];

const INITIAL_CONVERSATIONS = [
  {
    id: 'conv-1',
    listingId: 'lst-103',
    listingTitle: 'ვცვლი PlayStation 5 Disc Edition-ს iPad Pro-ში',
    listingType: 'exchange',
    participants: ['user-giorgi', 'user-nino'],
    participantNames: {
      'user-giorgi': 'გიორგი მაისურაძე',
      'user-nino': 'ნინო კვარაცხელია'
    },
    unreadBy: ['user-giorgi'],
    updatedAt: '2026-11-28T19:05:00Z',
    messages: [
      {
        id: 'm-1',
        senderId: 'user-nino',
        senderName: 'ნინო კვარაცხელია',
        text: 'გამარჯობა გიორგი! მაქვს iPad Pro 11" M1 128GB იდეალურ მდგომარეობაში Apple Pencil-თან ერთად. ხომ არ დაგაინტერესებს გაცვლა?',
        timestamp: '2026-11-28T19:05:00Z',
        proposal: {
          offeredItemTitle: 'iPad Pro 11" M1 + Apple Pencil 2',
          cashDifference: 150,
          cashDirection: 'მე დავამატებ 150 ₾-ს',
          status: 'pending'
        }
      }
    ]
  }
];

const INITIAL_NOTIFICATIONS = [
  {
    id: 'notif-1',
    userId: 'user-giorgi',
    type: 'exchange',
    title: 'ახალი გაცვლის შეთავაზება!',
    body: 'ნინო კვარაცხელიამ შემოგთავაზათ გაცვლა განცხადებაზე: PlayStation 5 Disc Edition',
    read: false,
    createdAt: '2026-11-28T19:05:00Z',
    targetPage: 'messages'
  },
  {
    id: 'notif-2',
    userId: 'user-giorgi',
    type: 'system',
    title: 'კეთილი იყოს თქვენი მობრძანება!',
    body: 'გაცვლა ⇄ გამოცვლა-ზე ყველა განცხადების გამოქვეყნება 100%-ით უფასოა.',
    read: true,
    createdAt: '2026-11-27T10:00:00Z',
    targetPage: 'home'
  }
];

// ============================================================================
// HELPER FORMATTERS
// ============================================================================
const formatRelativeTime = (isoString) => {
  if (!isoString) return 'ახლახანს';
  const diffMs = Date.now() - new Date(isoString).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'ახლახანს';
  if (mins < 60) return `${mins} წუთის წინ`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} საათის წინ`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'გუშინ';
  if (days < 7) return `${days} დღის წინ`;
  return new Date(isoString).toLocaleDateString('ka-GE');
};

const formatPriceDisplay = (listing) => {
  if (!listing) return '';
  if (listing.type === 'free') return 'უფასო';
  if (listing.type === 'exchange') return 'გაცვლა ⇄';
  if (listing.type === 'wanted') {
    return listing.budget ? `ბიუჯეტი: ${listing.budget.toLocaleString()} ₾` : 'ვეძებ';
  }
  return listing.price ? `${Number(listing.price).toLocaleString()} ₾` : 'შეთანხმებით';
};

// ============================================================================
// CUSTOM SVG BRAND LOGO COMPONENT
// ============================================================================
const BrandLogo = ({ onClick, compact = false }) => (
  <button
    onClick={onClick}
    className="flex items-center gap-2.5 text-left group focus:outline-none"
    aria-label="გაცვლა გამოცვლა მთავარი"
  >
    <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-[#0F2537] text-white shadow-sm group-hover:bg-[#16324F] transition-colors shrink-0">
      <svg width="24" height="24" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M5 10H22M22 10L17.5 5.5M22 10L17.5 14.5"
          stroke="#F97316"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M23 18H6M6 18L10.5 13.5M6 18L10.5 22.5"
          stroke="#FFFFFF"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
    {!compact && (
      <div className="flex flex-col leading-none">
        <span className="text-[17px] sm:text-[19px] font-extrabold tracking-tight text-[#0F2537] flex items-center gap-1">
          გაცვლა <span className="text-[#F97316] font-black">⇄</span> გამოცვლა
        </span>
        <span className="text-[10px] font-medium text-slate-500 tracking-wide mt-0.5 hidden sm:inline">
          ყველაფერი უფასოდ • საქართველო
        </span>
      </div>
    )}
  </button>
);

// ============================================================================
// LISTING CARD COMPONENT (VINTED + KLEINANZEIGEN INSPIRED)
// ============================================================================
const ListingCard = ({ listing, isFavorite, onToggleFavorite, onSelect }) => {
  const typeMeta = LISTING_TYPES[listing.type] || LISTING_TYPES.sale;
  const isSold = listing.status === 'sold';

  return (
    <div
      onClick={() => onSelect(listing)}
      className="group bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs hover:shadow-md hover:border-slate-300 transition-all duration-200 cursor-pointer flex flex-col justify-between"
    >
      <div>
        {/* Image Wrapper */}
        <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
          <img
            src={listing.images?.[0] || PRESET_GALLERY_IMAGES[0].url}
            alt={listing.title}
            loading="lazy"
            className={`w-full h-full object-cover group-hover:scale-103 transition-transform duration-300 ${
              isSold ? 'grayscale opacity-70' : ''
            }`}
          />

          {/* Listing Type Badge */}
          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
            <span
              className={`px-2.5 py-1 rounded-lg text-xs font-bold shadow-xs tracking-wide ${typeMeta.pillClass}`}
            >
              {typeMeta.label}
            </span>
            {isSold && (
              <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-800 text-white">
                დასრულებულია
              </span>
            )}
          </div>

          {/* Favorite Button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(listing.id);
            }}
            aria-label="ფავორიტებში დამატება"
            className={`absolute top-2.5 right-2.5 w-9 h-9 rounded-full flex items-center justify-center shadow-sm transition-all ${
              isFavorite
                ? 'bg-rose-500 text-white scale-105'
                : 'bg-white/90 text-slate-700 hover:bg-white hover:text-rose-500'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
          </button>

          {/* Image Count Indicator */}
          {listing.images && listing.images.length > 1 && (
            <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-slate-900/70 text-white text-[11px] font-medium flex items-center gap-1">
              <Camera className="w-3 h-3" />
              {listing.images.length}
            </div>
          )}
        </div>

        {/* Card Body */}
        <div className="p-3.5">
          {/* Price / Exchange Primary Highlight */}
          <div className="flex items-baseline justify-between gap-2 mb-1">
            <span
              className={`text-lg font-extrabold tracking-tight ${
                listing.type === 'free'
                  ? 'text-emerald-600'
                  : listing.type === 'exchange'
                  ? 'text-[#F97316]'
                  : listing.type === 'wanted'
                  ? 'text-indigo-600'
                  : 'text-[#0F2537]'
              }`}
            >
              {formatPriceDisplay(listing)}
            </span>
          </div>

          {/* Title */}
          <h3 className="text-[14px] font-semibold text-slate-800 line-clamp-2 leading-snug group-hover:text-[#F97316] transition-colors min-h-[38px]">
            {listing.title}
          </h3>

          {/* Exchange Target Hint */}
          {listing.type === 'exchange' && listing.exchangeWant && (
            <p className="mt-1.5 text-xs text-orange-700 bg-orange-50 px-2 py-1 rounded-md line-clamp-1 font-medium">
              ⇄ სურს: {listing.exchangeWant}
            </p>
          )}
        </div>
      </div>

      {/* Footer Meta */}
      <div className="px-3.5 pb-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
        <span className="flex items-center gap-1 truncate max-w-[60%]">
          <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
          <span className="truncate">
            {listing.city}
            {listing.district ? `, ${listing.district}` : ''}
          </span>
        </span>
        <span className="shrink-0">{formatRelativeTime(listing.createdAt)}</span>
      </div>
    </div>
  );
};

// ============================================================================
// MAIN APPLICATION COMPONENT
// ============================================================================
export default function App() {
  // Navigation & View State
  const [activePage, setActivePage] = useState('home'); // home | search | details | create | messages | profile | admin | docs
  const [selectedListingId, setSelectedListingId] = useState(null);
  const [editingListingId, setEditingListingId] = useState(null);

  // Firebase Auth User State
  const [fbUser, setFbUser] = useState(null);

  // Core Marketplace Data State
  const [users, setUsers] = useState(INITIAL_USERS);
  const [currentUser, setCurrentUser] = useState(null);
  const [listings, setListings] = useState(INITIAL_LISTINGS);
  const [favorites, setFavorites] = useState(['lst-102', 'lst-108']);
  const [recentlyViewed, setRecentlyViewed] = useState(['lst-101', 'lst-103', 'lst-106']);
  const [conversations, setConversations] = useState(INITIAL_CONVERSATIONS);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [reports, setReports] = useState([
    {
      id: 'rep-1',
      listingId: 'lst-112',
      listingTitle: 'Bosch აკუმულატორული ბურღი-სახრახნისი GSR 18V',
      reason: 'გთხოვთ გადაამოწმოთ ტექნიკური მახასიათებლები',
      reporterName: 'გიორგი მაისურაძე',
      status: 'pending',
      createdAt: '2026-11-28T10:15:00Z'
    }
  ]);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedSubcategory, setSelectedSubcategory] = useState('all');
  const [selectedCity, setSelectedCity] = useState('all');
  const [selectedDistrict, setSelectedDistrict] = useState('all');
  const [selectedTypes, setSelectedTypes] = useState([]); // ['sale', 'exchange', 'free', 'wanted']
  const [priceMin, setPriceMin] = useState('');
  const [priceMax, setPriceMax] = useState('');
  const [selectedCondition, setSelectedCondition] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // UI Modals & Toast Feedback
  const [toast, setToast] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login'); // login | register | reset
  const [notifOpen, setNotifOpen] = useState(false);
  const [reportModalListing, setReportModalListing] = useState(null);
  const [exchangeModalListing, setExchangeModalListing] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // ==========================================================================
  // FIREBASE AUTH & REAL-TIME FIRESTORE SYNC (FOLLOWING MANDATORY RULES)
  // ==========================================================================
  useEffect(() => {
    if (!auth) return;
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (e) {
        console.warn('Auth fallback active:', e);
      }
    };
    initAuth();
    const unsub = onAuthStateChanged(auth, (u) => setFbUser(u));
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!db || !fbUser) return;
    const listingsRef = collection(db, 'artifacts', appId, 'public', 'data', 'listings');
    const unsub = onSnapshot(
      listingsRef,
      (snapshot) => {
        if (!snapshot.empty) {
          const remoteListings = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
          // Merge remote listings with initial seed listings
          setListings((prev) => {
            const map = new Map(INITIAL_LISTINGS.map((item) => [item.id, item]));
            remoteListings.forEach((item) => map.set(item.id, item));
            return Array.from(map.values()).sort(
              (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
            );
          });
        }
      },
      (err) => console.warn('Firestore snapshot notice:', err)
    );
    return () => unsub();
  }, [fbUser]);

  useEffect(() => {
    if (!supabase) return;

    let active = true;

    const syncProfile = async (authUser) => {
      if (!authUser) {
        if (active) setCurrentUser(null);
        return;
      }

      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', authUser.id)
          .single();
        if (error) throw error;

        const profile = toMarketplaceUser(data);
        if (active) {
          setCurrentUser(profile);
          setUsers((previous) => [profile, ...previous.filter((user) => user.id !== profile.id)]);
        }
      } catch (error) {
        console.error('Could not load the signed-in user profile:', error);
        if (active) setCurrentUser(null);
      }
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setAuthMode('update');
        setAuthModalOpen(true);
      }
      window.setTimeout(() => void syncProfile(session?.user || null), 0);
    });

    void supabase.auth.getSession().then(({ data, error }) => {
      if (error) throw error;
      return syncProfile(data.session?.user || null);
    }).catch((error) => {
      console.error('Could not restore the sign-in session:', error);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // ==========================================================================
  // COMPUTED FILTERED & SORTED LISTINGS
  // ==========================================================================
  const filteredListings = useMemo(() => {
    return listings
      .filter((item) => {
        if (item.status === 'deleted') return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchTitle = item.title.toLowerCase().includes(q);
          const matchDesc = item.description.toLowerCase().includes(q);
          const matchExchange = (item.exchangeWant || '').toLowerCase().includes(q);
          if (!matchTitle && !matchDesc && !matchExchange) return false;
        }
        if (selectedCategory !== 'all' && item.categoryId !== selectedCategory) return false;
        if (selectedSubcategory !== 'all' && item.subcategory !== selectedSubcategory) return false;
        if (selectedCity !== 'all' && item.city !== selectedCity) return false;
        if (selectedDistrict !== 'all' && item.district !== selectedDistrict) return false;
        if (selectedTypes.length > 0 && !selectedTypes.includes(item.type)) return false;
        if (selectedCondition !== 'all' && item.condition !== selectedCondition) return false;

        if (priceMin !== '' && !isNaN(Number(priceMin))) {
          const p = item.type === 'free' ? 0 : item.price ?? item.budget ?? 0;
          if (p < Number(priceMin)) return false;
        }
        if (priceMax !== '' && !isNaN(Number(priceMax))) {
          const p = item.type === 'free' ? 0 : item.price ?? item.budget ?? 0;
          if (p > Number(priceMax)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') return new Date(b.createdAt) - new Date(a.createdAt);
        if (sortBy === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
        if (sortBy === 'popular') return (b.views || 0) - (a.views || 0);
        if (sortBy === 'price_asc') {
          const pa = a.type === 'free' ? 0 : a.price ?? 999999;
          const pb = b.type === 'free' ? 0 : b.price ?? 999999;
          return pa - pb;
        }
        if (sortBy === 'price_desc') {
          const pa = a.type === 'free' ? 0 : a.price ?? 0;
          const pb = b.type === 'free' ? 0 : b.price ?? 0;
          return pb - pa;
        }
        return 0;
      });
  }, [
    listings,
    searchQuery,
    selectedCategory,
    selectedSubcategory,
    selectedCity,
    selectedDistrict,
    selectedTypes,
    priceMin,
    priceMax,
    selectedCondition,
    sortBy
  ]);

  const activeListings = useMemo(
    () => listings.filter((l) => l.status === 'active'),
    [listings]
  );

  // ==========================================================================
  // CORE ACTIONS (VIEW, FAVORITE, CREATE, UPDATE, MESSAGE, REPORT)
  // ==========================================================================
  const openListingDetails = (listing) => {
    setSelectedListingId(listing.id);
    setListings((prev) =>
      prev.map((item) =>
        item.id === listing.id ? { ...item, views: (item.views || 0) + 1 } : item
      )
    );
    setRecentlyViewed((prev) => [listing.id, ...prev.filter((id) => id !== listing.id)].slice(0, 8));
    setActivePage('details');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleFavorite = (listingId) => {
    if (!currentUser) {
      setAuthModalOpen(true);
      showToast('ფავორიტებში დასამატებლად გაიარეთ ავტორიზაცია', 'info');
      return;
    }
    setFavorites((prev) => {
      const exists = prev.includes(listingId);
      if (exists) {
        showToast('ამოიშალა ფავორიტებიდან', 'info');
        return prev.filter((id) => id !== listingId);
      } else {
        showToast('დაემატა ფავორიტებში ❤️');
        return [listingId, ...prev];
      }
    });
  };

  const handleSaveListing = async (listingData) => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }
    if (editingListingId) {
      setListings((prev) =>
        prev.map((item) =>
          item.id === editingListingId ? { ...item, ...listingData } : item
        )
      );
      if (db && fbUser) {
        try {
          await updateDoc(
            doc(db, 'artifacts', appId, 'public', 'data', 'listings', editingListingId),
            listingData
          );
        } catch (e) {
          console.warn(e);
        }
      }
      setEditingListingId(null);
      showToast('განცხადება წარმატებით განახლდა!');
      setActivePage('profile');
    } else {
      const newId = `lst-${Date.now()}`;
      const newListing = {
        ...listingData,
        id: newId,
        sellerId: currentUser.id,
        sellerName: currentUser.name,
        sellerRating: currentUser.rating || 5.0,
        createdAt: new Date().toISOString(),
        views: 1,
        status: 'active'
      };
      setListings((prev) => [newListing, ...prev]);
      if (db && fbUser) {
        try {
          await setDoc(
            doc(db, 'artifacts', appId, 'public', 'data', 'listings', newId),
            newListing
          );
        } catch (e) {
          console.warn(e);
        }
      }
      showToast('თქვენი განცხადება გამოქვეყნდა სრულიად უფასოდ!');
      setSelectedListingId(newId);
      setActivePage('details');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startConversationAndSend = (listing, messageText, proposal = null) => {
    if (!currentUser) {
      setAuthModalOpen(true);
      showToast('შეტყობინების გასაგზავნად გაიარეთ ავტორიზაცია', 'info');
      return;
    }
    if (listing.sellerId === currentUser.id) {
      showToast('ეს თქვენი საკუთარი განცხადებაა', 'info');
      return;
    }

    const existingConv = conversations.find(
      (c) =>
        c.listingId === listing.id &&
        c.participants.includes(currentUser.id) &&
        c.participants.includes(listing.sellerId)
    );

    const newMsg = {
      id: `msg-${Date.now()}`,
      senderId: currentUser.id,
      senderName: currentUser.name,
      text: messageText,
      timestamp: new Date().toISOString(),
      proposal
    };

    if (existingConv) {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === existingConv.id
            ? {
                ...c,
                messages: [...c.messages, newMsg],
                updatedAt: newMsg.timestamp,
                unreadBy: [listing.sellerId]
              }
            : c
        )
      );
    } else {
      const newConv = {
        id: `conv-${Date.now()}`,
        listingId: listing.id,
        listingTitle: listing.title,
        listingType: listing.type,
        participants: [currentUser.id, listing.sellerId],
        participantNames: {
          [currentUser.id]: currentUser.name,
          [listing.sellerId]: listing.sellerName
        },
        unreadBy: [listing.sellerId],
        updatedAt: newMsg.timestamp,
        messages: [newMsg]
      };
      setConversations((prev) => [newConv, ...prev]);
    }

    // Create notification for recipient
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        userId: listing.sellerId,
        type: proposal ? 'exchange' : 'message',
        title: proposal ? 'ახალი გაცვლის შეთავაზება!' : 'ახალი შეტყობინება',
        body: `${currentUser.name}: ${messageText.slice(0, 60)}...`,
        read: false,
        createdAt: new Date().toISOString(),
        targetPage: 'messages'
      },
      ...prev
    ]);

    showToast(proposal ? 'გაცვლის შეთავაზება გაიგზავნა!' : 'შეტყობინება გაიგზავნა!');
    setActivePage('messages');
  };

  const unreadMessagesCount = useMemo(() => {
    if (!currentUser) return 0;
    return conversations.filter((c) => c.unreadBy?.includes(currentUser.id)).length;
  }, [conversations, currentUser]);

  const unreadNotificationsCount = useMemo(() => {
    if (!currentUser) return 0;
    return notifications.filter((n) => n.userId === currentUser.id && !n.read).length;
  }, [notifications, currentUser]);

  const resetAllFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedSubcategory('all');
    setSelectedCity('all');
    setSelectedDistrict('all');
    setSelectedTypes([]);
    setPriceMin('');
    setPriceMax('');
    setSelectedCondition('all');
    setSortBy('newest');
  };

  // ==========================================================================
  // HEADER COMPONENT (DESKTOP + MOBILE)
  // ==========================================================================
  const renderHeader = () => (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90">
      {/* Top Info Strip */}
      <div className="bg-[#0F2537] text-white text-[11px] sm:text-xs py-1.5 px-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="font-semibold text-orange-400 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> ყველაფერი უფასოდ — 0 ₾ საკომისიო
            </span>
            <span className="hidden md:inline text-slate-300">
              იყიდე, გაცვალე ან აჩუქე ნივთები მთელ საქართველოში
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setActivePage('docs')}
              className="text-slate-300 hover:text-white transition-colors flex items-center gap-1"
            >
              <Database className="w-3 h-3" />
              <span>SQL & არქიტექტურა</span>
            </button>
            {currentUser?.role === 'admin' && (
              <button
                onClick={() => setActivePage('admin')}
                className="bg-orange-500/20 text-orange-300 hover:bg-orange-500/30 px-2 py-0.5 rounded font-semibold flex items-center gap-1"
              >
                <Shield className="w-3 h-3" /> ადმინ პანელი
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Navigation Row */}
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        <BrandLogo
          onClick={() => {
            setActivePage('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />

        {/* Quick Search Bar (Desktop & Tablet) */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setActivePage('search');
          }}
          className="hidden md:flex flex-1 max-w-xl items-center bg-slate-100 hover:bg-slate-200/70 focus-within:bg-white focus-within:ring-2 focus-within:ring-[#0F2537] rounded-xl px-3 py-2 transition-all border border-transparent focus-within:border-[#0F2537]"
        >
          <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="რას ეძებ? (მაგ: iPhone 14, ველოსიპედი, სკამი...)"
            className="bg-transparent w-full text-sm text-slate-800 placeholder-slate-400 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-slate-400 hover:text-slate-600 p-0.5"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <div className="h-4 w-[1px] bg-slate-300 mx-2" />
          <select
            value={selectedCity}
            onChange={(e) => {
              setSelectedCity(e.target.value);
              setSelectedDistrict('all');
            }}
            aria-label="ქალაქის არჩევა"
            className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer pr-1"
          >
            <option value="all">მთელი საქართველო</option>
            {CITIES.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </form>

        {/* Action Icons & Buttons */}
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          {/* Favorites */}
          <button
            onClick={() => setActivePage('profile')}
            title="ფავორიტები"
            className="relative p-2.5 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-[#0F2537] transition-colors"
          >
            <Heart className="w-5 h-5" />
            {favorites.length > 0 && (
              <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                {favorites.length}
              </span>
            )}
          </button>

          {/* Messages */}
          <button
            onClick={() => setActivePage('messages')}
            title="შეტყობინებები"
            className="relative p-2.5 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-[#0F2537] transition-colors hidden sm:flex"
          >
            <MessageCircle className="w-5 h-5" />
            {unreadMessagesCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#F97316] text-white text-[10px] font-bold flex items-center justify-center">
                {unreadMessagesCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown */}
          <div className="relative">
            <button
              onClick={() => setNotifOpen((prev) => !prev)}
              title="შეტყობინებები"
              className="relative p-2.5 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-[#0F2537] transition-colors"
            >
              <Bell className="w-5 h-5" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#F97316] text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadNotificationsCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-200 py-3 z-50">
                <div className="px-4 pb-2.5 border-b border-slate-100 flex items-center justify-between">
                  <span className="font-bold text-sm text-slate-800">შეტყობინებები</span>
                  <button
                    onClick={() => {
                      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
                    }}
                    className="text-xs text-[#F97316] hover:underline font-medium"
                  >
                    ყველას წაკითხულად მონიშვნა
                  </button>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                  {notifications.filter((n) => !currentUser || n.userId === currentUser.id).length ===
                  0 ? (
                    <p className="p-4 text-xs text-slate-500 text-center">
                      ახალი შეტყობინებები არ არის
                    </p>
                  ) : (
                    notifications
                      .filter((n) => !currentUser || n.userId === currentUser.id)
                      .map((notif) => (
                        <div
                          key={notif.id}
                          onClick={() => {
                            setNotifications((prev) =>
                              prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n))
                            );
                            setNotifOpen(false);
                            if (notif.targetPage) setActivePage(notif.targetPage);
                          }}
                          className={`p-3.5 hover:bg-slate-50 cursor-pointer transition-colors ${
                            !notif.read ? 'bg-orange-50/40' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-bold text-slate-800">{notif.title}</p>
                            <span className="text-[10px] text-slate-400 shrink-0">
                              {formatRelativeTime(notif.createdAt)}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 mt-1 leading-relaxed">{notif.body}</p>
                        </div>
                      ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Auth / User Profile */}
          {currentUser ? (
            <button
              onClick={() => setActivePage('profile')}
              className="hidden sm:flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl border border-slate-200 hover:border-slate-300 bg-slate-50 hover:bg-slate-100 transition-colors"
            >
              <div
                style={{ backgroundColor: currentUser.avatarColor || '#0F2537' }}
                className="w-7 h-7 rounded-lg text-white text-xs font-bold flex items-center justify-center"
              >
                {currentUser.name.charAt(0)}
              </div>
              <span className="text-xs font-semibold text-slate-800 max-w-[95px] truncate">
                {currentUser.name.split(' ')[0]}
              </span>
            </button>
          ) : (
            <button
              onClick={() => setAuthModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-[#0F2537] hover:bg-slate-50 transition-colors"
            >
              <LogIn className="w-4 h-4" />
              <span>შესვლა</span>
            </button>
          )}

          {/* Primary Orange CTA: განცხადების დამატება */}
          <button
            onClick={() => {
              if (!currentUser) {
                setAuthModalOpen(true);
                showToast('განცხადების დასამატებლად გაიარეთ ავტორიზაცია', 'info');
                return;
              }
              setEditingListingId(null);
              setActivePage('create');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-1.5 bg-[#F97316] hover:bg-[#EA580C] active:scale-[0.99] text-white font-bold text-xs sm:text-sm px-3.5 sm:px-4 py-2.5 rounded-xl shadow-sm transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span className="hidden sm:inline">განცხადების დამატება</span>
            <span className="sm:hidden">დამატება</span>
          </button>
        </div>
      </div>

      {/* Category Quick Strip (Desktop) */}
      <div className="hidden lg:block border-t border-slate-100 bg-slate-50/70">
        <div className="max-w-7xl mx-auto px-4 py-2 flex items-center justify-between gap-2 overflow-x-auto text-xs">
          <button
            onClick={() => {
              resetAllFilters();
              setActivePage('search');
            }}
            className="font-bold text-[#0F2537] hover:text-[#F97316] flex items-center gap-1.5 shrink-0 py-1 px-2 rounded-lg hover:bg-white transition-colors"
          >
            <Menu className="w-3.5 h-3.5" /> ყველა კატეგორია
          </button>
          {CATEGORIES.slice(0, 9).map((cat) => (
            <button
              key={cat.id}
              onClick={() => {
                setSelectedCategory(cat.id);
                setSelectedSubcategory('all');
                setActivePage('search');
              }}
              className="text-slate-600 hover:text-[#0F2537] font-medium whitespace-nowrap py-1 px-2 rounded-lg hover:bg-white transition-colors"
            >
              {cat.name}
            </button>
          ))}
          <button
            onClick={() => {
              resetAllFilters();
              setSelectedTypes(['exchange']);
              setActivePage('search');
            }}
            className="text-[#F97316] font-bold whitespace-nowrap py-1 px-2.5 rounded-lg bg-orange-50 hover:bg-orange-100 transition-colors"
          >
            ⇄ გაცვლა
          </button>
          <button
            onClick={() => {
              resetAllFilters();
              setSelectedTypes(['free']);
              setActivePage('search');
            }}
            className="text-emerald-700 font-bold whitespace-nowrap py-1 px-2.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 transition-colors"
          >
            🎁 უფასოდ
          </button>
        </div>
      </div>
    </header>
  );

  // ==========================================================================
  // 1. HOMEPAGE VIEW
  // ==========================================================================
  const renderHome = () => {
    const latestItems = activeListings.slice(0, 8);
    const exchangeItems = activeListings.filter((l) => l.type === 'exchange').slice(0, 4);
    const freeItems = activeListings.filter((l) => l.type === 'free').slice(0, 4);
    const popularItems = [...activeListings]
      .sort((a, b) => (b.views || 0) - (a.views || 0))
      .slice(0, 4);
    const recentHistoryItems = recentlyViewed
      .map((id) => activeListings.find((l) => l.id === id))
      .filter(Boolean)
      .slice(0, 4);

    return (
      <div className="space-y-12 pb-16">
        {/* HERO SECTION */}
        <section className="relative bg-[#0F2537] text-white overflow-hidden">
          <div
            className="absolute inset-0 opacity-10"
            style={{
              backgroundImage:
                'radial-gradient(circle at 20% 20%, #F97316 0%, transparent 45%), radial-gradient(circle at 85% 75%, #38BDF8 0%, transparent 45%)'
            }}
          />
          <div className="relative max-w-7xl mx-auto px-4 py-10 sm:py-16">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-orange-300 text-xs font-semibold mb-4">
                <span>🇬🇪 საქართველოს თანამედროვე P2P მარკეტპლეისი</span>
                <span>•</span>
                <span>100% უფასო განცხადებები</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
                იპოვე, გაყიდე, <span className="text-[#F97316]">გაცვალე.</span>
              </h1>
              <p className="mt-3 sm:mt-4 text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
                ნივთებს მეორე სიცოცხლე მიეცი. გაყიდე, გაცვალე ან აჩუქე მარტივად — ყოველგვარი
                ფასიანი ტარიფებისა და საკომისიოების გარეშე.
              </p>
            </div>

            {/* Integrated Hero Search Box */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setActivePage('search');
              }}
              className="mt-7 bg-white p-2.5 sm:p-3 rounded-2xl shadow-xl grid grid-cols-1 md:grid-cols-12 gap-2.5 text-slate-800"
            >
              <div className="md:col-span-5 flex items-center px-3 py-2.5 bg-slate-50 rounded-xl border border-slate-200/80">
                <Search className="w-5 h-5 text-slate-400 mr-2.5 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="რას ეძებთ? მაგ: MacBook, ველოსიპედი..."
                  className="w-full bg-transparent text-sm font-medium focus:outline-none"
                />
              </div>

              <div className="md:col-span-3 flex items-center px-3 py-2.5 bg-slate-50 rounded-xl border border-slate-200/80">
                <SlidersHorizontal className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
                <select
                  value={selectedCategory}
                  onChange={(e) => {
                    setSelectedCategory(e.target.value);
                    setSelectedSubcategory('all');
                  }}
                  aria-label="კატეგორია"
                  className="w-full bg-transparent text-sm font-medium text-slate-700 focus:outline-none cursor-pointer"
                >
                  <option value="all">ყველა კატეგორია (15)</option>
                  {CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2 flex items-center px-3 py-2.5 bg-slate-50 rounded-xl border border-slate-200/80">
                <MapPin className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
                <select
                  value={selectedCity}
                  onChange={(e) => {
                    setSelectedCity(e.target.value);
                    setSelectedDistrict('all');
                  }}
                  aria-label="ქალაქი"
                  className="w-full bg-transparent text-sm font-medium text-slate-700 focus:outline-none cursor-pointer"
                >
                  <option value="all">ყველა ქალაქი</option>
                  {CITIES.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2 flex gap-2">
                <button
                  type="submit"
                  className="w-full bg-[#F97316] hover:bg-[#EA580C] text-white font-bold text-sm py-3 px-4 rounded-xl transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                  <span>ძიება</span>
                </button>
              </div>
            </form>

            {/* Quick Type Filter Pills */}
            <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-400 mr-1">სწრაფი ფილტრი:</span>
              {Object.values(LISTING_TYPES).map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    resetAllFilters();
                    setSelectedTypes([t.id]);
                    setActivePage('search');
                  }}
                  className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors flex items-center gap-1.5"
                >
                  <span>{t.label}</span>
                  <span className="text-slate-300">
                    ({activeListings.filter((l) => l.type === t.id).length})
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 15 CATEGORIES GRID */}
        <section className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F2537]">
                კატეგორიები
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                აირჩიე სასურველი კატეგორია 15 მიმართულებიდან
              </p>
            </div>
            <button
              onClick={() => {
                resetAllFilters();
                setActivePage('search');
              }}
              className="text-xs sm:text-sm font-bold text-[#F97316] hover:text-[#EA580C] flex items-center gap-1"
            >
              ყველას ნახვა <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {CATEGORIES.map((cat) => {
              const IconComponent = cat.icon;
              const count = activeListings.filter((l) => l.categoryId === cat.id).length;
              return (
                <button
                  key={cat.id}
                  onClick={() => {
                    setSelectedCategory(cat.id);
                    setSelectedSubcategory('all');
                    setActivePage('search');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="group bg-white hover:bg-[#0F2537] border border-slate-200/80 hover:border-[#0F2537] rounded-2xl p-3.5 text-left transition-all duration-200 shadow-2xs hover:shadow-md flex items-center gap-3"
                >
                  <div className="w-10 h-10 rounded-xl bg-slate-100 group-hover:bg-white/15 text-[#0F2537] group-hover:text-[#F97316] flex items-center justify-center shrink-0 transition-colors">
                    <IconComponent className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-[13px] font-bold text-slate-800 group-hover:text-white truncate transition-colors">
                      {cat.name}
                    </p>
                    <p className="text-[11px] text-slate-400 group-hover:text-slate-300 mt-0.5">
                      {count} განცხადება
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* LATEST LISTINGS */}
        <section className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F2537]">
                ბოლო განცხადებები
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                ახლახანს დამატებული შეთავაზებები საქართველოდან
              </p>
            </div>
            <button
              onClick={() => {
                resetAllFilters();
                setActivePage('search');
              }}
              className="text-xs sm:text-sm font-bold text-[#0F2537] hover:text-[#F97316] flex items-center gap-1"
            >
              ყველა ({activeListings.length}) <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {latestItems.map((item) => (
              <ListingCard
                key={item.id}
                listing={item}
                isFavorite={favorites.includes(item.id)}
                onToggleFavorite={toggleFavorite}
                onSelect={openListingDetails}
              />
            ))}
          </div>
        </section>

        {/* EXCHANGE OFFERS SECTION */}
        <section className="max-w-7xl mx-auto px-4">
          <div className="bg-gradient-to-r from-orange-50 to-amber-50/70 border border-orange-200/70 rounded-3xl p-5 sm:p-7">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F97316] uppercase tracking-wider">
                  <ArrowLeftRight className="w-4 h-4" /> გაცვლის ზონა
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F2537] mt-1">
                  გაცვლის შეთავაზებები
                </h2>
              </div>
              <button
                onClick={() => {
                  resetAllFilters();
                  setSelectedTypes(['exchange']);
                  setActivePage('search');
                }}
                className="self-start sm:self-auto px-4 py-2 rounded-xl bg-[#F97316] text-white text-xs font-bold hover:bg-[#EA580C] transition-colors"
              >
                ყველა გასაცვლელი ნივთი
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {exchangeItems.map((item) => (
                <ListingCard
                  key={item.id}
                  listing={item}
                  isFavorite={favorites.includes(item.id)}
                  onToggleFavorite={toggleFavorite}
                  onSelect={openListingDetails}
                />
              ))}
            </div>
          </div>
        </section>

        {/* FREE ITEMS SECTION */}
        <section className="max-w-7xl mx-auto px-4">
          <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-3xl p-5 sm:p-7">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 uppercase tracking-wider">
                  <Gift className="w-4 h-4" /> გააზიარე სიკეთე
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F2537] mt-1">
                  უფასო ნივთები (საჩუქრად)
                </h2>
              </div>
              <button
                onClick={() => {
                  resetAllFilters();
                  setSelectedTypes(['free']);
                  setActivePage('search');
                }}
                className="self-start sm:self-auto px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition-colors"
              >
                ყველა უფასო ნივთი
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {freeItems.map((item) => (
                <ListingCard
                  key={item.id}
                  listing={item}
                  isFavorite={favorites.includes(item.id)}
                  onToggleFavorite={toggleFavorite}
                  onSelect={openListingDetails}
                />
              ))}
            </div>
          </div>
        </section>

        {/* MOST POPULAR LISTINGS */}
        <section className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F2537]">
                პოპულარული განცხადებები
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                ყველაზე მეტჯერ ნანახი შეთავაზებები
              </p>
            </div>
            <button
              onClick={() => {
                resetAllFilters();
                setSortBy('popular');
                setActivePage('search');
              }}
              className="text-xs sm:text-sm font-bold text-[#0F2537] hover:text-[#F97316] flex items-center gap-1"
            >
              მეტის ნახვა <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {popularItems.map((item) => (
              <ListingCard
                key={item.id}
                listing={item}
                isFavorite={favorites.includes(item.id)}
                onToggleFavorite={toggleFavorite}
                onSelect={openListingDetails}
              />
            ))}
          </div>
        </section>

        {/* RECENTLY VIEWED */}
        {recentHistoryItems.length > 0 && (
          <section className="max-w-7xl mx-auto px-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg sm:text-xl font-extrabold text-[#0F2537] flex items-center gap-2">
                <Clock className="w-5 h-5 text-slate-400" /> ბოლოს ნანახი
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {recentHistoryItems.map((item) => (
                <ListingCard
                  key={item.id}
                  listing={item}
                  isFavorite={favorites.includes(item.id)}
                  onToggleFavorite={toggleFavorite}
                  onSelect={openListingDetails}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    );
  };

  // ==========================================================================
  // 2. SEARCH & FILTERING VIEW
  // ==========================================================================
  const renderSearch = () => {
    const activeCatObj = CATEGORIES.find((c) => c.id === selectedCategory);
    const activeCityObj = CITIES.find((c) => c.name === selectedCity);

    const toggleTypeSelection = (typeId) => {
      setSelectedTypes((prev) =>
        prev.includes(typeId) ? prev.filter((t) => t !== typeId) : [...prev, typeId]
      );
    };

    const FilterControls = () => (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-base text-[#0F2537] flex items-center gap-2">
            <Filter className="w-4 h-4 text-[#F97316]" /> ფილტრები
          </h3>
          <button
            onClick={resetAllFilters}
            className="text-xs font-semibold text-[#F97316] hover:underline"
          >
            გასუფთავება
          </button>
        </div>

        {/* Listing Type Checkboxes */}
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5">
            განცხადების ტიპი
          </label>
          <div className="space-y-2">
            {Object.values(LISTING_TYPES).map((t) => (
              <label
                key={t.id}
                className="flex items-center gap-2.5 cursor-pointer text-sm text-slate-700 hover:text-[#0F2537]"
              >
                <input
                  type="checkbox"
                  checked={selectedTypes.includes(t.id)}
                  onChange={() => toggleTypeSelection(t.id)}
                  className="w-4 h-4 rounded accent-[#F97316]"
                />
                <span className="font-medium">{t.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Category & Subcategory */}
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
            კატეგორია
          </label>
          <select
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              setSelectedSubcategory('all');
            }}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:border-[#0F2537]"
          >
            <option value="all">ყველა კატეგორია</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          {activeCatObj && (
            <div className="mt-2.5">
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                ქვეკატეგორია
              </label>
              <select
                value={selectedSubcategory}
                onChange={(e) => setSelectedSubcategory(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#0F2537]"
              >
                <option value="all">ყველა ქვეკატეგორია</option>
                {activeCatObj.subcategories.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Location: City & Tbilisi District */}
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
            მდებარეობა
          </label>
          <select
            value={selectedCity}
            onChange={(e) => {
              setSelectedCity(e.target.value);
              setSelectedDistrict('all');
            }}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:border-[#0F2537]"
          >
            <option value="all">მთელი საქართველო</option>
            {CITIES.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>

          {activeCityObj && activeCityObj.districts.length > 0 && (
            <div className="mt-2.5">
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                უბანი ({activeCityObj.name})
              </label>
              <select
                value={selectedDistrict}
                onChange={(e) => setSelectedDistrict(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#0F2537]"
              >
                <option value="all">ყველა უბანი</option>
                {activeCityObj.districts.map((dist) => (
                  <option key={dist} value={dist}>
                    {dist}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Price Range (GEL) */}
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
            ფასი (₾)
          </label>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min="0"
              value={priceMin}
              onChange={(e) => setPriceMin(e.target.value)}
              placeholder="დან ₾"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:outline-none focus:border-[#0F2537]"
            />
            <input
              type="number"
              min="0"
              value={priceMax}
              onChange={(e) => setPriceMax(e.target.value)}
              placeholder="მდე ₾"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:outline-none focus:border-[#0F2537]"
            />
          </div>
        </div>

        {/* Condition */}
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
            მდგომარეობა
          </label>
          <select
            value={selectedCondition}
            onChange={(e) => setSelectedCondition(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#0F2537]"
          >
            <option value="all">ნებისმიერი</option>
            {CONDITIONS.map((cond) => (
              <option key={cond.id} value={cond.id}>
                {cond.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    );

    return (
      <div className="max-w-7xl mx-auto px-4 py-6 pb-20">
        {/* Top Search & Sort Bar */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs mb-6 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="flex-1 flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5">
            <Search className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="საძიებო სიტყვა..."
              className="w-full bg-transparent text-sm focus:outline-none"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2.5">
            <button
              onClick={() => setMobileFilterOpen(true)}
              className="lg:hidden flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#0F2537] text-white text-xs font-bold"
            >
              <SlidersHorizontal className="w-4 h-4" /> ფილტრი
            </button>

            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="სორტირება"
                className="bg-transparent text-xs font-bold text-slate-700 focus:outline-none cursor-pointer"
              >
                <option value="newest">უახლესი პირველი</option>
                <option value="oldest">უძველესი პირველი</option>
                <option value="price_asc">დაბალი ფასი</option>
                <option value="price_desc">მაღალი ფასი</option>
                <option value="popular">პოპულარული</option>
              </select>
            </div>
          </div>
        </div>

        {/* Main Grid with Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:block lg:col-span-3 bg-white p-5 rounded-2xl border border-slate-200/80 h-fit sticky top-28">
            <FilterControls />
          </aside>

          {/* Results Area */}
          <div className="lg:col-span-9">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm font-bold text-slate-700">
                ნაპოვნია <span className="text-[#F97316]">{filteredListings.length}</span> განცხადება
              </p>
            </div>

            {filteredListings.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center">
                <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                  <Search className="w-7 h-7" />
                </div>
                <h3 className="text-lg font-extrabold text-[#0F2537]">
                  განცხადებები ვერ მოიძებნა
                </h3>
                <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                  სცადეთ საძიებო სიტყვის შეცვლა ან გაასუფთავეთ არჩეული ფილტრები.
                </p>
                <button
                  onClick={resetAllFilters}
                  className="mt-5 px-5 py-2.5 rounded-xl bg-[#0F2537] text-white text-xs font-bold hover:bg-[#16324F]"
                >
                  ფილტრების გასუფთავება
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredListings.map((item) => (
                  <ListingCard
                    key={item.id}
                    listing={item}
                    isFavorite={favorites.includes(item.id)}
                    onToggleFavorite={toggleFavorite}
                    onSelect={openListingDetails}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Mobile Filter Drawer */}
        {mobileFilterOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex justify-end lg:hidden">
            <div className="w-full max-w-sm bg-white h-full overflow-y-auto p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
                  <span className="font-extrabold text-base text-[#0F2537]">ძიების ფილტრები</span>
                  <button
                    onClick={() => setMobileFilterOpen(false)}
                    className="p-2 rounded-lg bg-slate-100 text-slate-700"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <FilterControls />
              </div>
              <button
                onClick={() => setMobileFilterOpen(false)}
                className="mt-6 w-full py-3 rounded-xl bg-[#F97316] text-white font-bold text-sm"
              >
                შედეგების ნახვა ({filteredListings.length})
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  // ==========================================================================
  // 3. LISTING DETAILS PAGE
  // ==========================================================================
  const ListingDetailsView = () => {
    const listing = listings.find((l) => l.id === selectedListingId) || activeListings[0];
    const [activeImgIdx, setActiveImgIdx] = useState(0);
    const [quickMsg, setQuickMsg] = useState('');

    useEffect(() => {
      setActiveImgIdx(0);
    }, [listing?.id]);

    if (!listing) return null;

    const typeMeta = LISTING_TYPES[listing.type] || LISTING_TYPES.sale;
    const categoryObj = CATEGORIES.find((c) => c.id === listing.categoryId);
    const conditionObj = CONDITIONS.find((c) => c.id === listing.condition);
    const seller = users.find((u) => u.id === listing.sellerId) || {
      name: listing.sellerName,
      rating: listing.sellerRating || 4.9,
      joinedDate: '2024-05-01',
      city: listing.city
    };
    const similarListings = activeListings
      .filter((l) => l.id !== listing.id && l.categoryId === listing.categoryId)
      .slice(0, 4);

    return (
      <div className="max-w-7xl mx-auto px-4 py-6 pb-20">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-slate-500 mb-5 overflow-x-auto whitespace-nowrap">
          <button onClick={() => setActivePage('home')} className="hover:text-[#0F2537] font-medium">
            მთავარი
          </button>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          <button
            onClick={() => {
              setSelectedCategory(listing.categoryId);
              setActivePage('search');
            }}
            className="hover:text-[#0F2537] font-medium"
          >
            {categoryObj?.name || 'კატეგორია'}
          </button>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          <span className="text-slate-800 font-semibold truncate max-w-[220px]">
            {listing.title}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
          {/* Left Column: Image Gallery & Description */}
          <div className="lg:col-span-8 space-y-6">
            {/* Gallery Card */}
            <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-2xs">
              <div className="relative aspect-[16/10] bg-slate-100">
                <img
                  src={listing.images?.[activeImgIdx] || PRESET_GALLERY_IMAGES[0].url}
                  alt={listing.title}
                  className="w-full h-full object-cover"
                />
                <span
                  className={`absolute top-4 left-4 px-3.5 py-1.5 rounded-xl text-xs font-extrabold shadow-sm ${typeMeta.pillClass}`}
                >
                  {typeMeta.label}
                </span>
              </div>

              {listing.images && listing.images.length > 1 && (
                <div className="p-3.5 bg-slate-50 border-t border-slate-100 flex items-center gap-2.5 overflow-x-auto">
                  {listing.images.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveImgIdx(idx)}
                      className={`w-20 h-16 rounded-xl overflow-hidden border-2 shrink-0 transition-all ${
                        activeImgIdx === idx
                          ? 'border-[#F97316] scale-102 shadow-xs'
                          : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={img} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Details & Description Card */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 space-y-5">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#F97316]" />
                    {listing.city}
                    {listing.district ? `, ${listing.district}` : ''}
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {formatRelativeTime(listing.createdAt)}
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5" /> {listing.views || 1} ნახვა
                  </span>
                </div>
                <h1 className="text-xl sm:text-2xl font-black text-[#0F2537] leading-snug">
                  {listing.title}
                </h1>
              </div>

              {/* Specifications Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-100 text-xs">
                <div>
                  <span className="text-slate-400 block">ტიპი</span>
                  <span className="font-bold text-slate-800 mt-0.5 block">{typeMeta.label}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">კატეგორია</span>
                  <span className="font-bold text-slate-800 mt-0.5 block">
                    {categoryObj?.name}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">მდგომარეობა</span>
                  <span className="font-bold text-slate-800 mt-0.5 block">
                    {conditionObj?.label || 'კარგი'}
                  </span>
                </div>
              </div>

              {/* Exchange Details Box */}
              {listing.type === 'exchange' && (
                <div className="p-4 rounded-2xl bg-orange-50 border border-orange-200 space-y-1.5">
                  <p className="text-xs font-extrabold text-[#F97316] uppercase flex items-center gap-1.5">
                    <ArrowLeftRight className="w-4 h-4" /> გაცვლის პირობები
                  </p>
                  <p className="text-sm font-bold text-slate-800">
                    სასურველი ნივთი: {listing.exchangeWant || 'განვიხილავ შემოთავაზებებს'}
                  </p>
                  {listing.exchangeCashDiff && (
                    <p className="text-xs text-slate-600 font-medium">
                      თანხის დამატება: {listing.exchangeCashDiff}
                    </p>
                  )}
                </div>
              )}

              <div>
                <h3 className="text-sm font-extrabold text-[#0F2537] mb-2">აღწერა</h3>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {listing.description}
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Price, Actions & Seller Card */}
          <div className="lg:col-span-4 space-y-5">
            {/* Price & Primary CTA Card */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-slate-400 block">
                    {listing.type === 'sale'
                      ? 'ფასი'
                      : listing.type === 'exchange'
                      ? 'შეთავაზების ტიპი'
                      : listing.type === 'free'
                      ? 'ღირებულება'
                      : 'მოთხოვნა'}
                  </span>
                  <span
                    className={`text-3xl font-black tracking-tight ${
                      listing.type === 'free'
                        ? 'text-emerald-600'
                        : listing.type === 'exchange'
                        ? 'text-[#F97316]'
                        : 'text-[#0F2537]'
                    }`}
                  >
                    {formatPriceDisplay(listing)}
                  </span>
                </div>

                <button
                  onClick={() => toggleFavorite(listing.id)}
                  className={`p-3 rounded-2xl border transition-all ${
                    favorites.includes(listing.id)
                      ? 'bg-rose-50 border-rose-200 text-rose-500'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-rose-500'
                  }`}
                >
                  <Heart
                    className={`w-5 h-5 ${favorites.includes(listing.id) ? 'fill-current' : ''}`}
                  />
                </button>
              </div>

              {/* Quick Message Form */}
              <div className="pt-2 space-y-2.5">
                <textarea
                  rows={3}
                  value={quickMsg}
                  onChange={(e) => setQuickMsg(e.target.value)}
                  placeholder={`გამარჯობა ${seller.name.split(' ')[0]}, მაინტერესებს ეს განცხადება...`}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs sm:text-sm focus:outline-none focus:border-[#0F2537] focus:bg-white"
                />
                <button
                  onClick={() =>
                    startConversationAndSend(
                      listing,
                      quickMsg.trim() ||
                        `გამარჯობა! მაინტერესებს თქვენი განცხადება: "${listing.title}"`
                    )
                  }
                  className="w-full py-3.5 px-4 rounded-xl bg-[#0F2537] hover:bg-[#16324F] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>შეტყობინების გაგზავნა</span>
                </button>

                {/* Exchange Proposal Button */}
                <button
                  onClick={() => {
                    if (!currentUser) {
                      setAuthModalOpen(true);
                      return;
                    }
                    setExchangeModalListing(listing);
                  }}
                  className="w-full py-3 px-4 rounded-xl bg-orange-50 hover:bg-orange-100 text-[#F97316] border border-orange-200 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ArrowLeftRight className="w-4 h-4" />
                  <span>გაცვლის შეთავაზება</span>
                </button>
              </div>
            </div>

            {/* Seller Info Card */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-5 space-y-4">
              <div className="flex items-center gap-3">
                <div
                  style={{ backgroundColor: seller.avatarColor || '#0F2537' }}
                  className="w-12 h-12 rounded-2xl text-white font-extrabold text-lg flex items-center justify-center shrink-0"
                >
                  {seller.name.charAt(0)}
                </div>
                <div>
                  <h4 className="font-extrabold text-sm text-[#0F2537]">{seller.name}</h4>
                  <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                    <span className="flex items-center gap-1 text-amber-500 font-bold">
                      <Star className="w-3.5 h-3.5 fill-current" /> {seller.rating || '4.9'}
                    </span>
                    <span>•</span>
                    <span>წევრი {new Date(seller.joinedDate).getFullYear()}-დან</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>
                  აქტიური განცხადება:{' '}
                  <strong className="text-slate-800">
                    {activeListings.filter((l) => l.sellerId === listing.sellerId).length}
                  </strong>
                </span>
                <button
                  onClick={() => setReportModalListing(listing)}
                  className="text-slate-400 hover:text-rose-600 flex items-center gap-1 font-medium"
                >
                  <Flag className="w-3.5 h-3.5" /> გასაჩივრება
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Similar Listings */}
        {similarListings.length > 0 && (
          <div className="mt-12">
            <h3 className="text-lg sm:text-xl font-extrabold text-[#0F2537] mb-4">
              მსგავსი განცხადებები
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {similarListings.map((item) => (
                <ListingCard
                  key={item.id}
                  listing={item}
                  isFavorite={favorites.includes(item.id)}
                  onToggleFavorite={toggleFavorite}
                  onSelect={openListingDetails}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  // ==========================================================================
  // 4. 8-STEP CREATE / EDIT LISTING WIZARD
  // ==========================================================================
  const CreateListingWizard = () => {
    const existingItem = editingListingId
      ? listings.find((l) => l.id === editingListingId)
      : null;

    const [step, setStep] = useState(1);
    const [formData, setFormData] = useState({
      type: existingItem?.type || 'sale',
      categoryId: existingItem?.categoryId || 'electronics',
      subcategory: existingItem?.subcategory || CATEGORIES[0].subcategories[0],
      title: existingItem?.title || '',
      description: existingItem?.description || '',
      condition: existingItem?.condition || 'like_new',
      images: existingItem?.images || [PRESET_GALLERY_IMAGES[0].url],
      price: existingItem?.price ?? '',
      exchangeWant: existingItem?.exchangeWant || '',
      exchangeCashDiff: existingItem?.exchangeCashDiff || '',
      budget: existingItem?.budget ?? '',
      city: existingItem?.city || currentUser?.city || 'თბილისი',
      district: existingItem?.district || currentUser?.district || 'საბურთალო'
    });

    const stepTitles = [
      '1. განცხადების ტიპი',
      '2. კატეგორია',
      '3. სათაური და აღწერა',
      '4. ფოტოები',
      '5. ფასი / გაცვლა',
      '6. მდებარეობა',
      '7. წინასწარი ნახვა',
      '8. გამოქვეყნება'
    ];

    const selectedCatObj = CATEGORIES.find((c) => c.id === formData.categoryId) || CATEGORIES[0];
    const selectedCityObj = CITIES.find((c) => c.name === formData.city) || CITIES[0];

    const handleImageUpload = (e) => {
      const files = Array.from(e.target.files || []);
      files.forEach((file) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (reader.result) {
            setFormData((prev) => ({
              ...prev,
              images: [...prev.images, reader.result].slice(0, 8)
            }));
          }
        };
        reader.readAsDataURL(file);
      });
    };

    const moveImage = (index, direction) => {
      const target = index + direction;
      if (target < 0 || target >= formData.images.length) return;
      const copy = [...formData.images];
      const temp = copy[index];
      copy[index] = copy[target];
      copy[target] = temp;
      setFormData((prev) => ({ ...prev, images: copy }));
    };

    const validateStep = () => {
      if (step === 3) {
        if (formData.title.trim().length < 5) {
          showToast('სათაური უნდა შეიცავდეს მინიმუმ 5 სიმბოლოს', 'error');
          return false;
        }
        if (formData.description.trim().length < 10) {
          showToast('აღწერა უნდა შეიცავდეს მინიმუმ 10 სიმბოლოს', 'error');
          return false;
        }
      }
      if (step === 4 && formData.images.length === 0) {
        showToast('გთხოვთ დაამატოთ მინიმუმ 1 ფოტო', 'error');
        return false;
      }
      if (step === 5) {
        if (formData.type === 'sale' && (!formData.price || Number(formData.price) <= 0)) {
          showToast('მიუთითეთ სწორი ფასი ლარში (₾)', 'error');
          return false;
        }
        if (formData.type === 'exchange' && formData.exchangeWant.trim().length < 3) {
          showToast('მიუთითეთ რაში გსურთ ნივთის გაცვლა', 'error');
          return false;
        }
      }
      return true;
    };

    const handleNext = () => {
      if (!validateStep()) return;
      if (step < 8) setStep(step + 1);
    };

    const handlePublish = () => {
      const payload = {
        ...formData,
        price: formData.type === 'sale' ? Number(formData.price) : formData.type === 'free' ? 0 : null,
        budget: formData.type === 'wanted' && formData.budget ? Number(formData.budget) : null
      };
      handleSaveListing(payload);
    };

    return (
      <div className="max-w-3xl mx-auto px-4 py-8 pb-24">
        <div className="mb-6">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full mb-2">
            ✓ განცხადების განთავსება სრულიად უფასოა
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-[#0F2537]">
            {editingListingId ? 'განცხადების რედაქტირება' : 'ახალი განცხადების დამატება'}
          </h1>
        </div>

        {/* 8-Step Progress Bar */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 mb-6">
          <div className="flex items-center justify-between text-xs font-bold text-slate-600 mb-2">
            <span className="text-[#0F2537]">{stepTitles[step - 1]}</span>
            <span>ნაბიჯი {step} / 8</span>
          </div>
          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              style={{ width: `${(step / 8) * 100}%` }}
              className="h-full bg-[#F97316] transition-all duration-300 rounded-full"
            />
          </div>
        </div>

        {/* Step Body Card */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
          {/* STEP 1: LISTING TYPE */}
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold text-[#0F2537]">
                აირჩიეთ განცხადების ტიპი
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {Object.values(LISTING_TYPES).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, type: t.id }))}
                    className={`p-4 rounded-2xl border-2 text-left transition-all ${
                      formData.type === t.id
                        ? 'border-[#F97316] bg-orange-50/50 shadow-xs'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <span
                      className={`inline-block px-2.5 py-1 rounded-lg text-xs font-bold mb-2 ${t.pillClass}`}
                    >
                      {t.label}
                    </span>
                    <p className="text-xs sm:text-sm font-semibold text-slate-700">
                      {t.description}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* STEP 2: CATEGORY & SUBCATEGORY */}
          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold text-[#0F2537]">
                აირჩიეთ კატეგორია და ქვეკატეგორია
              </h2>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  კატეგორია (15 დაშვებული კატეგორია)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto pr-1">
                  {CATEGORIES.map((cat) => {
                    const Icon = cat.icon;
                    const active = formData.categoryId === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({
                            ...prev,
                            categoryId: cat.id,
                            subcategory: cat.subcategories[0]
                          }))
                        }
                        className={`p-3 rounded-xl border text-left flex items-center gap-2.5 transition-all ${
                          active
                            ? 'border-[#0F2537] bg-[#0F2537] text-white font-bold'
                            : 'border-slate-200 hover:bg-slate-50 text-slate-700 font-medium'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="text-xs truncate">{cat.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  ქვეკატეგორია
                </label>
                <select
                  value={formData.subcategory}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, subcategory: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#0F2537]"
                >
                  {selectedCatObj.subcategories.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* STEP 3: TITLE, DESCRIPTION, CONDITION */}
          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold text-[#0F2537]">
                სათაური, აღწერა და მდგომარეობა
              </h2>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  განცხადების სათაური *
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="მაგ: iPhone 14 Pro 256GB ან ვცვლი ველოსიპედს..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium focus:outline-none focus:border-[#0F2537] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  დეტალური აღწერა *
                </label>
                <textarea
                  rows={5}
                  value={formData.description}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, description: e.target.value }))
                  }
                  placeholder="აღწერეთ ნივთის მდგომარეობა, კომპლექტაცია, ზომა ან გაცვლის სასურველი დეტალები..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm focus:outline-none focus:border-[#0F2537] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  ნივთის მდგომარეობა
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {CONDITIONS.map((cond) => (
                    <button
                      key={cond.id}
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, condition: cond.id }))}
                      className={`p-3 rounded-xl border text-xs font-bold text-left transition-colors ${
                        formData.condition === cond.id
                          ? 'border-[#0F2537] bg-[#0F2537] text-white'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {cond.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: MULTIPLE IMAGES & REORDERING */}
          {step === 4 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-extrabold text-[#0F2537]">
                  ფოტოების ატვირთვა და მთავარი ფოტოს არჩევა
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  პირველი ფოტო იქნება განცხადების მთავარი გარეკანი. შეგიძლიათ ატვირთოთ ფაილი ან
                  აირჩიოთ სწრაფი სატესტო ილუსტრაცია.
                </p>
              </div>

              {/* Upload Trigger */}
              <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-300 hover:border-[#F97316] rounded-2xl bg-slate-50 hover:bg-orange-50/30 cursor-pointer transition-colors">
                <Camera className="w-8 h-8 text-[#F97316] mb-2" />
                <span className="text-sm font-bold text-[#0F2537]">
                  აირჩიეთ ფოტოები მოწყობილობიდან
                </span>
                <span className="text-xs text-slate-500 mt-0.5">PNG, JPG, WEBP (მაქს. 8 ფოტო)</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>

              {/* Preset Sample Images for Quick Testing */}
              <div>
                <span className="text-xs font-bold text-slate-600 block mb-2">
                  ან დაამატეთ სწრაფი სატესტო ფოტო ერთი დაჭერით:
                </span>
                <div className="flex flex-wrap gap-2">
                  {PRESET_GALLERY_IMAGES.map((preset, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          images: [...prev.images, preset.url].slice(0, 8)
                        }))
                      }
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
                    >
                      + {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Selected Images Reorder Grid */}
              {formData.images.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {formData.images.map((img, idx) => (
                    <div
                      key={idx}
                      className={`relative rounded-xl overflow-hidden border-2 ${
                        idx === 0 ? 'border-[#F97316]' : 'border-slate-200'
                      }`}
                    >
                      <img src={img} alt="" className="w-full aspect-[4/3] object-cover" />
                      {idx === 0 && (
                        <span className="absolute top-1.5 left-1.5 bg-[#F97316] text-white text-[10px] font-bold px-2 py-0.5 rounded">
                          მთავარი
                        </span>
                      )}
                      <div className="p-1.5 bg-white flex items-center justify-between">
                        <div className="flex gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveImage(idx, -1)}
                            className="p-1 rounded bg-slate-100 disabled:opacity-30"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === formData.images.length - 1}
                            onClick={() => moveImage(idx, 1)}
                            className="p-1 rounded bg-slate-100 disabled:opacity-30"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setFormData((prev) => ({
                              ...prev,
                              images: prev.images.filter((_, i) => i !== idx)
                            }))
                          }
                          className="p-1 rounded bg-rose-50 text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STEP 5: PRICE OR EXCHANGE PREFERENCES */}
          {step === 5 && (
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold text-[#0F2537]">
                {formData.type === 'sale'
                  ? 'მიუთითეთ ფასი ლარში (₾)'
                  : formData.type === 'exchange'
                  ? 'გაცვლის პირობები'
                  : formData.type === 'free'
                  ? 'უფასო გაჩუქება'
                  : 'სასურველი ბიუჯეტი'}
              </h2>

              {formData.type === 'sale' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    ფასი (₾) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.price}
                    onChange={(e) => setFormData((prev) => ({ ...prev, price: e.target.value }))}
                    placeholder="მაგ: 450"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-lg font-extrabold text-[#0F2537] focus:outline-none focus:border-[#0F2537]"
                  />
                </div>
              )}

              {formData.type === 'exchange' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      რა ნივთში გსურთ გაცვლა? *
                    </label>
                    <input
                      type="text"
                      value={formData.exchangeWant}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, exchangeWant: e.target.value }))
                      }
                      placeholder="მაგ: ვცვლი iPhone 15-ში ან iPad Pro-ში"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium focus:outline-none focus:border-[#0F2537]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      თანხის დამატების პირობა (არასავალდებულო)
                    </label>
                    <input
                      type="text"
                      value={formData.exchangeCashDiff}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, exchangeCashDiff: e.target.value }))
                      }
                      placeholder="მაგ: შესაძლებელია თანხის დამატება 200 ₾-მდე"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm focus:outline-none focus:border-[#0F2537]"
                    />
                  </div>
                </div>
              )}

              {formData.type === 'free' && (
                <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900">
                  <p className="font-extrabold text-base">ფასი: უფასო (0 ₾)</p>
                  <p className="text-xs mt-1">
                    თქვენი განცხადება გამოჩნდება „უფასო ნივთების“ სპეციალურ სექციაში.
                  </p>
                </div>
              )}

              {formData.type === 'wanted' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    სავარაუდო ბიუჯეტი ₾-ში (არასავალდებულო)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.budget}
                    onChange={(e) => setFormData((prev) => ({ ...prev, budget: e.target.value }))}
                    placeholder="მაგ: 300"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold focus:outline-none focus:border-[#0F2537]"
                  />
                </div>
              )}
            </div>
          )}

          {/* STEP 6: LOCATION */}
          {step === 6 && (
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold text-[#0F2537]">აირჩიეთ მდებარეობა</h2>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">ქალაქი</label>
                <select
                  value={formData.city}
                  onChange={(e) => {
                    const nextCity = CITIES.find((c) => c.name === e.target.value);
                    setFormData((prev) => ({
                      ...prev,
                      city: e.target.value,
                      district: nextCity?.districts?.[0] || ''
                    }));
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold"
                >
                  {CITIES.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {selectedCityObj.districts.length > 0 && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    უბანი ({selectedCityObj.name})
                  </label>
                  <select
                    value={formData.district}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, district: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold"
                  >
                    {selectedCityObj.districts.map((dist) => (
                      <option key={dist} value={dist}>
                        {dist}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {/* STEP 7: PREVIEW */}
          {step === 7 && (
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold text-[#0F2537]">
                წინასწარი ნახვა (როგორ გამოჩნდება საიტზე)
              </h2>
              <div className="max-w-xs mx-auto">
                <ListingCard
                  listing={{
                    ...formData,
                    id: 'preview',
                    price: formData.type === 'sale' ? Number(formData.price) : 0,
                    budget: formData.budget ? Number(formData.budget) : null,
                    createdAt: new Date().toISOString()
                  }}
                  isFavorite={false}
                  onToggleFavorite={() => {}}
                  onSelect={() => {}}
                />
              </div>
            </div>
          )}

          {/* STEP 8: FINAL PUBLISH */}
          {step === 8 && (
            <div className="text-center py-6 space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <h2 className="text-xl font-black text-[#0F2537]">ყველაფერი მზადაა!</h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                დააჭირეთ ღილაკს „გამოქვეყნება“ და თქვენი განცხადება მომენტალურად გამოჩნდება
                მარკეტპლეისზე სრულიად უფასოდ.
              </p>
            </div>
          )}

          {/* Navigation Controls */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="px-5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                ← უკან
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActivePage('home')}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                გაუქმება
              </button>
            )}

            {step < 8 ? (
              <button
                type="button"
                onClick={handleNext}
                className="px-6 py-2.5 rounded-xl bg-[#0F2537] hover:bg-[#16324F] text-white text-xs sm:text-sm font-bold"
              >
                შემდეგი →
              </button>
            ) : (
              <button
                type="button"
                onClick={handlePublish}
                className="px-7 py-3 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-extrabold shadow-md cursor-pointer"
              >
                ✓ გამოქვეყნება (უფასოდ)
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  // ==========================================================================
  // 5. MESSAGING & EXCHANGE PROPOSALS SYSTEM
  // ==========================================================================
  const MessagingView = () => {
    const myConvs = currentUser
      ? conversations.filter((c) => c.participants.includes(currentUser.id))
      : [];
    const [activeConvId, setActiveConvId] = useState(myConvs[0]?.id || null);
    const [replyText, setReplyText] = useState('');

    const activeConv = myConvs.find((c) => c.id === activeConvId) || myConvs[0];

    useEffect(() => {
      if (activeConv && currentUser && activeConv.unreadBy?.includes(currentUser.id)) {
        setConversations((prev) =>
          prev.map((c) =>
            c.id === activeConv.id
              ? { ...c, unreadBy: c.unreadBy.filter((id) => id !== currentUser.id) }
              : c
          )
        );
      }
    }, [activeConv?.id, currentUser]);

    if (!currentUser) {
      return (
        <div className="max-w-xl mx-auto px-4 py-16 text-center">
          <h2 className="text-xl font-extrabold text-[#0F2537]">შეტყობინებების სანახავად გაიარეთ ავტორიზაცია</h2>
          <button
            onClick={() => setAuthModalOpen(true)}
            className="mt-4 px-6 py-3 rounded-xl bg-[#F97316] text-white font-bold text-sm"
          >
            შესვლა / რეგისტრაცია
          </button>
        </div>
      );
    }

    const handleSendMessage = (e) => {
      e.preventDefault();
      if (!replyText.trim() || !activeConv) return;
      const otherUserId = activeConv.participants.find((p) => p !== currentUser.id);
      const newMsg = {
        id: `msg-${Date.now()}`,
        senderId: currentUser.id,
        senderName: currentUser.name,
        text: replyText.trim(),
        timestamp: new Date().toISOString()
      };
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConv.id
            ? {
                ...c,
                messages: [...c.messages, newMsg],
                updatedAt: newMsg.timestamp,
                unreadBy: otherUserId ? [otherUserId] : []
              }
            : c
        )
      );
      setReplyText('');
    };

    const handleProposalDecision = (msgId, decision) => {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConv.id
            ? {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === msgId && m.proposal
                    ? { ...m, proposal: { ...m.proposal, status: decision } }
                    : m
                )
              }
            : c
        )
      );
      showToast(
        decision === 'accepted'
          ? 'გაცვლის შეთავაზება დადასტურდა!'
          : 'გაცვლის შეთავაზება უარყოფილია',
        decision === 'accepted' ? 'success' : 'info'
      );
    };

    return (
      <div className="max-w-7xl mx-auto px-4 py-6 pb-20">
        <h1 className="text-2xl font-black text-[#0F2537] mb-5">შეტყობინებები და გაცვლის შეთავაზებები</h1>

        {myConvs.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center">
            <MessageCircle className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="font-bold text-slate-700">მიმოწერები ჯერ არ გაქვთ</p>
            <p className="text-xs text-slate-500 mt-1">
              დაუკავშირდით გამყიდველს ნებისმიერი განცხადების გვერდიდან.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12 bg-white rounded-3xl border border-slate-200/90 overflow-hidden min-h-[520px] shadow-2xs">
            {/* Conversations Sidebar */}
            <div className="md:col-span-4 border-r border-slate-200 divide-y divide-slate-100">
              {myConvs.map((conv) => {
                const otherId = conv.participants.find((p) => p !== currentUser.id);
                const otherName = conv.participantNames?.[otherId] || 'მომხმარებელი';
                const lastMsg = conv.messages[conv.messages.length - 1];
                const isSelected = activeConv?.id === conv.id;
                const isUnread = conv.unreadBy?.includes(currentUser.id);

                return (
                  <button
                    key={conv.id}
                    onClick={() => setActiveConvId(conv.id)}
                    className={`w-full p-4 text-left transition-colors flex items-start gap-3 ${
                      isSelected ? 'bg-slate-100/90' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#0F2537] text-white font-bold flex items-center justify-center shrink-0">
                      {otherName.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-sm text-[#0F2537] truncate">
                          {otherName}
                        </span>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {formatRelativeTime(conv.updatedAt)}
                        </span>
                      </div>
                      <p className="text-[11px] font-semibold text-[#F97316] truncate mt-0.5">
                        {conv.listingTitle}
                      </p>
                      <p
                        className={`text-xs truncate mt-1 ${
                          isUnread ? 'font-bold text-slate-900' : 'text-slate-500'
                        }`}
                      >
                        {lastMsg?.text}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Chat Window */}
            {activeConv && (
              <div className="md:col-span-8 flex flex-col justify-between">
                {/* Chat Header */}
                <div className="p-4 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-extrabold text-sm text-[#0F2537]">
                      {
                        activeConv.participantNames?.[
                          activeConv.participants.find((p) => p !== currentUser.id)
                        ]
                      }
                    </p>
                    <button
                      onClick={() => {
                        setSelectedListingId(activeConv.listingId);
                        setActivePage('details');
                      }}
                      className="text-xs text-[#F97316] hover:underline font-semibold flex items-center gap-1 mt-0.5"
                    >
                      განცხადება: {activeConv.listingTitle} <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Messages Feed */}
                <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[380px]">
                  {activeConv.messages.map((m) => {
                    const isMine = m.senderId === currentUser.id;
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[82%] rounded-2xl p-3.5 text-xs sm:text-sm ${
                            isMine
                              ? 'bg-[#0F2537] text-white rounded-br-sm'
                              : 'bg-slate-100 text-slate-800 rounded-bl-sm'
                          }`}
                        >
                          <p className="leading-relaxed">{m.text}</p>

                          {/* Structured Exchange Proposal Card */}
                          {m.proposal && (
                            <div
                              className={`mt-2.5 p-3 rounded-xl border ${
                                isMine
                                  ? 'bg-white/10 border-white/20 text-white'
                                  : 'bg-orange-50 border-orange-200 text-slate-800'
                              }`}
                            >
                              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#F97316] block">
                                ⇄ გაცვლის შეთავაზება
                              </span>
                              <p className="font-bold text-xs mt-1">
                                შემოთავაზებული ნივთი: {m.proposal.offeredItemTitle}
                              </p>
                              {m.proposal.cashDirection && (
                                <p className="text-[11px] opacity-90 mt-0.5">
                                  თანხა: {m.proposal.cashDirection}
                                </p>
                              )}
                              <div className="mt-2 pt-2 border-t border-current/10 flex items-center justify-between gap-2">
                                <span className="text-[11px] font-bold">
                                  სტატუსი:{' '}
                                  {m.proposal.status === 'accepted'
                                    ? '✓ დადასტურებული'
                                    : m.proposal.status === 'declined'
                                    ? '✕ უარყოფილი'
                                    : 'მოლოდინში'}
                                </span>
                                {!isMine && m.proposal.status === 'pending' && (
                                  <div className="flex gap-1.5">
                                    <button
                                      onClick={() => handleProposalDecision(m.id, 'accepted')}
                                      className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold"
                                    >
                                      დათანხმება
                                    </button>
                                    <button
                                      onClick={() => handleProposalDecision(m.id, 'declined')}
                                      className="px-2.5 py-1 rounded-lg bg-slate-300 text-slate-800 text-[11px] font-bold"
                                    >
                                      უარი
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400 mt-1 px-1">
                          {formatRelativeTime(m.timestamp)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Reply Input */}
                <form
                  onSubmit={handleSendMessage}
                  className="p-3.5 border-t border-slate-200 flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="დაწერეთ შეტყობინება..."
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0F2537]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white font-bold text-sm flex items-center gap-1.5"
                  >
                    <Send className="w-4 h-4" />
                    <span className="hidden sm:inline">გაგზავნა</span>
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  // ==========================================================================
  // 6. USER PROFILE & DASHBOARD VIEW
  // ==========================================================================
  const ProfileDashboardView = () => {
    const [tab, setTab] = useState('listings'); // listings | favorites | settings
    const [editName, setEditName] = useState(currentUser?.name || '');
    const [editCity, setEditCity] = useState(currentUser?.city || 'თბილისი');
    const [editBio, setEditBio] = useState(currentUser?.bio || '');

    if (!currentUser) {
      return (
        <div className="max-w-xl mx-auto px-4 py-16 text-center">
          <h2 className="text-xl font-extrabold text-[#0F2537]">პროფილის სანახავად გაიარეთ ავტორიზაცია</h2>
          <button
            onClick={() => setAuthModalOpen(true)}
            className="mt-4 px-6 py-3 rounded-xl bg-[#F97316] text-white font-bold text-sm"
          >
            შესვლა / რეგისტრაცია
          </button>
        </div>
      );
    }

    const myListings = listings.filter(
      (l) => l.sellerId === currentUser.id && l.status !== 'deleted'
    );
    const favoriteListings = listings.filter(
      (l) => favorites.includes(l.id) && l.status !== 'deleted'
    );

    const handleMarkSold = (id) => {
      setListings((prev) =>
        prev.map((l) => (l.id === id ? { ...l, status: l.status === 'sold' ? 'active' : 'sold' } : l))
      );
      showToast('განცხადების სტატუსი განახლდა');
    };

    const handleDeleteListing = (id) => {
      setListings((prev) => prev.map((l) => (l.id === id ? { ...l, status: 'deleted' } : l)));
      showToast('განცხადება წაიშალა', 'info');
    };

    const handleSaveProfile = async (e) => {
      e.preventDefault();
      if (!supabase) {
        showToast('პროფილის შესანახად სერვერი ჯერ არ არის დაკავშირებული', 'error');
        return;
      }

      const { data, error } = await supabase
        .from('profiles')
        .update({ full_name: editName, city: editCity, bio: editBio })
        .eq('id', currentUser.id)
        .select('*')
        .single();

      if (error) {
        showToast('პროფილის შენახვა ვერ მოხერხდა', 'error');
        console.error('Could not save the user profile:', error);
        return;
      }

      const updated = toMarketplaceUser(data);
      setCurrentUser(updated);
      setUsers((prev) => prev.map((u) => (u.id === currentUser.id ? updated : u)));
      showToast('პროფილის მონაცემები შენახულია!');
    };

    return (
      <div className="max-w-7xl mx-auto px-4 py-6 pb-20 space-y-6">
        {/* Profile Header Card */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              style={{ backgroundColor: currentUser.avatarColor || '#0F2537' }}
              className="w-16 h-16 rounded-2xl text-white font-black text-2xl flex items-center justify-center shrink-0"
            >
              {currentUser.name.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black text-[#0F2537]">{currentUser.name}</h1>
                {currentUser.role === 'admin' && (
                  <span className="px-2 py-0.5 rounded bg-orange-100 text-[#F97316] text-[10px] font-extrabold">
                    ADMIN
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {currentUser.city} • რეგისტრირებულია {currentUser.joinedDate} • ★{' '}
                {currentUser.rating} რეიტინგი
              </p>
              {currentUser.bio && (
                <p className="text-xs text-slate-600 mt-1.5 max-w-xl">{currentUser.bio}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={async () => {
                if (supabase) {
                  const { error } = await supabase.auth.signOut();
                  if (error) {
                    showToast('სისტემიდან გამოსვლა ვერ მოხერხდა', 'error');
                    return;
                  }
                }
                setCurrentUser(null);
                showToast('თქვენ გამოხვედით სისტემიდან', 'info');
                setActivePage('home');
              }}
              className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 text-xs font-bold text-slate-700 flex items-center gap-1.5 transition-colors"
            >
              <LogOut className="w-4 h-4" /> გასვლა
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
          <button
            onClick={() => setTab('listings')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
              tab === 'listings'
                ? 'bg-[#0F2537] text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            ჩემი განცხადებები ({myListings.length})
          </button>
          <button
            onClick={() => setTab('favorites')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
              tab === 'favorites'
                ? 'bg-[#0F2537] text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            ფავორიტები ({favoriteListings.length})
          </button>
          <button
            onClick={() => setTab('settings')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
              tab === 'settings'
                ? 'bg-[#0F2537] text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            პროფილის რედაქტირება
          </button>
        </div>

        {/* TAB 1: MY LISTINGS */}
        {tab === 'listings' && (
          <div className="space-y-4">
            {myListings.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center">
                <p className="font-bold text-slate-700">თქვენ ჯერ არ გაქვთ განცხადებები</p>
                <button
                  onClick={() => {
                    setEditingListingId(null);
                    setActivePage('create');
                  }}
                  className="mt-4 px-5 py-2.5 rounded-xl bg-[#F97316] text-white text-xs font-bold"
                >
                  + პირველი განცხადების დამატება
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {myListings.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl border border-slate-200 p-4 flex gap-4 items-center"
                  >
                    <img
                      src={item.images?.[0]}
                      alt=""
                      onClick={() => openListingDetails(item)}
                      className="w-24 h-24 rounded-xl object-cover cursor-pointer shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold text-[#F97316]">
                          {formatPriceDisplay(item)}
                        </span>
                        {item.status === 'sold' && (
                          <span className="px-2 py-0.5 rounded bg-slate-800 text-white text-[10px] font-bold">
                            დასრულებულია
                          </span>
                        )}
                      </div>
                      <h4
                        onClick={() => openListingDetails(item)}
                        className="font-bold text-sm text-[#0F2537] truncate cursor-pointer hover:text-[#F97316] mt-0.5"
                      >
                        {item.title}
                      </h4>
                      <div className="flex flex-wrap items-center gap-1.5 mt-3">
                        <button
                          onClick={() => {
                            setEditingListingId(item.id);
                            setActivePage('create');
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 flex items-center gap-1"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> რედაქტირება
                        </button>
                        <button
                          onClick={() => handleMarkSold(item.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-xs font-bold text-emerald-700 flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" />{' '}
                          {item.status === 'sold' ? 'გააქტიურება' : 'დასრულებულია'}
                        </button>
                        <button
                          onClick={() => handleDeleteListing(item.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-xs font-bold text-rose-600 flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> წაშლა
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: FAVORITES */}
        {tab === 'favorites' && (
          <div>
            {favoriteListings.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center">
                <Heart className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="font-bold text-slate-700">შენახული განცხადებები ცარიელია</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {favoriteListings.map((item) => (
                  <ListingCard
                    key={item.id}
                    listing={item}
                    isFavorite={true}
                    onToggleFavorite={toggleFavorite}
                    onSelect={openListingDetails}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: PROFILE SETTINGS */}
        {tab === 'settings' && (
          <form
            onSubmit={handleSaveProfile}
            className="max-w-xl bg-white rounded-3xl border border-slate-200 p-6 space-y-4"
          >
            <h3 className="text-base font-extrabold text-[#0F2537]">პროფილის რედაქტირება</h3>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">სახელი და გვარი</label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">ქალაქი</label>
              <select
                value={editCity}
                onChange={(e) => setEditCity(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold"
              >
                {CITIES.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">მოკლე აღწერა</label>
              <textarea
                rows={3}
                value={editBio}
                onChange={(e) => setEditBio(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-[#0F2537] text-white text-xs font-bold"
            >
              ცვლილებების შენახვა
            </button>
          </form>
        )}
      </div>
    );
  };

  // ==========================================================================
  // 7. ADMIN DASHBOARD PANEL
  // ==========================================================================
  const AdminDashboardView = () => {
    if (!currentUser || currentUser.role !== 'admin') {
      return (
        <div className="max-w-xl mx-auto px-4 py-16 text-center">
          <Shield className="w-12 h-12 text-rose-500 mx-auto mb-3" />
          <h2 className="text-xl font-black text-[#0F2537]">წვდომა შეზღუდულია</h2>
          <p className="text-sm text-slate-500 mt-1">
            ადმინისტრატორის პანელზე წვდომა აქვს მხოლოდ ადმინისტრატორის როლის მქონე ანგარიშს
            (მაგ: გიორგი მაისურაძე).
          </p>
        </div>
      );
    }

    return (
      <div className="max-w-7xl mx-auto px-4 py-6 pb-20 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs font-extrabold text-[#F97316] uppercase">
              ადმინისტრირება & მოდერაცია
            </span>
            <h1 className="text-2xl font-black text-[#0F2537]">ადმინ პანელი</h1>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200">
            <span className="text-xs text-slate-500 font-semibold">მომხმარებლები</span>
            <p className="text-2xl font-black text-[#0F2537] mt-1">{users.length}</p>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200">
            <span className="text-xs text-slate-500 font-semibold">აქტიური განცხადებები</span>
            <p className="text-2xl font-black text-emerald-600 mt-1">{activeListings.length}</p>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200">
            <span className="text-xs text-slate-500 font-semibold">გაცვლის შეთავაზებები</span>
            <p className="text-2xl font-black text-[#F97316] mt-1">
              {activeListings.filter((l) => l.type === 'exchange').length}
            </p>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200">
            <span className="text-xs text-slate-500 font-semibold">საჩივრები</span>
            <p className="text-2xl font-black text-rose-600 mt-1">
              {reports.filter((r) => r.status === 'pending').length}
            </p>
          </div>
        </div>

        {/* Reported Listings Queue */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
          <h3 className="font-extrabold text-base text-[#0F2537]">გასაჩივრებული განცხადებები</h3>
          {reports.length === 0 ? (
            <p className="text-xs text-slate-500">საჩივრები არ არის.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {reports.map((rep) => (
                <div
                  key={rep.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-bold text-sm text-[#0F2537]">{rep.listingTitle}</p>
                    <p className="text-xs text-slate-600 mt-0.5">მიზეზი: {rep.reason}</p>
                    <span className="text-[11px] text-slate-400">
                      ავტორი: {rep.reporterName} • სტატუსი: {rep.status}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setReports((prev) =>
                          prev.map((r) => (r.id === rep.id ? { ...r, status: 'resolved' } : r))
                        );
                        showToast('საჩივარი დაიხურა');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 text-xs font-bold text-slate-700"
                    >
                      უარყოფა
                    </button>
                    <button
                      onClick={() => {
                        setListings((prev) =>
                          prev.map((l) =>
                            l.id === rep.listingId ? { ...l, status: 'deleted' } : l
                          )
                        );
                        setReports((prev) =>
                          prev.map((r) => (r.id === rep.id ? { ...r, status: 'removed' } : r))
                        );
                        showToast('განცხადება წაიშალა მოდერატორის მიერ', 'info');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold"
                    >
                      განცხადების წაშლა
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Users Management */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
          <h3 className="font-extrabold text-base text-[#0F2537]">მომხმარებლების მართვა</h3>
          <div className="divide-y divide-slate-100">
            {users.map((u) => (
              <div key={u.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-sm text-[#0F2537]">
                    {u.name}{' '}
                    <span className="text-xs font-normal text-slate-500">({u.email})</span>
                  </p>
                  <p className="text-xs text-slate-500">
                    {u.city} • როლი: {u.role} • სტატუსი: {u.status}
                  </p>
                </div>
                {u.role !== 'admin' && (
                  <button
                    onClick={() => {
                      setUsers((prev) =>
                        prev.map((usr) =>
                          usr.id === u.id
                            ? {
                                ...usr,
                                status: usr.status === 'active' ? 'suspended' : 'active'
                              }
                            : usr
                        )
                      );
                      showToast('მომხმარებლის სტატუსი შეიცვალა');
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                      u.status === 'active'
                        ? 'bg-rose-50 text-rose-600'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {u.status === 'active' ? 'შეჩერება' : 'გააქტიურება'}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  // ==========================================================================
  // 8. ARCHITECTURAL BLUEPRINT, SQL SCHEMA & DEPLOYMENT DOCS VIEW
  // ==========================================================================
  const ArchitectureDocsView = () => {
    const sqlSchema = `-- ============================================================================
-- გაცვლა ⇄ გამოცვლა (Gacvla-Gamocvla) — PostgreSQL / Supabase Production Schema
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. PROFILES
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  avatar_url TEXT,
  city TEXT NOT NULL DEFAULT 'თბილისი',
  district TEXT,
  bio TEXT,
  rating NUMERIC(2,1) DEFAULT 5.0,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  is_suspended BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. CATEGORIES & SUBCATEGORIES (Strictly 15 Categories — No Vehicles/Real Estate)
CREATE TABLE public.categories (
  id TEXT PRIMARY KEY,
  name_ka TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE public.subcategories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  category_id TEXT NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  name_ka TEXT NOT NULL
);

-- 3. LOCATIONS
CREATE TABLE public.locations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  city_ka TEXT NOT NULL,
  district_ka TEXT,
  UNIQUE(city_ka, district_ka)
);

-- 4. LISTINGS (All Listings Free: sale | exchange | free | wanted)
CREATE TABLE public.listings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  seller_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  listing_type TEXT NOT NULL CHECK (listing_type IN ('sale', 'exchange', 'free', 'wanted')),
  category_id TEXT NOT NULL REFERENCES public.categories(id),
  subcategory_name TEXT,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  price_gel NUMERIC(10,2),
  exchange_want TEXT,
  exchange_cash_diff TEXT,
  budget_gel NUMERIC(10,2),
  condition TEXT CHECK (condition IN ('new', 'like_new', 'good', 'fair')),
  city TEXT NOT NULL,
  district TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'sold', 'archived')),
  views_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_listings_category ON public.listings(category_id);
CREATE INDEX idx_listings_city ON public.listings(city, district);
CREATE INDEX idx_listings_type ON public.listings(listing_type);
CREATE INDEX idx_listings_created ON public.listings(created_at DESC);

-- 5. LISTING IMAGES
CREATE TABLE public.listing_images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  listing_id UUID NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  position INT NOT NULL DEFAULT 0,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE
);

-- 6. FAVORITES
CREATE TABLE public.favorites (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  listing_id UUID NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, listing_id)
);

-- 7. CONVERSATIONS, MESSAGES & EXCHANGE OFFERS
CREATE TABLE public.conversations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  listing_id UUID NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  buyer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  seller_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.exchange_offers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  proposer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  offered_listing_id UUID REFERENCES public.listings(id),
  offered_item_title TEXT NOT NULL,
  cash_difference_gel NUMERIC(10,2) DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. NOTIFICATIONS & REPORTS
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  listing_id UUID NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'resolved', 'removed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public profiles readable" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Active listings readable by everyone" ON public.listings FOR SELECT USING (status = 'active' OR auth.uid() = seller_id);
CREATE POLICY "Authenticated users create listings" ON public.listings FOR INSERT WITH CHECK (auth.uid() = seller_id);
CREATE POLICY "Users update own listings" ON public.listings FOR UPDATE USING (auth.uid() = seller_id);
CREATE POLICY "Users delete own listings" ON public.listings FOR DELETE USING (auth.uid() = seller_id);

CREATE POLICY "Users manage own favorites" ON public.favorites FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Participants view conversations" ON public.conversations FOR SELECT USING (auth.uid() = buyer_id OR auth.uid() = seller_id);
CREATE POLICY "Participants view messages" ON public.messages FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.conversations c WHERE c.id = conversation_id AND (c.buyer_id = auth.uid() OR c.seller_id = auth.uid()))
);`;

    return (
      <div className="max-w-5xl mx-auto px-4 py-8 pb-24 space-y-6">
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-4">
          <span className="px-3 py-1 rounded-full bg-orange-100 text-[#F97316] text-xs font-extrabold">
            Production Architecture & Setup Guide
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-[#0F2537]">
            გაცვლა ⇄ გამოცვლა — სრული SQL სქემა, RLS და Deploy ინსტრუქცია
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            ქვემოთ მოცემულია სრული მონაცემთა ბაზის სქემა (PostgreSQL / Supabase), Row Level
            Security პოლიტიკები, `.env.example` კონფიგურაცია და გაშვების ნაბიჯები.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <h3 className="font-extrabold text-sm text-[#0F2537]">1. .env.example</h3>
              <pre className="text-xs bg-slate-900 text-emerald-300 p-3 rounded-xl overflow-x-auto">
{`NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_SITE_URL=https://gacvla-gamocvla.ge`}
              </pre>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <h3 className="font-extrabold text-sm text-[#0F2537]">2. ლოკალური გაშვება და Deploy</h3>
              <pre className="text-xs bg-slate-900 text-slate-200 p-3 rounded-xl overflow-x-auto">
{`npm install
npm run dev       # http://localhost:3000
npm run build     # Production build
vercel --prod     # Deploy to Vercel`}
              </pre>
            </div>
          </div>

          <div className="pt-2">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-extrabold text-sm text-[#0F2537]">
                3. PostgreSQL / Supabase SQL Schema + RLS
              </h3>
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(sqlSchema);
                  showToast('SQL სქემა დაკოპირდა!');
                }}
                className="px-3 py-1.5 rounded-lg bg-[#0F2537] text-white text-xs font-bold"
              >
                SQL კოპირება
              </button>
            </div>
            <pre className="text-xs bg-slate-900 text-slate-100 p-4 rounded-2xl overflow-x-auto max-h-96 leading-relaxed">
              {sqlSchema}
            </pre>
          </div>
        </div>
      </div>
    );
  };

  // ==========================================================================
  // MODALS: AUTH MODAL, EXCHANGE PROPOSAL MODAL, REPORT MODAL
  // ==========================================================================
  const AuthModal = () => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [city, setCity] = useState('თბილისი');

    if (!authModalOpen) return null;

    const handleSubmit = async (e) => {
      e.preventDefault();
      if (!supabase) {
        showToast('რეგისტრაციის სერვერი ჯერ არ არის კონფიგურირებული', 'error');
        return;
      }

      try {
        const normalizedEmail = email.trim().toLowerCase();

        if (authMode === 'reset') {
          const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
            redirectTo: window.location.origin
          });
          if (error) throw error;

          setAuthModalOpen(false);
          showToast('პაროლის აღდგენის ბმული გაიგზავნა ელ-ფოსტაზე');
          return;
        }

        if (authMode === 'update') {
          const { error } = await supabase.auth.updateUser({ password });
          if (error) throw error;

          setAuthModalOpen(false);
          setAuthMode('login');
          showToast('პაროლი წარმატებით შეიცვალა');
          return;
        }

        if (authMode === 'register') {
          const { data, error } = await supabase.auth.signUp({
            email: normalizedEmail,
            password,
            options: {
              emailRedirectTo: window.location.origin,
              data: { full_name: name.trim(), city }
            }
          });
          if (error) throw error;

          setAuthModalOpen(false);
          if (!data.session || !data.user) {
            showToast('ანგარიშის გასააქტიურებლად დაადასტურეთ ელ-ფოსტა', 'info');
            return;
          }

          const { data: profile, error: profileError } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', data.user.id)
            .single();
          if (profileError) throw profileError;

          const newUser = toMarketplaceUser(profile);
          if (newUser.status === 'suspended') {
            await supabase.auth.signOut();
            setCurrentUser(null);
            showToast('ეს ანგარიში დროებით შეჩერებულია ადმინისტრატორის მიერ', 'error');
            return;
          }

          setUsers((previous) => [newUser, ...previous.filter((user) => user.id !== newUser.id)]);
          setCurrentUser(newUser);
          showToast(`კეთილი იყოს თქვენი მობრძანება, ${newUser.name}!`);
          return;
        }

        const { data, error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password
        });
        if (error) throw error;

        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', data.user.id)
          .single();
        if (profileError) throw profileError;

        const signedInUser = toMarketplaceUser(profile);
        if (signedInUser.status === 'suspended') {
          await supabase.auth.signOut();
          setCurrentUser(null);
          showToast('ეს ანგარიში დროებით შეჩერებულია ადმინისტრატორის მიერ', 'error');
          return;
        }

        setUsers((previous) => [signedInUser, ...previous.filter((user) => user.id !== signedInUser.id)]);
        setCurrentUser(signedInUser);
        setAuthModalOpen(false);
        showToast(`მოგესალმებით, ${signedInUser.name}!`);
      } catch (error) {
        console.error('Authentication request failed:', error);
        showToast(error?.message || 'ოპერაცია ვერ შესრულდა. სცადეთ თავიდან.', 'error');
      }
    };

    return (
      <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
        <div className="bg-white w-full max-w-md rounded-3xl p-6 sm:p-7 shadow-2xl space-y-5">
          <div className="flex items-center justify-between">
            <BrandLogo compact />
            <button
              onClick={() => setAuthModalOpen(false)}
              className="p-2 rounded-xl bg-slate-100 text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div>
            <h2 className="text-xl font-black text-[#0F2537]">
              {authMode === 'login'
                ? 'ანგარიშზე შესვლა'
                : authMode === 'register'
                ? 'უფასო რეგისტრაცია'
                : authMode === 'update'
                ? 'ახალი პაროლის დაყენება'
                : 'პაროლის აღდგენა'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              იყიდე, გაცვალე და აჩუქე ნივთები სრულიად უფასოდ
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {authMode === 'register' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  სახელი და გვარი
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="მაგ: ანა გელაშვილი"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">ელ-ფოსტა</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.ge"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
              />
            </div>

            {authMode !== 'reset' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {authMode === 'update' ? 'ახალი პაროლი' : 'პაროლი'}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                />
              </div>
            )}

            {authMode === 'register' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ქალაქი</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                >
                  {CITIES.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white font-bold text-sm shadow-sm"
            >
              {authMode === 'login'
                ? 'შესვლა'
                : authMode === 'register'
                ? 'რეგისტრაცია'
                : authMode === 'update'
                ? 'ახალი პაროლის შენახვა'
                : 'აღდგენის ბმულის გაგზავნა'}
            </button>
          </form>

          {authMode !== 'update' && (
            <div className="flex items-center justify-between text-xs pt-1">
              {authMode === 'login' ? (
              <>
                <button
                  type="button"
                  onClick={() => setAuthMode('register')}
                  className="font-bold text-[#0F2537] hover:underline"
                >
                  არ გაქვთ ანგარიში? რეგისტრაცია
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode('reset')}
                  className="text-slate-500 hover:underline"
                >
                  პაროლის აღდგენა
                </button>
              </>
              ) : (
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  className="font-bold text-[#0F2537] hover:underline"
                >
                  უკვე გაქვთ ანგარიში? შესვლა
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  const ExchangeProposalModal = () => {
    const [offeredTitle, setOfferedTitle] = useState('');
    const [cashDiff, setCashDiff] = useState('');
    const [note, setNote] = useState('');

    if (!exchangeModalListing) return null;

    const myItems = activeListings.filter((l) => l.sellerId === currentUser?.id);

    const handleSendProposal = (e) => {
      e.preventDefault();
      if (!offeredTitle.trim()) {
        showToast('მიუთითეთ რა ნივთს სთავაზობთ გასაცვლელად', 'error');
        return;
      }
      startConversationAndSend(
        exchangeModalListing,
        note.trim() || `გთავაზობთ გაცვლას: ${offeredTitle}`,
        {
          offeredItemTitle: offeredTitle.trim(),
          cashDirection: cashDiff.trim() || 'თანხის დამატების გარეშე',
          status: 'pending'
        }
      );
      setExchangeModalListing(null);
    };

    return (
      <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
        <div className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-lg text-[#0F2537] flex items-center gap-2">
              <ArrowLeftRight className="w-5 h-5 text-[#F97316]" /> გაცვლის შეთავაზება
            </h3>
            <button
              onClick={() => setExchangeModalListing(null)}
              className="p-2 rounded-xl bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSendProposal} className="space-y-3.5">
            {myItems.length > 0 && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  აირჩიეთ თქვენი განცხადებიდან:
                </label>
                <select
                  onChange={(e) => setOfferedTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold"
                >
                  <option value="">-- აირჩიეთ ნივთი ან ჩაწერეთ ხელით --</option>
                  {myItems.map((item) => (
                    <option key={item.id} value={item.title}>
                      {item.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                რას სთავაზობთ გასაცვლელად? *
              </label>
              <input
                type="text"
                required
                value={offeredTitle}
                onChange={(e) => setOfferedTitle(e.target.value)}
                placeholder="მაგ: Nintendo Switch OLED + 2 თამაში"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                თანხის დამატება (არასავალდებულო)
              </label>
              <input
                type="text"
                value={cashDiff}
                onChange={(e) => setCashDiff(e.target.value)}
                placeholder="მაგ: ჩემი მხრიდან დავამატებ 150 ₾-ს"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">კომენტარი</label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="დამატებითი დეტალები..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white font-bold text-sm"
            >
              შეთავაზების გაგზავნა
            </button>
          </form>
        </div>
      </div>
    );
  };

  const ReportModal = () => {
    const [reason, setReason] = useState('არასწორი კატეგორია ან აღწერა');
    if (!reportModalListing) return null;

    return (
      <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
        <div className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-base text-[#0F2537] flex items-center gap-2">
              <Flag className="w-4 h-4 text-rose-500" /> განცხადების გასაჩივრება
            </h3>
            <button
              onClick={() => setReportModalListing(null)}
              className="p-1.5 rounded-lg bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-slate-600">
            განცხადება: <strong>{reportModalListing.title}</strong>
          </p>
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-semibold"
          >
            <option value="არასწორი კატეგორია ან აღწერა">არასწორი კატეგორია ან აღწერა</option>
            <option value="აკრძალული ნივთი (ავტო / უძრავი ქონება)">
              აკრძალული ნივთი (ავტო / უძრავი ქონება)
            </option>
            <option value="თაღლითობის ეჭვი ან ყალბი ფასი">თაღლითობის ეჭვი ან ყალბი ფასი</option>
            <option value="დუბლირებული განცხადება">დუბლირებული განცხადება</option>
          </select>
          <button
            onClick={() => {
              setReports((prev) => [
                {
                  id: `rep-${Date.now()}`,
                  listingId: reportModalListing.id,
                  listingTitle: reportModalListing.title,
                  reason,
                  reporterName: currentUser?.name || 'სტუმარი',
                  status: 'pending',
                  createdAt: new Date().toISOString()
                },
                ...prev
              ]);
              setReportModalListing(null);
              showToast('საჩივარი გაიგზავნა მოდერაციის გუნდთან');
            }}
            className="w-full py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold"
          >
            გაგზავნა
          </button>
        </div>
      </div>
    );
  };

  // ==========================================================================
  // MOBILE BOTTOM NAVIGATION BAR
  // ==========================================================================
  const MobileBottomNav = () => (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 px-2 py-1.5 flex items-center justify-around">
      <button
        onClick={() => setActivePage('home')}
        className={`flex flex-col items-center p-1.5 text-[10px] font-bold ${
          activePage === 'home' ? 'text-[#F97316]' : 'text-slate-500'
        }`}
      >
        <Home className="w-5 h-5 mb-0.5" />
        მთავარი
      </button>
      <button
        onClick={() => setActivePage('search')}
        className={`flex flex-col items-center p-1.5 text-[10px] font-bold ${
          activePage === 'search' ? 'text-[#F97316]' : 'text-slate-500'
        }`}
      >
        <Search className="w-5 h-5 mb-0.5" />
        ძიება
      </button>
      <button
        onClick={() => {
          if (!currentUser) {
            setAuthModalOpen(true);
            return;
          }
          setEditingListingId(null);
          setActivePage('create');
        }}
        className="flex flex-col items-center -mt-5"
      >
        <div className="w-12 h-12 rounded-2xl bg-[#F97316] text-white shadow-lg flex items-center justify-center">
          <Plus className="w-6 h-6 stroke-[2.5]" />
        </div>
        <span className="text-[10px] font-extrabold text-[#0F2537] mt-1">დამატება</span>
      </button>
      <button
        onClick={() => setActivePage('messages')}
        className={`relative flex flex-col items-center p-1.5 text-[10px] font-bold ${
          activePage === 'messages' ? 'text-[#F97316]' : 'text-slate-500'
        }`}
      >
        <MessageCircle className="w-5 h-5 mb-0.5" />
        ჩატი
        {unreadMessagesCount > 0 && (
          <span className="absolute top-1 right-2 w-4 h-4 rounded-full bg-[#F97316] text-white text-[9px] flex items-center justify-center">
            {unreadMessagesCount}
          </span>
        )}
      </button>
      <button
        onClick={() => {
          if (!currentUser) {
            setAuthModalOpen(true);
          } else {
            setActivePage('profile');
          }
        }}
        className={`flex flex-col items-center p-1.5 text-[10px] font-bold ${
          activePage === 'profile' ? 'text-[#F97316]' : 'text-slate-500'
        }`}
      >
        <User className="w-5 h-5 mb-0.5" />
        პროფილი
      </button>
    </nav>
  );

  // ==========================================================================
  // FOOTER COMPONENT
  // ==========================================================================
  const renderFooter = () => (
    <footer className="bg-[#0F2537] text-slate-300 border-t border-slate-800 pb-20 md:pb-10">
      <div className="max-w-7xl mx-auto px-4 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-white font-black text-lg">
            <span>გაცვლა</span>
            <span className="text-[#F97316]">⇄</span>
            <span>გამოცვლა</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            იპოვე, გაყიდე, გაცვალე. საქართველოს თანამედროვე P2P განცხადებების პლატფორმა, სადაც
            ყველაფერი უფასოა.
          </p>
        </div>

        <div>
          <h4 className="text-white font-bold text-sm mb-3">განცხადების ტიპები</h4>
          <ul className="space-y-2 text-xs">
            {Object.values(LISTING_TYPES).map((t) => (
              <li key={t.id}>
                <button
                  onClick={() => {
                    resetAllFilters();
                    setSelectedTypes([t.id]);
                    setActivePage('search');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#F97316] transition-colors"
                >
                  {t.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="text-white font-bold text-sm mb-3">პოპულარული ქალაქები</h4>
          <ul className="space-y-2 text-xs">
            {CITIES.slice(0, 5).map((c) => (
              <li key={c.id}>
                <button
                  onClick={() => {
                    resetAllFilters();
                    setSelectedCity(c.name);
                    setActivePage('search');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#F97316] transition-colors"
                >
                  {c.name}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="text-white font-bold text-sm mb-3">პლატფორმა და დოკუმენტაცია</h4>
          <ul className="space-y-2 text-xs">
            <li>
              <button
                onClick={() => {
                  setActivePage('docs');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-[#F97316] transition-colors"
              >
                PostgreSQL / Supabase SQL სქემა
              </button>
            </li>
            <li>
              <button
                onClick={() => {
                  setActivePage('admin');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-[#F97316] transition-colors"
              >
                ადმინისტრატორის პანელი
              </button>
            </li>
            <li className="text-slate-400">კონტაქტი: info@gacvla-gamocvla.ge</li>
          </ul>
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-4 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
        <span>© 2026 გაცვლა ⇄ გამოცვლა (Gacvla-Gamocvla). ყველა უფლება დაცულია.</span>
        <span>შექმნილია საქართველოსთვის 🇬🇪 • ყველაფერი უფასოდ</span>
      </div>
    </footer>
  );

  // ==========================================================================
  // ROOT LAYOUT RENDER
  // ==========================================================================
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#1E293B] font-sans antialiased flex flex-col justify-between">
      {renderHeader()}

      <main className="flex-1">
        {activePage === 'home' && renderHome()}
        {activePage === 'search' && renderSearch()}
        {activePage === 'details' && <ListingDetailsView />}
        {activePage === 'create' && <CreateListingWizard />}
        {activePage === 'messages' && <MessagingView />}
        {activePage === 'profile' && <ProfileDashboardView />}
        {activePage === 'admin' && <AdminDashboardView />}
        {activePage === 'docs' && <ArchitectureDocsView />}
      </main>

      {renderFooter()}
      <MobileBottomNav />

      {/* Modals */}
      <AuthModal />
      <ExchangeProposalModal />
      <ReportModal />

      {/* Toast Notification Banner */}
      {toast && (
        <div className="fixed bottom-20 md:bottom-6 right-4 z-50 max-w-sm bg-[#0F2537] text-white px-4 py-3 rounded-2xl shadow-xl border border-slate-700 flex items-center gap-2.5 text-xs sm:text-sm font-semibold animate-bounce">
          <span
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
              toast.type === 'error'
                ? 'bg-rose-500'
                : toast.type === 'info'
                ? 'bg-amber-400'
                : 'bg-emerald-400'
            }`}
          />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
