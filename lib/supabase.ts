import { createClient } from '@supabase/supabase-js';

let supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://jqzwqctbyzbmrngmklno.supabase.co';
supabaseUrl = supabaseUrl.replace(/\/rest\/v1\/?$/, ''); // Remove /rest/v1/ if user accidentally included it

const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpxendxY3RieXpibXJuZ21rbG5vIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg4OTIyNzAsImV4cCI6MjA5NDQ2ODI3MH0.oK3MbXzROYIITzGqGBtRalhPn92wWlDXxMmqdxyjWJg';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
