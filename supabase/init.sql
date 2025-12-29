-- ============================================
-- GymCore Multi-Tenant SaaS Database Schema
-- PostgreSQL + Supabase with Row Level Security
-- ============================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================
-- TABLES
-- ============================================

-- Gyms Table (Tenants)
CREATE TABLE IF NOT EXISTS gyms (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    owner_clerk_id VARCHAR(255) NOT NULL UNIQUE,
    address TEXT,
    phone VARCHAR(50),
    email VARCHAR(255),
    logo_url TEXT,
    subscription_plan VARCHAR(50) DEFAULT 'free' CHECK (subscription_plan IN ('free', 'starter', 'professional', 'enterprise')),
    settings JSONB DEFAULT '{}',
    qr_secret_key VARCHAR(255) DEFAULT encode(gen_random_bytes(32), 'hex'),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Members Table
CREATE TABLE IF NOT EXISTS members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    gym_id UUID NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,
    clerk_user_id VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(50),
    avatar_url TEXT,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'due', 'suspended')),
    emergency_contact JSONB DEFAULT '{}',
    join_date DATE DEFAULT CURRENT_DATE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(gym_id, clerk_user_id)
);

-- Subscriptions Table
CREATE TABLE IF NOT EXISTS subscriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    gym_id UUID NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,
    plan_name VARCHAR(100) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    billing_cycle VARCHAR(20) DEFAULT 'monthly' CHECK (billing_cycle IN ('weekly', 'monthly', 'quarterly', 'yearly')),
    start_date DATE NOT NULL DEFAULT CURRENT_DATE,
    due_date DATE NOT NULL,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'expired', 'cancelled', 'pending')),
    auto_renew BOOLEAN DEFAULT true,
    payment_method VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Attendance Logs Table
CREATE TABLE IF NOT EXISTS attendance_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    gym_id UUID NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,
    check_in_time TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    check_out_time TIMESTAMP WITH TIME ZONE,
    method VARCHAR(20) DEFAULT 'QR' CHECK (method IN ('QR', 'manual', 'card', 'biometric')),
    device_info JSONB DEFAULT '{}',
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Payment History Table
CREATE TABLE IF NOT EXISTS payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    gym_id UUID NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,
    subscription_id UUID REFERENCES subscriptions(id) ON DELETE SET NULL,
    amount DECIMAL(10, 2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    payment_method VARCHAR(50),
    transaction_id VARCHAR(255),
    status VARCHAR(20) DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
    payment_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Daily QR Tokens Table (for rotating security tokens)
CREATE TABLE IF NOT EXISTS daily_qr_tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    gym_id UUID NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,
    token VARCHAR(255) NOT NULL,
    valid_date DATE NOT NULL DEFAULT CURRENT_DATE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(gym_id, valid_date)
);

-- ============================================
-- INDEXES FOR PERFORMANCE
-- ============================================

CREATE INDEX IF NOT EXISTS idx_members_gym_id ON members(gym_id);
CREATE INDEX IF NOT EXISTS idx_members_clerk_user_id ON members(clerk_user_id);
CREATE INDEX IF NOT EXISTS idx_members_status ON members(status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_gym_id ON subscriptions(gym_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_member_id ON subscriptions(member_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_due_date ON subscriptions(due_date);
CREATE INDEX IF NOT EXISTS idx_attendance_gym_id ON attendance_logs(gym_id);
CREATE INDEX IF NOT EXISTS idx_attendance_member_id ON attendance_logs(member_id);
CREATE INDEX IF NOT EXISTS idx_attendance_check_in ON attendance_logs(check_in_time);
CREATE INDEX IF NOT EXISTS idx_payments_gym_id ON payments(gym_id);
CREATE INDEX IF NOT EXISTS idx_payments_member_id ON payments(member_id);
CREATE INDEX IF NOT EXISTS idx_qr_tokens_gym_date ON daily_qr_tokens(gym_id, valid_date);

-- ============================================
-- ENABLE ROW LEVEL SECURITY
-- ============================================

ALTER TABLE gyms ENABLE ROW LEVEL SECURITY;
ALTER TABLE members ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_qr_tokens ENABLE ROW LEVEL SECURITY;

-- ============================================
-- HELPER FUNCTIONS FOR RLS (in public schema)
-- ============================================

-- Function to get the current user's Clerk ID from JWT
CREATE OR REPLACE FUNCTION public.clerk_user_id()
RETURNS TEXT AS $$
BEGIN
    RETURN COALESCE(
        current_setting('request.jwt.claims', true)::json->>'sub',
        current_setting('request.jwt.claims', true)::json->>'user_id'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Function to check if user is a gym admin
CREATE OR REPLACE FUNCTION public.is_gym_admin(target_gym_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM gyms 
        WHERE id = target_gym_id 
        AND owner_clerk_id = public.clerk_user_id()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Function to get gym_id for the current admin user
CREATE OR REPLACE FUNCTION public.get_admin_gym_id()
RETURNS UUID AS $$
BEGIN
    RETURN (
        SELECT id FROM gyms 
        WHERE owner_clerk_id = public.clerk_user_id()
        LIMIT 1
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Function to check if user is a member of a gym
CREATE OR REPLACE FUNCTION public.is_gym_member(target_gym_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM members 
        WHERE gym_id = target_gym_id 
        AND clerk_user_id = public.clerk_user_id()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Function to get member_id for the current user
CREATE OR REPLACE FUNCTION public.get_member_id()
RETURNS UUID AS $$
BEGIN
    RETURN (
        SELECT id FROM members 
        WHERE clerk_user_id = public.clerk_user_id()
        LIMIT 1
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ============================================
-- RLS POLICIES FOR GYMS TABLE
-- ============================================

-- Gym admins can view their own gym
CREATE POLICY "Gym admins can view own gym"
ON gyms FOR SELECT
USING (owner_clerk_id = public.clerk_user_id());

-- Gym admins can update their own gym
CREATE POLICY "Gym admins can update own gym"
ON gyms FOR UPDATE
USING (owner_clerk_id = public.clerk_user_id())
WITH CHECK (owner_clerk_id = public.clerk_user_id());

-- Users can create a new gym (become admin)
CREATE POLICY "Users can create gym"
ON gyms FOR INSERT
WITH CHECK (owner_clerk_id = public.clerk_user_id());

-- Members can view the gym they belong to
CREATE POLICY "Members can view their gym"
ON gyms FOR SELECT
USING (public.is_gym_member(id));

-- ============================================
-- RLS POLICIES FOR MEMBERS TABLE
-- ============================================

-- Gym admins can view all members in their gym
CREATE POLICY "Admins can view gym members"
ON members FOR SELECT
USING (public.is_gym_admin(gym_id));

-- Members can view their own profile
CREATE POLICY "Members can view own profile"
ON members FOR SELECT
USING (clerk_user_id = public.clerk_user_id());

-- Gym admins can insert members
CREATE POLICY "Admins can create members"
ON members FOR INSERT
WITH CHECK (public.is_gym_admin(gym_id));

-- Gym admins can update members in their gym
CREATE POLICY "Admins can update gym members"
ON members FOR UPDATE
USING (public.is_gym_admin(gym_id))
WITH CHECK (public.is_gym_admin(gym_id));

-- Members can update their own profile (limited fields handled in app)
CREATE POLICY "Members can update own profile"
ON members FOR UPDATE
USING (clerk_user_id = public.clerk_user_id())
WITH CHECK (clerk_user_id = public.clerk_user_id());

-- Gym admins can delete members
CREATE POLICY "Admins can delete members"
ON members FOR DELETE
USING (public.is_gym_admin(gym_id));

-- ============================================
-- RLS POLICIES FOR SUBSCRIPTIONS TABLE
-- ============================================

-- Gym admins can view all subscriptions in their gym
CREATE POLICY "Admins can view gym subscriptions"
ON subscriptions FOR SELECT
USING (public.is_gym_admin(gym_id));

-- Members can view their own subscriptions
CREATE POLICY "Members can view own subscriptions"
ON subscriptions FOR SELECT
USING (
    member_id IN (
        SELECT id FROM members WHERE clerk_user_id = public.clerk_user_id()
    )
);

-- Gym admins can create subscriptions
CREATE POLICY "Admins can create subscriptions"
ON subscriptions FOR INSERT
WITH CHECK (public.is_gym_admin(gym_id));

-- Gym admins can update subscriptions
CREATE POLICY "Admins can update subscriptions"
ON subscriptions FOR UPDATE
USING (public.is_gym_admin(gym_id))
WITH CHECK (public.is_gym_admin(gym_id));

-- Gym admins can delete subscriptions
CREATE POLICY "Admins can delete subscriptions"
ON subscriptions FOR DELETE
USING (public.is_gym_admin(gym_id));

-- ============================================
-- RLS POLICIES FOR ATTENDANCE_LOGS TABLE
-- ============================================

-- Gym admins can view all attendance in their gym
CREATE POLICY "Admins can view gym attendance"
ON attendance_logs FOR SELECT
USING (public.is_gym_admin(gym_id));

-- Members can view their own attendance
CREATE POLICY "Members can view own attendance"
ON attendance_logs FOR SELECT
USING (
    member_id IN (
        SELECT id FROM members WHERE clerk_user_id = public.clerk_user_id()
    )
);

-- Gym admins can create attendance logs
CREATE POLICY "Admins can create attendance"
ON attendance_logs FOR INSERT
WITH CHECK (public.is_gym_admin(gym_id));

-- Members can check themselves in (via QR)
CREATE POLICY "Members can check in"
ON attendance_logs FOR INSERT
WITH CHECK (
    member_id IN (
        SELECT id FROM members WHERE clerk_user_id = public.clerk_user_id()
    )
);

-- Gym admins can update attendance
CREATE POLICY "Admins can update attendance"
ON attendance_logs FOR UPDATE
USING (public.is_gym_admin(gym_id))
WITH CHECK (public.is_gym_admin(gym_id));

-- Members can check themselves out
CREATE POLICY "Members can check out"
ON attendance_logs FOR UPDATE
USING (
    member_id IN (
        SELECT id FROM members WHERE clerk_user_id = public.clerk_user_id()
    )
    AND check_out_time IS NULL
)
WITH CHECK (
    member_id IN (
        SELECT id FROM members WHERE clerk_user_id = public.clerk_user_id()
    )
);

-- ============================================
-- RLS POLICIES FOR PAYMENTS TABLE
-- ============================================

-- Gym admins can view all payments in their gym
CREATE POLICY "Admins can view gym payments"
ON payments FOR SELECT
USING (public.is_gym_admin(gym_id));

-- Members can view their own payments
CREATE POLICY "Members can view own payments"
ON payments FOR SELECT
USING (
    member_id IN (
        SELECT id FROM members WHERE clerk_user_id = public.clerk_user_id()
    )
);

-- Gym admins can create payments
CREATE POLICY "Admins can create payments"
ON payments FOR INSERT
WITH CHECK (public.is_gym_admin(gym_id));

-- Gym admins can update payments
CREATE POLICY "Admins can update payments"
ON payments FOR UPDATE
USING (public.is_gym_admin(gym_id))
WITH CHECK (public.is_gym_admin(gym_id));

-- ============================================
-- RLS POLICIES FOR DAILY_QR_TOKENS TABLE
-- ============================================

-- Gym admins can view their tokens
CREATE POLICY "Admins can view own tokens"
ON daily_qr_tokens FOR SELECT
USING (public.is_gym_admin(gym_id));

-- Gym admins can create tokens
CREATE POLICY "Admins can create tokens"
ON daily_qr_tokens FOR INSERT
WITH CHECK (public.is_gym_admin(gym_id));

-- Gym admins can delete tokens
CREATE POLICY "Admins can delete tokens"
ON daily_qr_tokens FOR DELETE
USING (public.is_gym_admin(gym_id));

-- ============================================
-- TRIGGERS FOR UPDATED_AT
-- ============================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_gyms_updated_at ON gyms;
CREATE TRIGGER update_gyms_updated_at
    BEFORE UPDATE ON gyms
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_members_updated_at ON members;
CREATE TRIGGER update_members_updated_at
    BEFORE UPDATE ON members
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_subscriptions_updated_at ON subscriptions;
CREATE TRIGGER update_subscriptions_updated_at
    BEFORE UPDATE ON subscriptions
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- UTILITY FUNCTIONS
-- ============================================

-- Function to generate daily QR token
CREATE OR REPLACE FUNCTION generate_daily_qr_token(p_gym_id UUID)
RETURNS TEXT AS $$
DECLARE
    v_token TEXT;
    v_today DATE := CURRENT_DATE;
BEGIN
    -- Check if token exists for today
    SELECT token INTO v_token
    FROM daily_qr_tokens
    WHERE gym_id = p_gym_id AND valid_date = v_today;
    
    IF v_token IS NULL THEN
        -- Generate new token
        v_token := encode(gen_random_bytes(32), 'hex');
        
        -- Insert new token
        INSERT INTO daily_qr_tokens (gym_id, token, valid_date, expires_at)
        VALUES (p_gym_id, v_token, v_today, v_today + INTERVAL '1 day')
        ON CONFLICT (gym_id, valid_date) DO UPDATE SET token = EXCLUDED.token;
    END IF;
    
    RETURN v_token;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to validate QR token
CREATE OR REPLACE FUNCTION validate_qr_token(p_gym_id UUID, p_token TEXT)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM daily_qr_tokens
        WHERE gym_id = p_gym_id
        AND token = p_token
        AND valid_date = CURRENT_DATE
        AND expires_at > NOW()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get live member count (checked in but not out)
CREATE OR REPLACE FUNCTION get_live_member_count(p_gym_id UUID)
RETURNS INTEGER AS $$
BEGIN
    RETURN (
        SELECT COUNT(*)::INTEGER
        FROM attendance_logs
        WHERE gym_id = p_gym_id
        AND check_out_time IS NULL
        AND check_in_time::DATE = CURRENT_DATE
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check in a member
CREATE OR REPLACE FUNCTION check_in_member(
    p_gym_id UUID,
    p_member_id UUID,
    p_method VARCHAR DEFAULT 'QR'
)
RETURNS UUID AS $$
DECLARE
    v_log_id UUID;
BEGIN
    -- Check if member is already checked in
    IF EXISTS (
        SELECT 1 FROM attendance_logs
        WHERE member_id = p_member_id
        AND gym_id = p_gym_id
        AND check_out_time IS NULL
        AND check_in_time::DATE = CURRENT_DATE
    ) THEN
        RAISE EXCEPTION 'Member is already checked in';
    END IF;
    
    -- Create attendance log
    INSERT INTO attendance_logs (member_id, gym_id, method)
    VALUES (p_member_id, p_gym_id, p_method)
    RETURNING id INTO v_log_id;
    
    RETURN v_log_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check out a member
CREATE OR REPLACE FUNCTION check_out_member(p_member_id UUID, p_gym_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    UPDATE attendance_logs
    SET check_out_time = NOW()
    WHERE member_id = p_member_id
    AND gym_id = p_gym_id
    AND check_out_time IS NULL
    AND check_in_time::DATE = CURRENT_DATE;
    
    RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- VIEWS FOR ANALYTICS
-- ============================================

-- View for subscription health
CREATE OR REPLACE VIEW subscription_health AS
SELECT 
    s.id,
    s.member_id,
    s.gym_id,
    s.plan_name,
    s.price,
    s.due_date,
    s.status,
    (s.due_date - CURRENT_DATE) AS days_remaining,
    CASE 
        WHEN s.status != 'active' THEN 'expired'
        WHEN (s.due_date - CURRENT_DATE) > 10 THEN 'healthy'
        WHEN (s.due_date - CURRENT_DATE) > 3 THEN 'warning'
        ELSE 'critical'
    END AS health_status
FROM subscriptions s
WHERE s.status = 'active';

-- ============================================
-- SEED DATA (OPTIONAL - Remove in Production)
-- ============================================

-- Uncomment to add sample data for testing
/*
INSERT INTO gyms (name, owner_clerk_id, address, subscription_plan)
VALUES 
    ('FitZone Pro', 'user_test_admin_1', '123 Fitness Ave, New York, NY', 'professional'),
    ('Iron Temple', 'user_test_admin_2', '456 Gym Street, Los Angeles, CA', 'starter');
*/
