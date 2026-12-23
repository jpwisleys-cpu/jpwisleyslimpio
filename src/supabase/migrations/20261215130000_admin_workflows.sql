-- Flujos transaccionales, historial y publicación segura. Ejecutar después de 1100 y 1200.
CREATE TABLE IF NOT EXISTS public.admin_control_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  record_id uuid NOT NULL REFERENCES public.admin_control_records(id) ON DELETE RESTRICT,
  action text NOT NULL,
  summary text NOT NULL CHECK (char_length(trim(summary)) BETWEEN 1 AND 4000),
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS admin_control_history_record_idx ON public.admin_control_history(record_id, created_at DESC);
ALTER TABLE public.admin_control_history ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_control_history FROM anon, authenticated;

-- Los contratos aceptados son inmutables: cualquier cambio exige adenda/nueva versión.
CREATE OR REPLACE FUNCTION public.admin_protect_accepted_contract_snapshot()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.resource = 'contract' AND OLD.status = 'accepted' AND (
    OLD.accepted_snapshot IS DISTINCT FROM NEW.accepted_snapshot OR
    OLD.title IS DISTINCT FROM NEW.title OR OLD.amount IS DISTINCT FROM NEW.amount OR
    OLD.currency IS DISTINCT FROM NEW.currency OR OLD.payload IS DISTINCT FROM NEW.payload OR
    OLD.event_date IS DISTINCT FROM NEW.event_date OR
    OLD.related_id IS DISTINCT FROM NEW.related_id
  ) THEN
    RAISE EXCEPTION 'El contrato aceptado es inmutable. Registra una adenda o crea una nueva versión.';
  END IF;
  RETURN NEW;
END; $$;

-- Vista pública de solo datos publicados; no expone el libro financiero ni clientes.
CREATE OR REPLACE VIEW public.jp_public_content WITH (security_invoker = true) AS
SELECT id, resource, title, status, event_date, amount, currency, version, is_public, sort_order, payload, updated_at
FROM public.admin_control_records
WHERE is_public = true AND archived_at IS NULL AND status IN ('active','published','scheduled');
GRANT SELECT ON public.jp_public_content TO anon, authenticated;

-- Incidencia/cancelación/reprogramación en una sola transacción.
CREATE OR REPLACE FUNCTION public.admin_resolve_booking_incident(
  p_booking_id uuid,
  p_action text,
  p_responsible text,
  p_reason text,
  p_resolution text DEFAULT NULL,
  p_new_event_date timestamptz DEFAULT NULL,
  p_evidence_url text DEFAULT NULL
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  b public.admin_control_records%ROWTYPE;
  v_deposit numeric(14,2);
  v_incident_id uuid;
  v_summary text;
BEGIN
  IF p_action NOT IN ('cancel','reschedule','postpone') THEN RAISE EXCEPTION 'Acción de incidencia inválida.'; END IF;
  IF p_responsible NOT IN ('artist','client','mutual','external','undetermined') THEN RAISE EXCEPTION 'Responsable inválido.'; END IF;
  SELECT * INTO b FROM public.admin_control_records WHERE id = p_booking_id AND resource IN ('booking','event') AND archived_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'No se encontró la contratación o evento.'; END IF;
  IF p_action = 'reschedule' AND p_new_event_date IS NULL THEN RAISE EXCEPTION 'La nueva fecha es obligatoria para reprogramar.'; END IF;
  IF p_action = 'reschedule' AND b.financial_status IN ('refund_pending','refunded','deposit_retained') THEN RAISE EXCEPTION 'La situación financiera actual impide aplicar automáticamente el anticipo a una nueva fecha. Registra un nuevo acuerdo contractual.'; END IF;
  IF b.event_status = 'cancelled' AND p_action <> 'reschedule' THEN RAISE EXCEPTION 'Esta contratación ya está cancelada. Solo puede reprogramarse mediante un nuevo acuerdo.'; END IF;

  SELECT GREATEST(0,
    COALESCE(sum(amount) FILTER (WHERE movement_type = 'deposit_received'),0) -
    COALESCE(sum(amount) FILTER (WHERE movement_type = 'refund_paid'),0)
  ) INTO v_deposit FROM public.admin_money_movements WHERE booking_id = p_booking_id;

  IF p_action = 'cancel' THEN
    UPDATE public.admin_control_records SET booking_status='cancelled', event_status='cancelled',
      financial_status=CASE WHEN p_responsible='artist' AND v_deposit>0 THEN 'refund_pending'
        WHEN p_responsible='client' AND v_deposit>0 THEN 'deposit_reschedulable'
        WHEN p_responsible IN ('mutual','external','undetermined') AND v_deposit>0 THEN 'resolution_pending'
        ELSE financial_status END,
      cancellation_responsible=p_responsible, resolution=p_resolution,
      payload=payload || jsonb_build_object('cancelled_at',now(),'cancellation_reason',p_reason), status='cancelled'
    WHERE id=p_booking_id RETURNING * INTO b;
    IF p_responsible='artist' AND v_deposit>0 THEN
      INSERT INTO public.admin_money_movements(booking_id,client_id,movement_type,amount,currency,reference,evidence_url,notes)
      VALUES(p_booking_id,b.client_id,'refund_due',v_deposit,b.currency,'Obligación por cancelación atribuible al artista',p_evidence_url,p_reason);
    END IF;
    v_summary := 'Cancelación. Responsable: '||p_responsible||'. Anticipo pendiente de devolución/reprogramación: '||v_deposit;
  ELSE
    IF p_action='postpone' THEN
      UPDATE public.admin_control_records SET booking_status='postponed',event_status='postponed',
        financial_status=CASE WHEN v_deposit>0 THEN 'deposit_reschedulable' ELSE financial_status END,
        original_event_date=COALESCE(original_event_date,event_date), resolution=p_resolution,
        payload=payload || jsonb_build_object('postponed_at',now(),'postpone_reason',p_reason)
      WHERE id=p_booking_id RETURNING * INTO b;
    ELSE
      UPDATE public.admin_control_records SET booking_status='confirmed',event_status='rescheduled',
        financial_status=CASE WHEN v_deposit>0 THEN 'deposit_applied' ELSE financial_status END,
        original_event_date=COALESCE(original_event_date,event_date), event_date=p_new_event_date,
        reschedule_count=reschedule_count+1, resolution=p_resolution,
        payload=payload || jsonb_build_object('last_rescheduled_at',now(),'reschedule_reason',p_reason,'previous_event_date',event_date)
      WHERE id=p_booking_id RETURNING * INTO b;
      IF v_deposit>0 THEN
        INSERT INTO public.admin_money_movements(booking_id,client_id,movement_type,amount,currency,reference,notes)
        VALUES(p_booking_id,b.client_id,'deposit_applied',v_deposit,b.currency,'Anticipo aplicado a nueva fecha',p_reason);
      END IF;
    END IF;
    v_summary := CASE WHEN p_action='postpone' THEN 'Evento aplazado. ' ELSE 'Evento reprogramado para '||p_new_event_date||'. ' END||p_reason;
  END IF;

  INSERT INTO public.admin_control_records(resource,title,status,client_id,related_id,event_date,amount,currency,payload,cancellation_responsible,resolution,original_event_date)
  VALUES('incident',CASE WHEN p_action='cancel' THEN 'Cancelación: ' ELSE CASE WHEN p_action='postpone' THEN 'Aplazamiento: ' ELSE 'Reprogramación: ' END END||b.title,
    'resolved',b.client_id,p_booking_id,now(),v_deposit,b.currency,
    jsonb_build_object('action',p_action,'responsible',p_responsible,'reason',p_reason,'resolution',p_resolution,'new_event_date',p_new_event_date,'evidence_url',p_evidence_url,'previous_event_date',b.original_event_date),
    p_responsible,p_resolution,b.original_event_date) RETURNING id INTO v_incident_id;
  INSERT INTO public.admin_control_history(record_id,action,summary,after_data)
  VALUES(p_booking_id,p_action,v_summary,to_jsonb(b));
  INSERT INTO public.admin_audit_log(entity_table,entity_id,action,after_data)
  VALUES('admin_control_records',p_booking_id,'incident_'||p_action,to_jsonb(b));
  RETURN jsonb_build_object('ok',true,'incident_id',v_incident_id,'deposit_amount',v_deposit,'booking',to_jsonb(b));
END; $$;
REVOKE ALL ON FUNCTION public.admin_resolve_booking_incident(uuid,text,text,text,text,timestamptz,text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.admin_register_refund_paid(
  p_booking_id uuid, p_amount numeric, p_reference text, p_evidence_url text, p_notes text, p_occurred_at timestamptz DEFAULT now()
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  b public.admin_control_records%ROWTYPE;
  v_due numeric(14,2);
  v_paid numeric(14,2);
BEGIN
  IF p_amount IS NULL OR p_amount <= 0 THEN RAISE EXCEPTION 'El importe debe ser mayor que cero.'; END IF;
  SELECT * INTO b FROM public.admin_control_records WHERE id=p_booking_id AND resource IN ('booking','event') AND archived_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Contratación no encontrada.'; END IF;
  SELECT COALESCE(sum(amount),0) INTO v_due FROM public.admin_money_movements WHERE booking_id=p_booking_id AND movement_type='refund_due';
  SELECT COALESCE(sum(amount),0) INTO v_paid FROM public.admin_money_movements WHERE booking_id=p_booking_id AND movement_type='refund_paid';
  IF p_amount > v_due-v_paid THEN RAISE EXCEPTION 'El importe supera el reembolso pendiente (%).', GREATEST(0,v_due-v_paid); END IF;
  INSERT INTO public.admin_money_movements(booking_id,client_id,movement_type,amount,currency,occurred_at,reference,evidence_url,notes)
  VALUES(p_booking_id,b.client_id,'refund_paid',p_amount,b.currency,p_occurred_at,p_reference,p_evidence_url,p_notes);
  IF v_paid+p_amount >= v_due THEN
    UPDATE public.admin_control_records SET financial_status='refunded' WHERE id=p_booking_id;
  END IF;
  INSERT INTO public.admin_control_history(record_id,action,summary,after_data)
  VALUES(p_booking_id,'refund_paid','Reembolso registrado: '||p_amount||' '||b.currency,jsonb_build_object('amount',p_amount,'reference',p_reference,'evidence_url',p_evidence_url));
  RETURN jsonb_build_object('ok',true,'remaining',GREATEST(0,v_due-v_paid-p_amount));
END; $$;
REVOKE ALL ON FUNCTION public.admin_register_refund_paid(uuid,numeric,text,text,text,timestamptz) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.admin_add_client_interaction(p_client_id uuid,p_channel text,p_summary text,p_occurred_at timestamptz DEFAULT now())
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_id uuid;
BEGIN
  IF NOT EXISTS(SELECT 1 FROM public.admin_clients WHERE id=p_client_id AND merged_into IS NULL) THEN RAISE EXCEPTION 'Cliente no encontrado o fusionado.'; END IF;
  INSERT INTO public.admin_client_interactions(client_id,channel,summary,occurred_at)
  VALUES(p_client_id,left(p_channel,80),p_summary,p_occurred_at) RETURNING id INTO v_id;
  UPDATE public.admin_clients SET last_contact_at=p_occurred_at WHERE id=p_client_id;
  RETURN v_id;
END; $$;
REVOKE ALL ON FUNCTION public.admin_add_client_interaction(uuid,text,text,timestamptz) FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION public.admin_merge_clients(p_keep_id uuid,p_merge_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE keep_row public.admin_clients%ROWTYPE; merge_row public.admin_clients%ROWTYPE;
BEGIN
  IF p_keep_id=p_merge_id THEN RAISE EXCEPTION 'Selecciona dos fichas diferentes.'; END IF;
  SELECT * INTO keep_row FROM public.admin_clients WHERE id=p_keep_id AND merged_into IS NULL FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'La ficha principal no existe.'; END IF;
  SELECT * INTO merge_row FROM public.admin_clients WHERE id=p_merge_id AND merged_into IS NULL FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'La ficha duplicada no existe o ya fue fusionada.'; END IF;
  UPDATE public.admin_client_interactions SET client_id=p_keep_id WHERE client_id=p_merge_id;
  UPDATE public.admin_control_records SET client_id=p_keep_id WHERE client_id=p_merge_id;
  UPDATE public.admin_money_movements SET client_id=p_keep_id WHERE client_id=p_merge_id;
  UPDATE public.admin_clients SET
    company=COALESCE(NULLIF(company,''),merge_row.company), phone=COALESCE(NULLIF(phone,''),merge_row.phone),
    whatsapp=COALESCE(NULLIF(whatsapp,''),merge_row.whatsapp), email=COALESCE(NULLIF(email,''),merge_row.email),
    city=COALESCE(NULLIF(city,''),merge_row.city), country=COALESCE(NULLIF(country,''),merge_row.country),
    notes=concat_ws(E'\n',NULLIF(notes,''),'Ficha fusionada: '||p_merge_id||CASE WHEN merge_row.notes IS NOT NULL THEN E'\n'||merge_row.notes ELSE '' END),
    last_contact_at=GREATEST(COALESCE(last_contact_at,created_at),COALESCE(merge_row.last_contact_at,merge_row.created_at))
  WHERE id=p_keep_id;
  UPDATE public.admin_clients SET merged_into=p_keep_id,status='cliente_cancelado',notes=concat_ws(E'\n',notes,'Fusionado en ficha '||p_keep_id) WHERE id=p_merge_id;
  PERFORM public.admin_add_client_interaction(p_keep_id,'administrador','Se fusionó la ficha duplicada '||p_merge_id||'.');
  RETURN jsonb_build_object('ok',true,'kept_id',p_keep_id,'merged_id',p_merge_id);
END; $$;
REVOKE ALL ON FUNCTION public.admin_merge_clients(uuid,uuid) FROM PUBLIC,anon,authenticated;

-- La única reasignación permitida en el libro es la asociación de una ficha fusionada;
-- importe, tipo, fecha, evidencia y referencias siguen siendo inmutables.
CREATE OR REPLACE FUNCTION public.admin_money_immutable()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP='UPDATE' AND (to_jsonb(NEW)-'client_id')=(to_jsonb(OLD)-'client_id') THEN RETURN NEW; END IF;
  RAISE EXCEPTION 'Los movimientos financieros son inmutables; registra un movimiento compensatorio.';
END; $$;

DROP POLICY IF EXISTS jp_public_content_read ON public.admin_control_records;
CREATE POLICY jp_public_content_read ON public.admin_control_records
  FOR SELECT TO anon, authenticated
  USING (is_public = true AND archived_at IS NULL AND status IN ('active','published','scheduled')
    AND resource IN ('site_content','social_link','service','tariff','rider_item'));
GRANT SELECT (id,resource,title,status,event_date,amount,currency,version,is_public,sort_order,payload,updated_at)
  ON public.admin_control_records TO anon, authenticated;

-- Sincroniza el registro de evento vinculado con el expediente principal.
CREATE OR REPLACE FUNCTION public.admin_sync_booking_event_status()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.resource='booking' AND (
    OLD.booking_status IS DISTINCT FROM NEW.booking_status OR
    OLD.event_status IS DISTINCT FROM NEW.event_status OR
    OLD.financial_status IS DISTINCT FROM NEW.financial_status OR
    OLD.event_date IS DISTINCT FROM NEW.event_date
  ) THEN
    UPDATE public.admin_control_records SET
      booking_status=NEW.booking_status,
      event_status=NEW.event_status,
      financial_status=NEW.financial_status,
      event_date=NEW.event_date,
      original_event_date=COALESCE(original_event_date,NEW.original_event_date),
      reschedule_count=GREATEST(reschedule_count,NEW.reschedule_count),
      status=COALESCE(NEW.event_status,status),
      payload=payload || jsonb_build_object('booking_id',NEW.id,'last_booking_sync',now())
    WHERE resource='event' AND related_id=NEW.id AND archived_at IS NULL;
  END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS admin_sync_booking_event_trigger ON public.admin_control_records;
CREATE TRIGGER admin_sync_booking_event_trigger AFTER UPDATE ON public.admin_control_records
FOR EACH ROW EXECUTE FUNCTION public.admin_sync_booking_event_status();


CREATE OR REPLACE FUNCTION public.admin_retain_client_deposit(p_booking_id uuid,p_amount numeric,p_reference text,p_notes text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE b public.admin_control_records%ROWTYPE; v_available numeric(14,2);
BEGIN
  SELECT * INTO b FROM public.admin_control_records WHERE id=p_booking_id AND resource='booking' AND archived_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Contratación no encontrada.'; END IF;
  IF b.event_status<>'cancelled' OR b.cancellation_responsible<>'client' OR b.financial_status<>'deposit_reschedulable' THEN
    RAISE EXCEPTION 'La retención solo aplica a una cancelación atribuible al contratante con anticipo sujeto a reprogramación.';
  END IF;
  SELECT GREATEST(0,COALESCE(sum(amount) FILTER(WHERE movement_type='deposit_received'),0)-COALESCE(sum(amount) FILTER(WHERE movement_type IN ('refund_paid','deposit_retained')),0))
  INTO v_available FROM public.admin_money_movements WHERE booking_id=p_booking_id;
  IF p_amount<=0 OR p_amount>v_available THEN RAISE EXCEPTION 'El importe supera el anticipo disponible (%).',v_available; END IF;
  INSERT INTO public.admin_money_movements(booking_id,client_id,movement_type,amount,currency,reference,notes)
  VALUES(p_booking_id,b.client_id,'deposit_retained',p_amount,b.currency,p_reference,p_notes);
  IF p_amount>=v_available THEN UPDATE public.admin_control_records SET financial_status='deposit_retained' WHERE id=p_booking_id; END IF;
  INSERT INTO public.admin_control_history(record_id,action,summary,after_data)
  VALUES(p_booking_id,'deposit_retained','Anticipo retenido conforme a la condición contractual: '||p_amount||' '||b.currency,jsonb_build_object('amount',p_amount,'reference',p_reference,'notes',p_notes));
  RETURN jsonb_build_object('ok',true,'remaining',GREATEST(0,v_available-p_amount));
END; $$;
REVOKE ALL ON FUNCTION public.admin_retain_client_deposit(uuid,numeric,text,text) FROM PUBLIC,anon,authenticated;

GRANT EXECUTE ON FUNCTION public.admin_resolve_booking_incident(uuid,text,text,text,text,timestamptz,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_register_refund_paid(uuid,numeric,text,text,text,timestamptz) TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_add_client_interaction(uuid,text,text,timestamptz) TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_merge_clients(uuid,uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_retain_client_deposit(uuid,numeric,text,text) TO service_role;

-- Auditoría e historial automáticos dentro de la misma transacción que cada cambio.
CREATE OR REPLACE FUNCTION public.admin_audit_control_record_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_action text; v_summary text;
BEGIN
  IF TG_OP='INSERT' THEN
    v_action:='create'; v_summary:='Registro creado: '||NEW.title;
    INSERT INTO public.admin_audit_log(entity_table,entity_id,action,after_data) VALUES('admin_control_records',NEW.id,v_action,to_jsonb(NEW));
    INSERT INTO public.admin_control_history(record_id,action,summary,after_data) VALUES(NEW.id,v_action,v_summary,to_jsonb(NEW));
    RETURN NEW;
  END IF;
  v_action:=CASE WHEN OLD.archived_at IS NULL AND NEW.archived_at IS NOT NULL THEN 'archive' ELSE 'update' END;
  v_summary:=CASE WHEN v_action='archive' THEN 'Registro archivado: ' ELSE 'Registro actualizado: ' END||NEW.title;
  INSERT INTO public.admin_audit_log(entity_table,entity_id,action,before_data,after_data) VALUES('admin_control_records',NEW.id,v_action,to_jsonb(OLD),to_jsonb(NEW));
  INSERT INTO public.admin_control_history(record_id,action,summary,before_data,after_data) VALUES(NEW.id,v_action,v_summary,to_jsonb(OLD),to_jsonb(NEW));
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS admin_control_record_audit_trigger ON public.admin_control_records;
CREATE TRIGGER admin_control_record_audit_trigger AFTER INSERT OR UPDATE ON public.admin_control_records
FOR EACH ROW EXECUTE FUNCTION public.admin_audit_control_record_change();

ALTER TABLE public.admin_money_movements DROP CONSTRAINT IF EXISTS admin_money_movements_movement_type_check;
ALTER TABLE public.admin_money_movements ADD CONSTRAINT admin_money_movements_movement_type_check
  CHECK (movement_type IN ('deposit_received','balance_received','expense','refund_due','refund_paid','deposit_retained','deposit_applied','adjustment','adjustment_credit','adjustment_debit'));
