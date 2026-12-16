BEGIN;

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone text;

-- Keep the existing profile trigger and add the validated registration phone separately.
CREATE OR REPLACE FUNCTION public.miravalle_save_signup_phone()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    UPDATE public.profiles
    SET phone = NEW.raw_user_meta_data->>'phone'
    WHERE id = NEW.id
      AND NEW.raw_user_meta_data->>'phone' ~ '^\+?[0-9]{8,15}$';
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS zz_miravalle_save_signup_phone ON auth.users;
CREATE TRIGGER zz_miravalle_save_signup_phone
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.miravalle_save_signup_phone();

CREATE TABLE IF NOT EXISTS public.court_open_hours (
    resource_id text NOT NULL REFERENCES public.resources(id) ON DELETE CASCADE,
    local_date date NOT NULL,
    hour integer NOT NULL CHECK (hour BETWEEN 0 AND 23),
    PRIMARY KEY (resource_id, local_date, hour)
);
CREATE INDEX IF NOT EXISTS court_open_hours_date_idx ON public.court_open_hours (local_date);
ALTER TABLE public.court_open_hours ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.court_open_hours FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.court_open_hours TO service_role;

CREATE OR REPLACE FUNCTION public.miravalle_has_occupation(
    p_courts text[], p_start timestamptz, p_end timestamptz, p_include_blocks boolean
)
RETURNS boolean
LANGUAGE sql
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.reservations AS reservation
        JOIN public.reservation_resources AS booking_court ON booking_court.reservation_id = reservation.id
        WHERE booking_court.resource_id = ANY(p_courts)
          AND reservation.start_time < p_end
          AND reservation.end_time > p_start
          AND (reservation.status IN ('CONFIRMED', 'PAYMENT_PENDING')
               OR (reservation.status = 'HOLD' AND reservation.hold_expires_at > now()))
          AND (p_include_blocks OR reservation.type <> 'EVENT'
               OR COALESCE(reservation.customer_note, '') NOT LIKE 'ADMIN BLOCK:%')
    );
$$;

CREATE OR REPLACE FUNCTION public.miravalle_change_open_hours(
    p_court text, p_date date, p_start integer, p_end integer, p_enabled boolean
)
RETURNS void
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    v_start timestamptz;
    v_end timestamptz;
BEGIN
    IF p_date IS NULL OR p_start IS NULL OR p_end IS NULL OR p_enabled IS NULL
       OR p_start < 0 OR p_end > 24 OR p_end <= p_start THEN
        RAISE EXCEPTION 'INVALID_HOURS' USING ERRCODE = '22023';
    END IF;
    v_start := (p_date + make_interval(hours => p_start)) AT TIME ZONE 'America/Costa_Rica';
    v_end := (p_date + make_interval(hours => p_end)) AT TIME ZONE 'America/Costa_Rica';
    IF v_start <= clock_timestamp() THEN
        RAISE EXCEPTION 'INVALID_HOURS' USING ERRCODE = '22023';
    END IF;

    -- The same court lock is used by reservations and school blocks.
    PERFORM 1 FROM public.resources WHERE id = p_court AND type = 'FIELD' FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'INVALID_COURT' USING ERRCODE = '22023'; END IF;

    IF p_enabled THEN
        INSERT INTO public.court_open_hours (resource_id, local_date, hour)
        SELECT p_court, p_date, hour FROM generate_series(p_start, p_end - 1) AS hour
        ON CONFLICT DO NOTHING;
    ELSE
        IF public.miravalle_has_occupation(ARRAY[p_court], v_start, v_end, false) THEN
            RAISE EXCEPTION 'ACTIVE_RESERVATIONS' USING ERRCODE = 'P0001';
        END IF;
        DELETE FROM public.court_open_hours
        WHERE resource_id = p_court AND local_date = p_date AND hour >= p_start AND hour < p_end;
    END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.miravalle_request_court(
    p_user uuid, p_court text, p_date date, p_start integer, p_duration integer, p_hourly_rate numeric, p_note text
)
RETURNS jsonb
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    v_start timestamptz;
    v_end timestamptz;
    v_reservation public.reservations%ROWTYPE;
BEGIN
    IF p_date IS NULL OR p_start IS NULL OR p_duration IS NULL OR p_hourly_rate IS NULL
       OR p_start < 0 OR p_start > 23 OR p_duration NOT BETWEEN 1 AND 5
       OR p_start + p_duration > 24 OR p_hourly_rate <= 0 THEN
        RAISE EXCEPTION 'INVALID_HOURS' USING ERRCODE = '22023';
    END IF;
    v_start := (p_date + make_interval(hours => p_start)) AT TIME ZONE 'America/Costa_Rica';
    v_end := v_start + make_interval(hours => p_duration);
    IF v_start <= clock_timestamp() THEN
        RAISE EXCEPTION 'INVALID_HOURS' USING ERRCODE = '22023';
    END IF;

    PERFORM 1 FROM public.profiles
    WHERE id = p_user AND length(btrim(full_name)) BETWEEN 1 AND 100 AND phone ~ '^\+?[0-9]{8,15}$'
    FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'CONTACT_REQUIRED' USING ERRCODE = 'P0001'; END IF;

    PERFORM 1 FROM public.resources WHERE id = p_court AND type = 'FIELD' FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'INVALID_COURT' USING ERRCODE = '22023'; END IF;

    IF (SELECT count(*) FROM public.court_open_hours
        WHERE resource_id = p_court AND local_date = p_date AND hour >= p_start AND hour < p_start + p_duration) <> p_duration
       OR public.miravalle_has_occupation(ARRAY[p_court], v_start, v_end, true) THEN
        RAISE EXCEPTION 'NOT_AVAILABLE' USING ERRCODE = 'P0001';
    END IF;

    IF EXISTS (
        SELECT 1 FROM public.reservations
        WHERE user_id = p_user AND start_time > now()
          AND (status = 'PAYMENT_PENDING' OR (status = 'HOLD' AND hold_expires_at > now()))
    ) THEN
        RAISE EXCEPTION 'ACTIVE_HOLD_EXISTS' USING ERRCODE = 'P0001';
    END IF;

    INSERT INTO public.reservations
        (user_id, type, start_time, end_time, status, total_amount, deposit_amount, customer_note)
    VALUES
        (p_user, 'FIELD', v_start, v_end, 'PAYMENT_PENDING', p_hourly_rate * p_duration, 0, p_note)
    RETURNING * INTO v_reservation;
    INSERT INTO public.reservation_resources (reservation_id, resource_id, quantity) VALUES (v_reservation.id, p_court, 1);
    RETURN to_jsonb(v_reservation);
END;
$$;

CREATE OR REPLACE FUNCTION public.miravalle_school_block(
    p_user uuid, p_courts text[], p_start timestamptz, p_end timestamptz, p_note text
)
RETURNS jsonb
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    v_count integer;
    v_reservation public.reservations%ROWTYPE;
BEGIN
    IF p_start IS NULL OR p_end IS NULL OR p_end <= p_start OR COALESCE(cardinality(p_courts), 0) = 0 THEN
        RAISE EXCEPTION 'INVALID_HOURS' USING ERRCODE = '22023';
    END IF;
    PERFORM 1 FROM public.resources WHERE id = ANY(p_courts) AND type = 'FIELD' ORDER BY id FOR UPDATE;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    IF v_count <> cardinality(p_courts) THEN RAISE EXCEPTION 'INVALID_COURT' USING ERRCODE = '22023'; END IF;
    IF public.miravalle_has_occupation(p_courts, p_start, p_end, true) THEN
        RAISE EXCEPTION 'NOT_AVAILABLE' USING ERRCODE = 'P0001';
    END IF;

    INSERT INTO public.reservations
        (user_id, type, start_time, end_time, status, total_amount, deposit_amount, customer_note)
    VALUES
        (p_user, 'EVENT', p_start, p_end, 'CONFIRMED', 0, 0, 'ADMIN BLOCK: ' || COALESCE(p_note, ''))
    RETURNING * INTO v_reservation;
    INSERT INTO public.reservation_resources (reservation_id, resource_id, quantity)
    SELECT v_reservation.id, court, 1 FROM unnest(p_courts) AS court;
    RETURN to_jsonb(v_reservation);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.miravalle_has_occupation(text[], timestamptz, timestamptz, boolean) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.miravalle_change_open_hours(text, date, integer, integer, boolean) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.miravalle_request_court(uuid, text, date, integer, integer, numeric, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.miravalle_school_block(uuid, text[], timestamptz, timestamptz, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.miravalle_has_occupation(text[], timestamptz, timestamptz, boolean) TO service_role;
GRANT EXECUTE ON FUNCTION public.miravalle_change_open_hours(text, date, integer, integer, boolean) TO service_role;
GRANT EXECUTE ON FUNCTION public.miravalle_request_court(uuid, text, date, integer, integer, numeric, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.miravalle_school_block(uuid, text[], timestamptz, timestamptz, text) TO service_role;

COMMIT;
