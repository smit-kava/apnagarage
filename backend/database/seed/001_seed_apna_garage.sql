-- Safe to run more than once. Real address and phone are intentionally blank.
INSERT INTO garages (garage_id, garage_name, address, phone, currency, default_language)
VALUES (1, 'Apna Garage', '', '', 'INR', 'gu')
ON CONFLICT (garage_id) DO UPDATE
SET garage_name = EXCLUDED.garage_name,
    currency = EXCLUDED.currency,
    default_language = EXCLUDED.default_language;

SELECT setval(pg_get_serial_sequence('garages','garage_id'),
              GREATEST((SELECT COALESCE(MAX(garage_id),1) FROM garages),1));

INSERT INTO service_types (garage_id, name_gu, name_en, default_price, sort_order)
VALUES
 (1, 'સામાન્ય સર્વિસ', 'General Service', 0, 1),
 (1, 'ઓઇલ બદલવું', 'Oil Change', 0, 2),
 (1, 'રિપેરિંગ', 'Repairing', 0, 3)
ON CONFLICT (garage_id, name_gu) DO NOTHING;
