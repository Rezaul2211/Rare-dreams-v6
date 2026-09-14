const { createClient } = require('@supabase/supabase-js');
const SUPABASE_URL = 'https://raqjssulymtgbeywdbjo.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJhcWpzc3VseW10Z2JleXdkYmpvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkxMDA1MTIsImV4cCI6MjA5NDY3NjUxMn0.mnEwOHMM0vRjg54dvX5LIX56lshaRbiPUNVMPrTp4xo';
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function doSignup() {
  const { data, error } = await supabase.auth.signUp({
    email: 'xmrezaul.karim998@gmail.com',
    password: 'password123',
    options: { data: { full_name: 'Admin User' } }
  });
  console.log("Signup:", data, error?.message);
}
doSignup();
