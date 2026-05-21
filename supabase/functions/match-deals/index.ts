import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

async function sendBuyerEmail(
  resendKey: string,
  toEmail: string,
  toName: string,
  dealTitle: string,
  dealCity: string,
  dealState: string,
  askingPrice: number,
  dealId: string,
  appUrl: string,
) {
  const formattedPrice = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(askingPrice);
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #f8fafc;">
      <div style="background: #0f172a; padding: 32px 40px; border-radius: 12px 12px 0 0;">
        <h1 style="color: #f59e0b; margin: 0; font-size: 22px; font-weight: 900; letter-spacing: -0.5px;">Anchor Property Group</h1>
        <p style="color: #94a3b8; margin: 4px 0 0; font-size: 13px;">New Deal Match Alert</p>
      </div>
      <div style="background: #ffffff; padding: 32px 40px; border-radius: 0 0 12px 12px; border: 1px solid #e2e8f0; border-top: none;">
        <p style="color: #1e293b; font-size: 16px; margin: 0 0 8px;">Hi ${toName},</p>
        <p style="color: #475569; font-size: 15px; line-height: 1.6; margin: 0 0 24px;">
          A new off-market deal just came in that matches your buying criteria. Here are the details:
        </p>
        <div style="background: #f1f5f9; border-radius: 10px; padding: 20px 24px; margin-bottom: 28px;">
          <p style="margin: 0 0 6px; font-size: 18px; font-weight: 700; color: #0f172a;">${dealTitle}</p>
          <p style="margin: 0 0 12px; color: #64748b; font-size: 14px;">${dealCity}, ${dealState}</p>
          <p style="margin: 0; font-size: 22px; font-weight: 900; color: #d97706;">${formattedPrice} <span style="font-size: 14px; font-weight: 400; color: #94a3b8;">asking price</span></p>
        </div>
        <p style="color: #475569; font-size: 14px; line-height: 1.6; margin: 0 0 28px;">
          Log in to your Anchor buyer dashboard to view full property details, comps, and photos — and let us know if you're interested.
        </p>
        <a href="${appUrl}" style="display: inline-block; background: #f59e0b; color: #0f172a; font-weight: 800; font-size: 15px; padding: 14px 32px; border-radius: 8px; text-decoration: none;">
          View Deal Now
        </a>
        <p style="color: #94a3b8; font-size: 12px; margin: 32px 0 0; line-height: 1.5;">
          You're receiving this because you have an active buyer profile on Anchor Property Group.<br>
          Questions? Reply to this email or contact us directly.
        </p>
      </div>
    </div>
  `;

  await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${resendKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: 'Anchor Property Group <deals@anchorpropertygroup.com>',
      to: [toEmail],
      subject: `New Deal Match: ${dealTitle} in ${dealCity}, ${dealState} — ${formattedPrice}`,
      html,
    }),
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { deal_id } = await req.json();
    if (!deal_id) {
      return new Response(JSON.stringify({ error: 'deal_id required' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: deal } = await supabase.from('deals').select('*').eq('id', deal_id).single();
    if (!deal) {
      return new Response(JSON.stringify({ error: 'Deal not found' }), {
        status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: criteriaList } = await supabase.from('buyer_criteria').select('*').eq('is_active', true);
    if (!criteriaList?.length) {
      return new Response(JSON.stringify({ matched: 0, deal_id }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const matchInserts: any[] = [];
    for (const c of criteriaList) {
      let ok = true;
      if (c.markets?.length > 0 && !c.markets.includes(deal.state)) ok = false;
      if (ok && c.property_types?.length > 0 && !c.property_types.includes(deal.property_type)) ok = false;
      if (ok && c.conditions?.length > 0 && !c.conditions.includes(deal.condition)) ok = false;
      if (ok && c.min_price > 0 && deal.asking_price < c.min_price) ok = false;
      if (ok && c.max_price > 0 && deal.asking_price > c.max_price) ok = false;
      if (ok && c.max_arv_percentage > 0 && deal.arv > 0 && Math.round((deal.asking_price / deal.arv) * 100) > c.max_arv_percentage) ok = false;
      if (ok) matchInserts.push({ deal_id: deal.id, buyer_id: c.buyer_id, criteria_id: c.id, status: 'notified', buyer_notified_at: new Date().toISOString() });
    }

    let count = 0;
    for (const m of matchInserts) {
      const { error } = await supabase.from('deal_matches').upsert(m, { onConflict: 'deal_id,buyer_id', ignoreDuplicates: true });
      if (!error) count++;
    }

    if (matchInserts.length > 0) {
      // In-app notifications
      await supabase.from('notifications').insert(
        matchInserts.map((m) => ({
          user_id: m.buyer_id,
          type: 'deal_match',
          title: 'New Deal Match!',
          message: `A deal matching your criteria just came in: "${deal.title}" in ${deal.city}, ${deal.state}.`,
          deal_id: deal.id,
          is_read: false,
        }))
      );

      // Email notifications via Resend (if API key is configured)
      const resendKey = Deno.env.get('RESEND_API_KEY');
      const appUrl = Deno.env.get('APP_URL') || Deno.env.get('SUPABASE_URL')?.replace('.supabase.co', '.app') || 'https://app.anchorpropertygroup.com';

      if (resendKey) {
        const buyerIds = matchInserts.map((m) => m.buyer_id);

        // Fetch buyer profiles
        const { data: buyerProfiles } = await supabase
          .from('profiles')
          .select('id, first_name, last_name')
          .in('id', buyerIds);

        // Fetch buyer emails from auth.users via admin API
        const profileMap: Record<string, { first_name: string; last_name: string }> = {};
        for (const p of buyerProfiles || []) {
          profileMap[p.id] = { first_name: p.first_name, last_name: p.last_name };
        }

        // Use admin listUsers to get emails
        const emailJobs: Promise<void>[] = [];
        for (const buyerId of buyerIds) {
          const { data: userResp } = await supabase.auth.admin.getUserById(buyerId);
          const email = userResp?.user?.email;
          if (!email) continue;

          const profile = profileMap[buyerId];
          const name = profile ? `${profile.first_name} ${profile.last_name}`.trim() : 'there';

          emailJobs.push(
            sendBuyerEmail(
              resendKey,
              email,
              name,
              deal.title,
              deal.city,
              deal.state,
              deal.asking_price,
              deal.id,
              appUrl,
            ).catch((err) => {
              console.error(`Failed to send email to ${email}:`, err);
            })
          );
        }

        EdgeRuntime.waitUntil(Promise.all(emailJobs));
      }
    }

    if (count > 0) {
      await supabase.from('deals').update({ status: 'matched', updated_at: new Date().toISOString() }).eq('id', deal.id);
      await supabase.from('notifications').insert({
        user_id: deal.wholesaler_id,
        type: 'deal_match',
        title: `${count} buyer${count > 1 ? 's' : ''} matched!`,
        message: `Your deal "${deal.title}" was matched to ${count} cash buyer${count > 1 ? 's' : ''}.`,
        deal_id: deal.id,
        is_read: false,
      });
    }

    return new Response(JSON.stringify({ matched: count, deal_id }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
