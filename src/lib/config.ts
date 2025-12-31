// Single Gym Configuration
// This is your gym's configuration - customize it here

export const GYM_CONFIG = {
  // Gym ID from database - set this after creating your gym
  // or use the environment variable NEXT_PUBLIC_GYM_ID
  gymId: process.env.NEXT_PUBLIC_GYM_ID || '',
  
  // Unique gym identifier - DO NOT CHANGE after setup
  // This is used for the static QR code
  gymCode: 'GYMCORE-2024-MAIN',
  
  // Your gym's name
  name: 'My Fitness Gym',
  
  // Contact information
  email: 'contact@myfitnessgym.com',
  phone: '+1 (555) 123-4567',
  address: '123 Fitness Street, Gym City, GC 12345',
  
  // Operating hours (displayed on member app)
  hours: {
    monday: '6:00 AM - 10:00 PM',
    tuesday: '6:00 AM - 10:00 PM',
    wednesday: '6:00 AM - 10:00 PM',
    thursday: '6:00 AM - 10:00 PM',
    friday: '6:00 AM - 9:00 PM',
    saturday: '8:00 AM - 6:00 PM',
    sunday: '8:00 AM - 4:00 PM',
  },
  
  // Default subscription plans
  defaultPlans: [
    { name: 'Monthly', price: 50, billingCycle: 'monthly' as const },
    { name: 'Quarterly', price: 135, billingCycle: 'quarterly' as const },
    { name: 'Yearly', price: 480, billingCycle: 'yearly' as const },
  ],
  
  // Currency settings
  currency: {
    code: 'INR',
    symbol: '₹',
    locale: 'en-IN',
  },
  
  // Branding
  branding: {
    primaryColor: '#dc2626', // Red-600
    logo: '/logo.png', // Place your logo in public folder
  },
};

// Generate static QR payload
export function getGymQRPayload(): string {
  return JSON.stringify({
    type: 'GYMCORE_CHECKIN',
    gymCode: GYM_CONFIG.gymCode,
    gymName: GYM_CONFIG.name,
  });
}

// Validate scanned QR data
export function validateGymQR(qrData: string): { valid: boolean; error?: string } {
  try {
    const data = JSON.parse(qrData);
    if (data.type !== 'GYMCORE_CHECKIN') {
      return { valid: false, error: 'Invalid QR code type' };
    }
    if (data.gymCode !== GYM_CONFIG.gymCode) {
      return { valid: false, error: 'QR code is for a different gym' };
    }
    return { valid: true };
  } catch {
    return { valid: false, error: 'Invalid QR code format' };
  }
}

// Format currency helper
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat(GYM_CONFIG.currency.locale, {
    style: 'currency',
    currency: GYM_CONFIG.currency.code,
  }).format(amount);
}
