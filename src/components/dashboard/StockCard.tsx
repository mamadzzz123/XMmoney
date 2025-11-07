import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { TrendingUp, TrendingDown } from "lucide-react";
import StockChartDialog from "./StockChartDialog";

interface StockCardProps {
  stock: any;
  userQuantity: number;
  userAvgPrice: number;
  userId?: string;
  profile: any;
  onTransaction: () => void;
}

const StockCard = ({ stock, userQuantity, userAvgPrice, userId, profile, onTransaction }: StockCardProps) => {
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showChart, setShowChart] = useState(false);
  const { toast } = useToast();

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fa-IR').format(amount);
  };

  const profitLoss = userQuantity > 0 ? (stock.current_price - userAvgPrice) * userQuantity : 0;
  const profitLossPercent = userAvgPrice > 0 ? ((stock.current_price - userAvgPrice) / userAvgPrice) * 100 : 0;

  const handleBuy = async () => {
    if (!userId) return;

    const totalCost = stock.current_price * quantity;
    
    if (profile.balance < totalCost) {
      toast({
        title: "خطا",
        description: "موجودی کافی نیست",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      // Update or insert user stock
      const { data: existingStock } = await supabase
        .from("user_stocks")
        .select("*")
        .eq("user_id", userId)
        .eq("stock_id", stock.id)
        .single();

      if (existingStock) {
        const newQuantity = existingStock.quantity + quantity;
        const newAvgPrice = ((existingStock.avg_purchase_price * existingStock.quantity) + (stock.current_price * quantity)) / newQuantity;

        await supabase
          .from("user_stocks")
          .update({
            quantity: newQuantity,
            avg_purchase_price: newAvgPrice,
          })
          .eq("id", existingStock.id);
      } else {
        await supabase.from("user_stocks").insert({
          user_id: userId,
          stock_id: stock.id,
          quantity: quantity,
          avg_purchase_price: stock.current_price,
        });
      }

      // Update balance
      await supabase
        .from("profiles")
        .update({ balance: profile.balance - totalCost })
        .eq("id", userId);

      // Record transaction
      await supabase.from("transactions").insert({
        user_id: userId,
        transaction_type: "buy_stock",
        amount: totalCost,
        stock_id: stock.id,
        quantity: quantity,
        price_per_unit: stock.current_price,
      });

      toast({
        title: "موفق",
        description: "خرید با موفقیت انجام شد",
      });

      setQuantity(1);
      onTransaction();
    } catch (error: any) {
      toast({
        title: "خطا",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSell = async () => {
    if (!userId || userQuantity < quantity) {
      toast({
        title: "خطا",
        description: "تعداد سهام کافی نیست",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const { data: existingStock } = await supabase
        .from("user_stocks")
        .select("*")
        .eq("user_id", userId)
        .eq("stock_id", stock.id)
        .single();

      if (!existingStock) return;

      const newQuantity = existingStock.quantity - quantity;
      const totalRevenue = stock.current_price * quantity;

      if (newQuantity === 0) {
        await supabase
          .from("user_stocks")
          .delete()
          .eq("id", existingStock.id);
      } else {
        await supabase
          .from("user_stocks")
          .update({ quantity: newQuantity })
          .eq("id", existingStock.id);
      }

      await supabase
        .from("profiles")
        .update({ balance: profile.balance + totalRevenue })
        .eq("id", userId);

      await supabase.from("transactions").insert({
        user_id: userId,
        transaction_type: "sell_stock",
        amount: totalRevenue,
        stock_id: stock.id,
        quantity: quantity,
        price_per_unit: stock.current_price,
      });

      toast({
        title: "موفق",
        description: "فروش با موفقیت انجام شد",
      });

      setQuantity(1);
      onTransaction();
    } catch (error: any) {
      toast({
        title: "خطا",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Card className="p-4 hover:shadow-md transition-shadow cursor-pointer" onClick={() => setShowChart(true)}>
        <div className="space-y-3">
          <div className="flex justify-between items-start">
            <div dir="rtl">
              <h3 className="font-semibold text-lg">{stock.name}</h3>
              <p className="text-2xl font-bold text-primary mt-1">
                {formatCurrency(stock.current_price)} تومان
              </p>
            </div>
            
            {userQuantity > 0 && (
              <div dir="rtl" className="text-right">
                <p className="text-sm text-muted-foreground">دارایی شما</p>
                <p className="font-semibold">{userQuantity} سهم</p>
                <div className={`flex items-center gap-1 text-sm mt-1 ${profitLoss >= 0 ? 'text-success' : 'text-destructive'}`}>
                  {profitLoss >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                  <span>{formatCurrency(Math.abs(profitLoss))} ({profitLossPercent.toFixed(2)}%)</span>
                </div>
              </div>
            )}
          </div>

          {userId && (
            <div className="flex gap-2 items-center" onClick={(e) => e.stopPropagation()}>
              <Input
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-24"
                dir="rtl"
              />
              <Button
                onClick={handleBuy}
                disabled={loading}
                size="sm"
                className="flex-1"
              >
                خرید
              </Button>
              <Button
                onClick={handleSell}
                disabled={loading || userQuantity < quantity}
                size="sm"
                variant="outline"
                className="flex-1"
              >
                فروش
              </Button>
            </div>
          )}
        </div>
      </Card>

      <StockChartDialog
        open={showChart}
        onOpenChange={setShowChart}
        stock={stock}
      />
    </>
  );
};

export default StockCard;
