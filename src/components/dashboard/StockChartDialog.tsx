import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

interface StockChartDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stock: any;
}

const StockChartDialog = ({ open, onOpenChange, stock }: StockChartDialogProps) => {
  const [priceHistory, setPriceHistory] = useState<any[]>([]);

  useEffect(() => {
    if (open && stock) {
      fetchPriceHistory();
    }
  }, [open, stock]);

  const fetchPriceHistory = async () => {
    const { data, error } = await supabase
      .from("stock_prices_history")
      .select("*")
      .eq("stock_id", stock.id)
      .order("recorded_at", { ascending: true })
      .limit(50);

    if (!error && data) {
      const formatted = data.map((item) => ({
        time: new Date(item.recorded_at).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' } as any),
        price: parseFloat(item.price.toString()),
      }));
      setPriceHistory(formatted);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle dir="rtl">{stock?.name} - نمودار قیمت</DialogTitle>
        </DialogHeader>
        
        <div className="h-80">
          {priceHistory.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={priceHistory}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="price" stroke="hsl(var(--primary))" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              هنوز داده‌ای وجود ندارد
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default StockChartDialog;
