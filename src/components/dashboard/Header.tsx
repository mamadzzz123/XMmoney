import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TrendingUp, Plus, ArrowDown, LogOut } from "lucide-react";

interface HeaderProps {
  profile: any;
  onDeposit: () => void;
  onWithdraw: () => void;
  onLogout: () => void;
}

const Header = ({ profile, onDeposit, onWithdraw, onLogout }: HeaderProps) => {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fa-IR').format(amount);
  };

  return (
    <Card className="p-6 shadow-md bg-gradient-card">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="bg-primary text-primary-foreground p-3 rounded-full">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">XMmoney</h1>
            <p className="text-sm text-muted-foreground" dir="rtl">
              خوش آمدید، {profile?.username}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <Card className="p-4 bg-background/50">
            <div className="space-y-1" dir="rtl">
              <p className="text-sm text-muted-foreground">موجودی حساب</p>
              <p className="text-2xl font-bold text-primary">
                {formatCurrency(profile?.balance || 0)} تومان
              </p>
            </div>
          </Card>

          <Card className="p-4 bg-background/50">
            <div className="space-y-1" dir="rtl">
              <p className="text-sm text-muted-foreground">بدهی به M</p>
              <p className={`text-2xl font-bold ${profile?.debt_to_m > 0 ? 'text-destructive' : 'text-muted-foreground'}`}>
                {formatCurrency(profile?.debt_to_m || 0)} تومان
              </p>
            </div>
          </Card>

          <div className="flex gap-2">
            <Button onClick={onDeposit} size="sm" className="gap-2">
              <Plus className="w-4 h-4" />
              شارژ حساب
            </Button>
            
            <Button
              onClick={onWithdraw}
              size="sm"
              variant="outline"
              className="gap-2"
              disabled={profile?.balance < 300000}
            >
              <ArrowDown className="w-4 h-4" />
              برداشت
            </Button>

            <Button onClick={onLogout} size="sm" variant="outline" className="gap-2">
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
};

export default Header;
