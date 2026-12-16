# Canchas Miravalle

Propuesta de agenda de alquiler de canchas para el Colegio Miravalle, en Cartago. La aplicación usa Next.js, Tailwind CSS y Supabase.

## Demostración

```bash
npm ci
npm run dev
```

Abrí [http://localhost:3000](http://localhost:3000). En **Administración demo → Calendario**, elegí una fecha, una cancha y un rango para habilitarlo. El calendario empieza vacío; sin horarios habilitados, no hay turnos para reservar.

En **Probar el calendario**, iniciá sesión con la cuenta de prueba y reservá de 1 a 5 horas consecutivas en una cancha sintética, de fútbol sala o de baloncesto. La tarifa de prueba es ₡22.000 por hora. **Mis reservas** y **Administración demo** permiten revisar solicitudes, bloqueos y pagos simulados. Los datos se guardan solo en el navegador.

La [propuesta para la Dirección](public/propuesta-canchas-miravalle.pdf) está lista para compartir.

## Preparar un piloto con datos reales

1. Usá un proyecto Supabase separado para Miravalle. Prepará el esquema y las políticas del repositorio, aplicá [`miravalle_open_hours_migration.sql`](miravalle_open_hours_migration.sql) y cargá exclusivamente las canchas autorizadas como recursos `FIELD` con nombres distintos. Los datos de ejemplo de Sport Parking no corresponden al colegio.
2. Configurá `.env.local` con los valores de `.env.example`. Fijá la tarifa aprobada en `MIRAVALLE_HOURLY_RATE_CRC` y activá las solicitudes con `MIRAVALLE_LIVE_BOOKING=true`. Para los enlaces de confirmación y recuperación, configurá `NEXT_PUBLIC_SITE_URL` y los destinos aceptados en Supabase Auth. Volvé a iniciar el servidor o recompilá después de cambiar la configuración.
3. Verificá el registro, el calendario y el panel con cuentas de prueba. El nombre y el teléfono son obligatorios para reservar, incluidos los perfiles creados antes de la migración o mediante Google. La gente sigue iniciando sesión con correo y contraseña o Google, si está habilitado.
4. En **Administración → Calendario** se publican horarios por fecha y cancha y se registran bloqueos escolares. En **Pendientes** se aprueban o rechazan las solicitudes. Los pagos se coordinan fuera del sistema; el 8450-0555 es para enviar comprobantes. El colegio debe confirmar el número de destino de SINPE.

Antes de abrir reservas al público, validá las pautas de `src/lib/miravalle.ts` con la Dirección y probá solicitudes, retiros de horarios y bloqueos en el proyecto Supabase del colegio.
