import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.8";
import webpush from "https://esm.sh/web-push@3.6.7";

// Public and Private VAPID keys for Web Push
const VAPID_PUBLIC_KEY = Deno.env.get("VAPID_PUBLIC_KEY") || "BDa6JUFB_Um0OUPJxaFZUxwOxRaAGBrzsD0lemYYeZmKD45lsbpbieaA66x35A3RaRK9tfK4eQ33z5OAsHlpRYs";
const VAPID_PRIVATE_KEY = Deno.env.get("VAPID_PRIVATE_KEY") || "16k69Uf8AFtVvrGKa8wlA5q2ihOoZqtG7QYQNbXXH28";
const VAPID_SUBJECT = Deno.env.get("VAPID_SUBJECT") || "mailto:admin@raredreamsbd.com";

// Configure web-push with VAPID details
webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req: Request) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const payload = await req.json();
    console.log("notify-admin function triggered with payload:", JSON.stringify(payload));

    // Support both direct invocation and Supabase Database Webhook payloads (type === 'INSERT')
    const orderRecord = payload.record || payload.order || payload;
    const orderId = orderRecord.id || orderRecord.order_number || `RD-${Date.now()}`;
    const customerName = orderRecord.customer_name || "সম্মানিত গ্রাহক";
    const customerPhone = orderRecord.customer_phone || "";
    const total = orderRecord.total || orderRecord.subtotal || 0;
    const district = orderRecord.customer_city || orderRecord.district || "বাংলাদেশ";

    // Initialize Supabase Admin client
    const supabaseAdmin = createClient(
      SUPABASE_URL || "https://ijopjjhqznggyiwzgoce.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY || "sb_publishable_bEiyoxRI1qpBddh7McHnyQ_pPCJkL0m"
    );

    // Retrieve active push subscriptions from site_settings table
    const { data: settingsRow, error: dbError } = await supabaseAdmin
      .from("site_settings")
      .select("data")
      .eq("key", "admin_push_subscriptions")
      .maybeSingle();

    if (dbError) {
      console.error("Failed to query site_settings:", dbError);
    }

    const subscriptionsList = (settingsRow?.data as Array<any>) || [];
    console.log(`Found ${subscriptionsList.length} total registered push subscriptions.`);

    if (subscriptionsList.length === 0) {
      return new Response(
        JSON.stringify({
          success: true,
          delivered: 0,
          message: "No push subscriptions found in site_settings.",
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
      );
    }

    // Format Push Notification Content
    const pushNotificationPayload = JSON.stringify({
      title: `🛍️ নতুন অর্ডার: ৳${Number(total).toLocaleString("bn-BD")}`,
      body: `${customerName} (${customerPhone || "N/A"}) • ${district}\nঅর্ডার #${orderId}`,
      icon: "/pwa-192x192.png",
      badge: "/favicon-32x32.png",
      url: `/admin/orders?search=${encodeURIComponent(orderId)}`,
      orderId: String(orderId),
      tag: `order_${orderId}`,
      timestamp: Date.now(),
    });

    let deliveredCount = 0;
    const failedEndpoints: string[] = [];

    // Send push notification to all admin subscriptions concurrently
    await Promise.allSettled(
      subscriptionsList.map(async (item: any) => {
        const sub = item.subscription || item;
        if (!sub || !sub.endpoint) return;

        try {
          await webpush.sendNotification(sub, pushNotificationPayload, {
            urgency: "high",
            TTL: 86400,
          });
          deliveredCount++;
        } catch (err: any) {
          console.error(`Push delivery failed for endpoint: ${sub.endpoint.slice(0, 45)}... Error:`, err.message);
          if (err.statusCode === 410 || err.statusCode === 404) {
            // Subscription is no longer valid or has expired
            failedEndpoints.push(sub.endpoint);
          }
        }
      })
    );

    // Clean up expired or invalid subscriptions if any were detected
    if (failedEndpoints.length > 0) {
      const activeSubscriptions = subscriptionsList.filter(
        (item: any) => !failedEndpoints.includes(item?.subscription?.endpoint || item?.endpoint)
      );
      await supabaseAdmin.from("site_settings").upsert({
        key: "admin_push_subscriptions",
        data: activeSubscriptions,
        updated_at: new Date().toISOString(),
      });
      console.log(`Cleaned up ${failedEndpoints.length} expired subscriptions.`);
    }

    return new Response(
      JSON.stringify({
        success: true,
        orderId,
        totalSubscribers: subscriptionsList.length,
        delivered: deliveredCount,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
    );
  } catch (error: any) {
    console.error("Error in notify-admin Edge Function:", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || "Internal server error in notify-admin Edge Function",
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
    );
  }
});
