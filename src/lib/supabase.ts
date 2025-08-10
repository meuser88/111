import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Generate UID in XC-XXX format
export const generateUID = (tokenNumber: number): string => {
  return `XC-${tokenNumber.toString().padStart(3, '0')}`;
};

// Generate QR code data
export const generateQRData = (uid: string, visitId: string): string => {
  return JSON.stringify({ uid, visitId, clinicCode: 'XC', timestamp: Date.now() });
};

// Parse QR code data
export const parseQRData = (qrData: string): { uid: string; visitId: string } | null => {
  try {
    const parsed = JSON.parse(qrData);
    if (parsed.uid && parsed.visitId && parsed.clinicCode === 'XC') {
      return { uid: parsed.uid, visitId: parsed.visitId };
    }
    return null;
  } catch {
    // Try to extract UID from plain text
    const uidMatch = qrData.match(/XC-\d{3}/);
    if (uidMatch) {
      return { uid: uidMatch[0], visitId: '' };
    }
    return null;
  }
};

// Update queue summary - now handled by database trigger
export const updateQueueSummary = async () => {
  // The database trigger automatically updates queue summary
  // This function is kept for compatibility but does nothing
  return Promise.resolve();
};

// Get next token number for today
export const getNextTokenNumber = async (): Promise<number> => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const { data, error } = await supabase
      .from('visits')
      .select('token_number')
      .gte('created_at', `${today}T00:00:00.000Z`)
      .lt('created_at', `${today}T23:59:59.999Z`)
      .order('token_number', { ascending: false })
      .limit(1);

    if (error) throw error;
    
    return data && data.length > 0 ? data[0].token_number + 1 : 1;
  } catch (error) {
    console.error('Error getting next token number:', error);
    return 1;
  }
};