-- BORRA todas las tablas del proyecto. Úsalo solo si ya ejecutaste una versión anterior
-- de schema.sql y todavía no hay datos reales. Después ejecuta schema.sql y seed_catalogos.sql.
DROP TABLE IF EXISTS
  estimacion_recomendacion, recomendaciones,
  riego, descarga_sanitario, lavado_trastes, lavado_ropa, ducha,
  estimaciones, referencias_consumo,
  metodo_riego, tipo_sanitario, metodo_trastes, tipo_lavadora, tipo_regadera,
  sesiones, usuarios
CASCADE;
