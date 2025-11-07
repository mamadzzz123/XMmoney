import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface WithdrawDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: any;
  onSuccess: () => void;
}

const WithdrawDialog = ({ open, onOpenChange, profile, onSuccess }: WithdrawDialogProps) => {
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleWithdraw = async () => {
    const withdrawAmount = parseFloat(amount);

    if (isNaN(withdrawAmount) || withdrawAmount <= 0) {
      toast({
        title: "خطا",
        description: "مبلغ وارد شده نامعتبر است",
        variant: "destructive",
      });
      return;
    }

    if (profile.balance < 300000) {
      toast({
        title: "خطا",
        description: "برای برداشت، موجودی شما باید حداقل 300,000 تومان باشد",
        variant: "destructive",
      });
      return;
    }

    if (withdrawAmount > profile.balance) {
      toast({
        title: "خطا",
        description: "مبلغ برداشت از موجودی شما بیشتر است",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      await supabase
        .from("profiles")
        .update({
          balance: profile.balance - withdrawAmount,
          debt_to_m: profile.debt_to_m + withdrawAmount,
        })
        .eq("id", profile.id);

      await supabase.from("transactions").insert({
        user_id: profile.id,
        transaction_type: "withdrawal",
        amount: withdrawAmount,
      });

      toast({
        title: "موفق",
        description: "برداشت با موفقیت انجام شد. بدهی شما به M افزایش یافت",
      });

      setAmount("");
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
          <DialogTitle dir="rtl">برداشت از حساب</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4" dir="rtl">
          <div className="p-3 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground">
              موجودی فعلی: {new Intl.NumberFormat('fa-IR').format(profile?.balance || 0)} تومان
            </p>
            <p className="text-xs text-destructive mt-1">
              توجه: با برداشت، بدهی شما به M افزایش می‌یابد
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="withdraw-amount">مبلغ (تومان)</Label>
            <Input
              id="withdraw-amount"
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="مبلغ مورد نظر را وارد کنید"
              max={profile?.balance}
              dir="rtl"
            />
          </div>

          <Button
            onClick={handleWithdraw}
            className="w-full"
            disabled={loading || profile?.balance < 300000}
          >
            {loading ? "در حال پردازش..." : "برداشت"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default WithdrawDialog;
