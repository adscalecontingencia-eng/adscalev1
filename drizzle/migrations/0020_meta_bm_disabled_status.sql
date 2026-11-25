ALTER TABLE public.meta_business_managers
  ADD COLUMN is_disabled boolean;

COMMENT ON COLUMN public.meta_business_managers.is_disabled IS 'Banimento da própria Business Manager informado pela Meta (is_disabled); nulo até a primeira sincronização compatível.';

CREATE INDEX idx_meta_business_managers_disabled
  ON public.meta_business_managers (is_disabled)
  WHERE is_disabled = true;