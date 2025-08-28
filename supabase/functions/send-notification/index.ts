import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Get the request body
    const { routeId, title, body, userId, pushToken } = await req.json()

    // Validate environment variables
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL')
    const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')
    const EXPO_ACCESS_TOKEN = Deno.env.get('EXPO_ACCESS_TOKEN')
    
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !EXPO_ACCESS_TOKEN) {
      throw new Error('Missing required environment variables')
    }

    let pushTokenToUse = pushToken;

    // If no direct push token provided, try to get it from the database
    if (!pushTokenToUse) {
      const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

      // Get user's push token
      const { data: userDevice, error: userError } = await supabase
        .from('user_devices')
        .select('push_token')
        .eq('user_id', userId)
        .single()

      if (userError) throw userError
      if (!userDevice?.push_token) {
        throw new Error('No push token found for user')
      }

      pushTokenToUse = userDevice.push_token;
    }

    // Send push notification using Expo's push notification service
    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Accept-Encoding': 'gzip, deflate',
        'Authorization': `Bearer ${EXPO_ACCESS_TOKEN}`,
      },
      body: JSON.stringify({
        to: pushTokenToUse,
        sound: 'default',
        title: title,
        body: body,
        data: { routeId },
        priority: 'high',
        badge: 1,
        _displayInForeground: true,
        android: {
          channelId: 'default',
          priority: 'high',
          vibrate: [0, 250, 250, 250],
          color: '#4CAF50',
        },
        ios: {
          sound: true,
          badge: 1,
          interruptionLevel: 'timeSensitive',
        },
      }),
    })

    if (!response.ok) {
      const errorBody = await response.text()
      throw new Error(`HTTP ${response.status}: ${errorBody}`)
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Notification sent successfully'
      }),
      {
        headers: { 
          ...corsHeaders,
          'Content-Type': 'application/json' 
        }
      }
    )
  } catch (error) {
    console.error('Server error:', error)
    return new Response(
      JSON.stringify({ 
        success: false,
        error: error.message 
      }),
      { 
        status: 500,
        headers: { 
          ...corsHeaders,
          'Content-Type': 'application/json' 
        } 
      }
    )
  }
}) 