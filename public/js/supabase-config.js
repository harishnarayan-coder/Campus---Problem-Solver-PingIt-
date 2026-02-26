// Supabase Configuration
// The client is initialized from the server's /api/config endpoint

var supabaseClient = null;

async function initSupabase() {
    try {
        const res = await fetch('/api/config');
        const config = await res.json();

        if (!config.supabaseUrl || config.supabaseUrl === '' || config.supabaseUrl.includes('your-project-id')) {
            console.warn('⚠️ Supabase not configured. Running in demo mode.');
            window.DEMO_MODE = true;
            return null;
        }

        supabaseClient = window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey);
        window.DEMO_MODE = false;
        console.log('✅ Supabase connected');
        return supabaseClient;
    } catch (err) {
        console.warn('⚠️ Could not connect to Supabase. Running in demo mode.', err);
        window.DEMO_MODE = true;
        return null;
    }
}
