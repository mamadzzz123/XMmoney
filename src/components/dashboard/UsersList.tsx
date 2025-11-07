import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { User } from "lucide-react";

interface UsersListProps {
  currentUserId?: string;
}

const UsersList = ({ currentUserId }: UsersListProps) => {
  const [users, setUsers] = useState<any[]>([]);

  useEffect(() => {
    fetchUsers();

    const channel = supabase
      .channel('profiles-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'profiles',
        },
        () => {
          fetchUsers();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchUsers = async () => {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .order("balance", { ascending: false });

    if (!error && data) {
      setUsers(data);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fa-IR').format(amount);
  };

  return (
    <Card className="shadow-md h-fit sticky top-6">
      <CardHeader>
        <CardTitle dir="rtl">کاربران</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3 max-h-[600px] overflow-y-auto">
          {users.map((user, index) => (
            <div
              key={user.id}
              className={`flex items-center justify-between p-3 rounded-lg ${
                user.id === currentUserId ? 'bg-primary/10 border-2 border-primary' : 'bg-muted/50'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="bg-primary text-primary-foreground w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold">
                  {index + 1}
                </div>
                <div dir="rtl">
                  <p className="font-semibold">{user.username}</p>
                  <p className="text-xs text-muted-foreground">
                    موجودی: {formatCurrency(user.balance)} تومان
                  </p>
                  {user.debt_to_m > 0 && (
                    <p className="text-xs text-destructive">
                      بدهی: {formatCurrency(user.debt_to_m)} تومان
                    </p>
                  )}
                </div>
              </div>
              
              {user.id === currentUserId && (
                <div className="bg-primary text-primary-foreground px-2 py-1 rounded text-xs">
                  شما
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default UsersList;
