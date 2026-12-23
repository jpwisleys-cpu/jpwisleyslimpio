# Activar la tienda (solo una vez)
El aviso «La base de datos de la tienda aún no está creada» desaparece al crear las tablas:
1. Abre Supabase (o Lovable → Cloud → Database → SQL) y pega TODO `docs/STORE-SCHEMA-COMPLETO.sql`. Ejecuta. (Es repetible sin riesgo.)
2. Secretos: `JP_MASTER_KEY` (≥10). `STORE_SESSION_SECRET` (≥32) es recomendable; si falta, la tienda deriva uno de la llave maestra y funciona igual.
3. Recarga /store → engranaje → Modo administrador.
