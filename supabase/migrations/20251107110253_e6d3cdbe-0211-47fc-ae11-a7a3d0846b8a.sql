-- Create profiles table for user data
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE NOT NULL,
  balance numeric(15, 2) NOT NULL DEFAULT 50000,
  debt_to_m numeric(15, 2) NOT NULL DEFAULT 0,
  daily_deposit_limit numeric(15, 2) NOT NULL DEFAULT 100000,
  last_deposit_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles
CREATE POLICY "Users can view all profiles"
  ON public.profiles FOR SELECT
  USING (true);

CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- Create stocks table
CREATE TABLE public.stocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  current_price numeric(15, 2) NOT NULL DEFAULT 2000,
  price_volatility numeric(5, 2) NOT NULL DEFAULT 1.0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.stocks ENABLE ROW LEVEL SECURITY;

-- RLS Policies for stocks (read-only for all)
CREATE POLICY "Anyone can view stocks"
  ON public.stocks FOR SELECT
  USING (true);

-- Create stock_prices_history table for price tracking
CREATE TABLE public.stock_prices_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stock_id uuid NOT NULL REFERENCES public.stocks(id) ON DELETE CASCADE,
  price numeric(15, 2) NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.stock_prices_history ENABLE ROW LEVEL SECURITY;

-- RLS Policies for stock prices history
CREATE POLICY "Anyone can view stock prices history"
  ON public.stock_prices_history FOR SELECT
  USING (true);

-- Create user_stocks table (portfolio)
CREATE TABLE public.user_stocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  stock_id uuid NOT NULL REFERENCES public.stocks(id) ON DELETE CASCADE,
  quantity integer NOT NULL DEFAULT 0,
  avg_purchase_price numeric(15, 2) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, stock_id)
);

-- Enable RLS
ALTER TABLE public.user_stocks ENABLE ROW LEVEL SECURITY;

-- RLS Policies for user_stocks
CREATE POLICY "Users can view their own stocks"
  ON public.user_stocks FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own stocks"
  ON public.user_stocks FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own stocks"
  ON public.user_stocks FOR UPDATE
  USING (auth.uid() = user_id);

-- Create transactions table
CREATE TABLE public.transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  transaction_type text NOT NULL CHECK (transaction_type IN ('deposit', 'withdrawal', 'buy_stock', 'sell_stock')),
  amount numeric(15, 2) NOT NULL,
  stock_id uuid REFERENCES public.stocks(id) ON DELETE SET NULL,
  quantity integer,
  price_per_unit numeric(15, 2),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for transactions
CREATE POLICY "Users can view their own transactions"
  ON public.transactions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own transactions"
  ON public.transactions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Create function to update updated_at column
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create triggers for updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_stocks_updated_at
  BEFORE UPDATE ON public.stocks
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_user_stocks_updated_at
  BEFORE UPDATE ON public.user_stocks
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, username, balance)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'username', NEW.email),
    50000
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger for new user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Insert initial stocks
INSERT INTO public.stocks (name, current_price, price_volatility) VALUES
  ('سهام 22بهمن57', 2000, 0.8),
  ('سهام جمهوری هنر جویان بختیاری', 2000, 1.0),
  ('سهام دهه مونگنون', 2000, 2.5),
  ('سهام مکتب پیشوا', 2000, 2.0),
  ('سهام نخلستون های شجیراتی', 2000, 1.2),
  ('سهام هواپیما رانی آقایی', 2000, 1.1),
  ('سهام پیوندی های شالباف', 2000, 0.9),
  ('سهام اشعار یزدانی', 2000, 1.3),
  ('سهام سمینار های سروستانی', 2000, 1.4),
  ('سهام فلافلی داش عیوب', 2000, 1.5);

-- Enable realtime for tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.stocks;
ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
ALTER PUBLICATION supabase_realtime ADD TABLE public.user_stocks;