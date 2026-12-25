import { z } from 'zod';

const passwordRule = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Must include an uppercase letter')
  .regex(/[a-z]/, 'Must include a lowercase letter')
  .regex(/[0-9]/, 'Must include a number');

const phoneRule = z
  .string()
  .trim()
  .max(25, 'Phone number must not exceed 25 characters')
  .refine(
    (val) => {
      if (!val) return true;
      const digits = val.replace(/\D/g, '');
      return /^\+?[0-9\s().-]+$/.test(val) && digits.length >= 7 && digits.length <= 15;
    },
    { message: 'Enter a valid phone number (7–15 digits)' }
  )
  .optional()
  .default('');

export const registerFormSchema = z
  .object({
    name: z.string().trim().min(2, 'Full name is required (min 2 characters)').max(100),
    email: z.string().trim().email('Enter a valid email address'),
    phone: phoneRule,
    password: passwordRule,
    confirmPassword: z.string().min(1, 'Please confirm your password'),
    preferredLanguage: z.enum(['en', 'ta']).default('en'),
    role: z.enum(['citizen', 'volunteer', 'police', 'ambulance', 'rescue']),
    serviceArea: z.string().trim().max(120).optional().default(''),
    department: z.string().trim().max(120).optional().default(''),
    badgeReference: z.string().trim().max(80).optional().default(''),
    certificationsText: z.string().trim().max(300).optional().default(''),
    acceptedTerms: z.literal(true, {
      errorMap: () => ({ message: 'You must accept the terms and privacy notice' }),
    }),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const loginFormSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const emergencyRequestFormSchema = z.object({
  category: z.enum(['food', 'water', 'shelter', 'medical', 'rescue', 'police', 'other']),
  description: z.string().trim().min(5, 'Please provide at least 5 characters').max(1200),
  approximateLocation: z.string().trim().min(2, 'Approximate location is required').max(200),
});

export const resourceFormSchema = z.object({
  category: z.enum(['food', 'water', 'shelter', 'medical', 'other']),
  title: z.string().trim().min(2, 'Title is required').max(120),
  quantity: z.coerce.number().min(0, 'Quantity must be 0 or greater'),
  unit: z.string().trim().min(1, 'Unit is required').max(40),
  description: z.string().trim().max(600).optional().default(''),
  approximateLocation: z.string().trim().min(2, 'Location is required').max(200),
  availabilityStatus: z.enum(['available', 'limited', 'depleted']).default('available'),
});
