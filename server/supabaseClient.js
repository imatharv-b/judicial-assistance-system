const { createClient } = require('@supabase/supabase-js');
const WebSocket = require('ws');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.warn('⚠️ SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required to connect to Supabase.');
}

// Pass WebSocket implementation explicitly for Node < 22
const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co', 
  supabaseKey || 'placeholder',
  {
    global: {
      fetch: fetch
    },
    auth: {
      persistSession: false
    },
    realtime: {
      transport: WebSocket
    }
  }
);

module.exports = supabase;
