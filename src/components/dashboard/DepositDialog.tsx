import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface DepositDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: any;
  onSuccess: () => void;
}

const DepositDialog = ({ open, onOpenChange, profile, onSuccess }: DepositDialogProps) => {
  const [amount, setAmount] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleDeposit = async () => {
    const depositAmount = parseFloat(amount);

    if (isNaN(depositAmount) || depositAmount <= 0) {
      toast({
        title: "خطا",
        description: "مبلغ وارد شده نامعتبر است",
        variant: "destructive",
      });
      return;
    }

    if (depositAmount > 100000) {
      toast({
        title: "خطا",
        description: "حداکثر مبلغ شارژ روزانه 100,000 تومان است",
        variant: "destructive",
      });
      return;
    }

    if (!agreed) {
      toast({
        title: "خطا",
        description: "لطفا شرایط را بپذیرید",
        variant: "destructive",
      });
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    if (profile.last_deposit_date === today) {
      toast({
        title: "خطا",
        description: "شما امروز قبلا شارژ کرده‌اید",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      await supabase
        .from("profiles")
        .update({
          balance: profile.balance + depositAmount,
          last_deposit_date: today,
        })
        .eq("id", profile.id);

      await supabase.from("transactions").insert({
        user_id: profile.id,
        transaction_type: "deposit",
        amount: depositAmount,
      });

      toast({
        title: "موفق",
        description: "حساب شما با موفقیت شارژ شد",
      });

      setAmount("");
      setAgreed(false);
      onOpenChange(false);
      onSuccess();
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle dir="rtl">شارژ حساب</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4" dir="rtl">
          <div className="space-y-2">
            <Label htmlFor="amount">مبلغ (تومان)</Label>
            <Input
              id="amount"
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="مبلغ مورد نظر را وارد کنید"
              max={100000}
              dir="rtl"
            />
            <p className="text-xs text-muted-foreground">
              حداکثر 100,000 تومان در روز
            </p>
          </div>

          <div className="flex items-start space-x-2 space-x-reverse">
            <input
              type="checkbox"
              id="deposit-terms"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-1"
            />
            <Label htmlFor="deposit-terms" className="text-sm cursor-pointer">
              شرایط بازگرداندن مقدار شارژ حساب را به M میپذیرم
            </Label>
          </div>

          <Button
            onClick={handleDeposit}
            className="w-full"
            disabled={loading}
          >
            {loading ? "در حال پردازش..." : "شارژ حساب"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DepositDialog;
