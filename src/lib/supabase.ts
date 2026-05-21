import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY environment variables. Set them in Netlify → Site settings → Environment variables.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type UserRole = 'wholesaler' | 'buyer' | 'admin';

export interface Profile {
  id: string;
  role: UserRole;
  first_name: string;
  last_name: string;
  company_name: string;
  phone: string;
  email: string;
  bio: string;
  avatar_url: string;
  created_at: string;
  updated_at: string;
}

export interface BuyerCriteria {
  id: string;
  buyer_id: string;
  markets: string[];
  property_types: string[];
  min_price: number;
  max_price: number;
  min_beds: number;
  max_beds: number;
  min_baths: number;
  max_baths: number;
  conditions: string[];
  max_arv_percentage: number;
  notes: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Deal {
  id: string;
  wholesaler_id: string;
  title: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  asking_price: number;
  arv: number;
  assignment_fee: number;
  bedrooms: number;
  bathrooms: number;
  square_feet: number;
  year_built: number;
  property_type: string;
  condition: string;
  description: string;
  comps: string;
  repair_estimate: number;
  status: string;
  created_at: string;
  updated_at: string;
  photos?: DealPhoto[];
  wholesaler?: Profile;
}

export interface DealPhoto {
  id: string;
  deal_id: string;
  url: string;
  storage_path: string | null;
  caption: string;
  sort_order: number;
  created_at: string;
}

export interface DealComp {
  id: string;
  deal_id: string;
  address: string;
  sale_price: number;
  sqft: number | null;
  sold_date: string | null;
  notes: string;
  sort_order: number;
  created_at: string;
}

export type DealStatus = 'submitted' | 'matched' | 'under_contract' | 'closed';

export const DEAL_STATUS_LABELS: Record<DealStatus, string> = {
  submitted: 'Submitted',
  matched: 'Matched',
  under_contract: 'Under Contract',
  closed: 'Closed',
};

export const DEAL_STATUS_COLORS: Record<DealStatus, string> = {
  submitted: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  matched: 'bg-gold-500/20 text-gold-300 border-gold-500/30',
  under_contract: 'bg-green-500/20 text-green-300 border-green-500/30',
  closed: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
};

export interface DealMatch {
  id: string;
  deal_id: string;
  buyer_id: string;
  criteria_id: string | null;
  status: string;
  buyer_notified_at: string | null;
  wholesaler_notified_at: string | null;
  created_at: string;
  updated_at: string;
  deal?: Deal;
  buyer?: Profile;
}

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  deal_id: string | null;
  is_read: boolean;
  created_at: string;
}

export interface WholesalerAgreement {
  id: string;
  wholesaler_id: string;
  deal_id: string;
  agreement_text: string;
  full_name_signed: string;
  ip_address: string | null;
  signed_at: string;
  created_at: string;
}

export const FEE_AGREEMENT_TEMPLATE = (
  wholesalerName: string,
  dealTitle: string,
  dealAddress: string,
  assignmentFee: number
) => `FEE AGREEMENT — ANCHOR PROPERTY GROUP

This Fee Agreement ("Agreement") is entered into electronically on the date signed below between:

  Wholesaler: ${wholesalerName}
  Anchor Property Group ("Company")

DEAL INFORMATION:
  Property: ${dealTitle}
  Address: ${dealAddress}
  Assignment Fee: ${new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(assignmentFee)}
  Company Fee (15%): ${new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(Math.round(assignmentFee * 0.15))}

TERMS AND CONDITIONS:

1. REFERRAL FEE. In consideration for Anchor Property Group providing access to matched cash buyer contact information for the above-referenced property, Wholesaler agrees to pay Anchor Property Group a referral fee equal to fifteen percent (15%) of the total assignment fee collected upon the closing of any transaction arising from introductions made through the Anchor Property Group platform.

2. PAYMENT. The referral fee shall be due and payable at the time of closing. Wholesaler agrees to notify Anchor Property Group no less than 48 hours prior to closing and to remit payment directly to Anchor Property Group at or before the closing date.

3. BUYER INTRODUCTION. The buyer contact information provided through this platform is confidential and may only be used for the purposes of completing the transaction described herein. Wholesaler agrees not to share this information with any third party.

4. ELECTRONIC SIGNATURE. By typing their full legal name below, Wholesaler acknowledges they have read, understood, and agree to be legally bound by the terms of this Agreement. This electronic signature has the same legal effect as a handwritten signature.

5. GOVERNING LAW. This Agreement shall be governed by the laws of the state in which the property is located.`;

export const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);

export const US_STATES = [
  'AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA',
  'KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ',
  'NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT',
  'VA','WA','WV','WI','WY',
];

export const PROPERTY_TYPES = [
  { value: 'single_family', label: 'Single Family' },
  { value: 'multi_family', label: 'Multi Family' },
  { value: 'condo', label: 'Condo' },
  { value: 'townhouse', label: 'Townhouse' },
  { value: 'commercial', label: 'Commercial' },
  { value: 'land', label: 'Land' },
  { value: 'other', label: 'Other' },
];

export const CONDITIONS = [
  { value: 'excellent', label: 'Excellent' },
  { value: 'good', label: 'Good' },
  { value: 'fair', label: 'Fair' },
  { value: 'poor', label: 'Poor' },
  { value: 'teardown', label: 'Teardown' },
];
