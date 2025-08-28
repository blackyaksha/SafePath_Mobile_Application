import { createClient } from "@supabase/supabase-js";
export const supabaseUrl = "https://yucnqqtyzpsqwixilbeu.supabase.co";
export const supabaseKey =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl1Y25xcXR5enBzcXdpeGlsYmV1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Mzk1OTg5MTgsImV4cCI6MjA1NTE3NDkxOH0.uRs-5fJrDnlXBnameJfkKFNtjT11mvkloN7IgyCFCO0";
export const supabase = createClient(supabaseUrl, supabaseKey);
