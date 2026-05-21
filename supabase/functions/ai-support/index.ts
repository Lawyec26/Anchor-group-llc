import Anthropic from 'npm:@anthropic-ai/sdk@0.27.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

const SYSTEM_PROMPT = `You are a helpful support assistant for Anchor Property Group, a wholesale real estate disposition (dispo) network.

About Anchor Property Group:
- We connect real estate wholesalers with vetted cash buyers who are ready to close
- Wholesalers submit deals with full property details, photos, comps, ARV, and assignment fee
- Our platform automatically matches deals to cash buyers based on their buy criteria (market, price range, property type, condition, ARV %)
- Both parties are notified within 48 hours of a match
- We have 1,500+ active cash buyers across the country
- We charge wholesalers 15% of the assignment fee upon closing (only when a deal closes)
- Buyer membership is free
- Deals are never shared publicly — everything is private and invite-only

Contact information:
- Owner: Carson Lawyer
- Phone: (812) 972-8212
- Email: anchorgroup02@gmail.com

How the platform works:
1. Wholesalers sign up, submit a deal with full details and comps
2. Our engine matches the deal to buyers with matching criteria
3. Both are notified instantly — buyers via email and in-app notifications
4. Wholesaler signs a fee agreement to unlock buyer contact info
5. Wholesaler and buyer connect directly to close the deal

Common questions you can help with:
- How to sign up as a wholesaler or cash buyer
- How the matching algorithm works
- What information is required to submit a deal
- What comps are needed (at least 2 comparable sales with address and price)
- How the 15% fee works and when it's due
- How to set up buy criteria as a buyer
- How notifications work
- Password reset and account issues

Always be friendly, professional, and concise. If you cannot answer something, direct them to contact Carson at anchorgroup02@gmail.com or (812) 972-8212.`;

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
    if (!apiKey) {
      return new Response(JSON.stringify({
        reply: "Our AI assistant is not fully set up yet. For support, please contact Carson directly at anchorgroup02@gmail.com or call (812) 972-8212.",
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { messages } = await req.json();
    if (!messages || !Array.isArray(messages)) {
      return new Response(JSON.stringify({ error: 'messages array required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const client = new Anthropic({ apiKey });

    const response = await client.messages.create({
      model: 'claude-sonnet-4-5',
      max_tokens: 600,
      system: SYSTEM_PROMPT,
      messages: messages.map((m: { role: string; content: string }) => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      })),
    });

    const reply = response.content[0].type === 'text' ? response.content[0].text : '';

    return new Response(JSON.stringify({ reply }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('AI support error:', err);
    return new Response(JSON.stringify({
      reply: "Sorry, I'm having trouble right now. Please contact Carson at anchorgroup02@gmail.com or (812) 972-8212.",
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
