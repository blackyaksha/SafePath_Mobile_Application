import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { chromium } from 'https://deno.land/x/puppeteer@16.2.0/mod.ts'

serve(async (req) => {
  try {
    // Initialize Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Launch browser
    const browser = await chromium.launch({ args: ['--no-sandbox'] });
    const page = await browser.newPage();

    // Navigate to the page
    await page.goto('https://app.iriseup.ph/sensor_networks');
    await page.waitForSelector('table tbody tr');

    // Extract data
    const sensorData = await page.evaluate(() => {
      const rows = document.querySelectorAll('table tbody tr');
      return Array.from(rows).map(row => {
        const cols = row.querySelectorAll('td');
        const currentLvl = cols[3]?.textContent?.trim().replace('m', '') || '0';
        
        return {
          sensor_name: cols[0]?.textContent?.trim() || '',
          obs_time: cols[1]?.textContent?.trim() || '',
          normal_lvl: cols[2]?.textContent?.trim() || '',
          current_lvl: parseInt(parseFloat(currentLvl) * 100),
          description: cols[4]?.textContent?.trim() || 'N/A'
        };
      });
    });

    await browser.close();

    // Update Supabase
    if (sensorData.length > 0) {
      const { error } = await supabaseClient
        .from('sensors')
        .upsert(sensorData);

      if (error) throw error;
    }

    return new Response(
      JSON.stringify({ success: true, message: 'Sensors updated', count: sensorData.length }),
      { headers: { 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { 
        headers: { 'Content-Type': 'application/json' },
        status: 500
      }
    );
  }
}) 