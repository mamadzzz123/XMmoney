import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Fetch all active stocks
    const { data: stocks, error: stocksError } = await supabase
      .from('stocks')
      .select('*')
      .eq('is_active', true);

    if (stocksError) throw stocksError;

    // Update each stock price
    for (const stock of stocks) {
      // Calculate price change based on volatility
      const volatility = stock.price_volatility || 1.0;
      const maxChange = 1000; // Maximum change per update
      const changeAmount = (Math.random() - 0.5) * 2 * maxChange * volatility;
      
      let newPrice = stock.current_price + changeAmount;
      
      // Ensure price doesn't go below 500 or above 5000
      newPrice = Math.max(500, Math.min(5000, newPrice));

      // Update stock price
      const { error: updateError } = await supabase
        .from('stocks')
        .update({ current_price: newPrice })
        .eq('id', stock.id);

      if (updateError) {
        console.error(`Error updating stock ${stock.id}:`, updateError);
        continue;
      }

      // Record price history
      const { error: historyError } = await supabase
        .from('stock_prices_history')
        .insert({
          stock_id: stock.id,
          price: newPrice,
        });

      if (historyError) {
        console.error(`Error recording price history for stock ${stock.id}:`, historyError);
      }
    }

    return new Response(
      JSON.stringify({ success: true, updated: stocks.length }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
