import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { TrendingUp } from "lucide-react";

const Auth = () => {
  const [isSignUp, setIsSignUp] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [agreeToTerms, setAgreeToTerms] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        navigate("/");
      }
    };
    checkUser();
  }, [navigate]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (isSignUp) {
      if (password !== confirmPassword) {
        toast({
          title: "خطا",
          description: "رمز عبور و تکرار آن یکسان نیستند",
          variant: "destructive",
        });
        return;
      }

      if (!agreeToTerms) {
        toast({
          title: "خطا",
          description: "لطفا شرایط بازگشت پول را بپذیرید",
          variant: "destructive",
        });
        return;
      }

      if (username.length < 3) {
        toast({
          title: "خطا",
          description: "نام کاربری باید حداقل 3 کاراکتر باشد",
          variant: "destructive",
        });
        return;
      }

      if (password.length < 6) {
        toast({
          title: "خطا",
          description: "رمز عبور باید حداقل 6 کاراکتر باشد",
          variant: "destructive",
        });
        return;
      }
    }

    setLoading(true);

    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email: `${username}@xmmoney.local`,
          password,
          options: {
            data: {
              username: username,
            },
            emailRedirectTo: `${window.location.origin}/`,
          },
        });

        if (error) throw error;

        if (data.user) {
          toast({
            title: "ثبت نام موفق",
            description: "حساب شما با موفقیت ایجاد شد",
          });
          navigate("/");
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: `${username}@xmmoney.local`,
          password,
        });

        if (error) throw error;

        if (data.session) {
          navigate("/");
        }
      }
    } catch (error: any) {
      toast({
        title: "خطا",
        description: error.message || "مشکلی پیش آمد",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-primary p-4">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="text-center space-y-2">
          <div className="flex justify-center mb-4">
            <div className="bg-primary text-primary-foreground p-3 rounded-full">
              <TrendingUp className="w-8 h-8" />
            </div>
          </div>
          <CardTitle className="text-3xl font-bold">XMmoney</CardTitle>
          <CardDescription className="text-base">
            {isSignUp ? "ثبت نام در پلتفرم معاملات سهام" : "ورود به حساب کاربری"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAuth} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">نام کاربری</Label>
              <Input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                placeholder="نام کاربری خود را وارد کنید"
                dir="rtl"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="password">رمز عبور</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="رمز عبور خود را وارد کنید"
                dir="rtl"
              />
            </div>

            {isSignUp && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">تکرار رمز عبور</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    placeholder="رمز عبور را دوباره وارد کنید"
                    dir="rtl"
                  />
                </div>

                <div className="flex items-start space-x-2 space-x-reverse">
                  <input
                    type="checkbox"
                    id="terms"
                    checked={agreeToTerms}
                    onChange={(e) => setAgreeToTerms(e.target.checked)}
                    className="mt-1"
                  />
                  <Label htmlFor="terms" className="text-sm cursor-pointer" dir="rtl">
                    شرایط بازگرداندن مقدار شارژ حساب را به M میپذیرم
                  </Label>
                </div>
              </>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "در حال پردازش..." : isSignUp ? "ثبت نام" : "ورود"}
            </Button>

            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setIsSignUp(!isSignUp);
                  setAgreeToTerms(false);
                }}
                className="text-sm text-primary hover:underline"
              >
                {isSignUp ? "قبلا ثبت نام کرده‌اید؟ ورود" : "حساب کاربری ندارید؟ ثبت نام"}
              </button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default Auth;
