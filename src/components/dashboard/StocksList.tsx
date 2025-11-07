import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import StockCard from "./StockCard";

interface Stock {
  id: string;
  name: string;
  current_price: number;
  price_volatility: number;
}

interface StocksListProps {
  userId?: string;
  profile: any;
  onBalanceUpdate: () => void;
}

const StocksList = ({ userId, profile, onBalanceUpdate }: StocksListProps) => {
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [userStocks, setUserStocks] = useState<any[]>([]);

  useEffect(() => {
    fetchStocks();
    if (userId) {
      fetchUserStocks();
    }
  }, [userId]);

  useEffect(() => {
    const channel = supabase
      .channel('stocks-changes')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'stocks',
        },
        (payload) => {
          setStocks((current) =>
            current.map((stock) =>
              stock.id === payload.new.id ? { ...stock, ...payload.new } : stock
            )
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchStocks = async () => {
    const { data, error } = await supabase
      .from("stocks")
      .select("*")
      .eq("is_active", true)
      .order("name");

    if (!error && data) {
      setStocks(data);
    }
  };

  const fetchUserStocks = async () => {
    const { data, error } = await supabase
      .from("user_stocks")
      .select("*, stocks(*)")
      .eq("user_id", userId!);

    if (!error && data) {
      setUserStocks(data);
    }
  };

  const getUserStockQuantity = (stockId: string) => {
    const userStock = userStocks.find((us) => us.stock_id === stockId);
    return userStock?.quantity || 0;
  };

  const getUserStockAvgPrice = (stockId: string) => {
    const userStock = userStocks.find((us) => us.stock_id === stockId);
    return userStock?.avg_purchase_price || 0;
  };

  return (
    <Card className="shadow-md">
      <CardHeader>
        <CardTitle dir="rtl">سهام‌های فعال</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4">
          {stocks.map((stock) => (
            <StockCard
              key={stock.id}
              stock={stock}
              userQuantity={getUserStockQuantity(stock.id)}
              userAvgPrice={getUserStockAvgPrice(stock.id)}
              userId={userId}
              profile={profile}
              onTransaction={() => {
                fetchUserStocks();
                onBalanceUpdate();
              }}
            />
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default StocksList;
