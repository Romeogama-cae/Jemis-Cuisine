-- Données fictives d'initialisation pour Kinshasa (Bistro Gombe)
insert into restaurants (id, slug, name, tagline, address, phone, accent_color, currency, receipt_footer)
values (
  '00000000-0000-0000-0000-000000000001',
  'bistro-gombe',
  'Bistro Gombe',
  'Cuisine congolaise & grillades au bord du fleuve',
  '14 Avenue de la Gombe, Kinshasa, RDC',
  '+243 81 000 0000',
  '#1B5E42',
  'FC',
  'Merci de votre visite à Bistro Gombe. Document non normalisé.'
) on conflict (slug) do nothing;

insert into dining_tables (restaurant_id, code, label, zone, capacity) values
  ('00000000-0000-0000-0000-000000000001', 'T01', 'Table 01', 'Terrasse', 4),
  ('00000000-0000-0000-0000-000000000001', 'T02', 'Table 02', 'Terrasse', 4),
  ('00000000-0000-0000-0000-000000000001', 'T03', 'Table 03', 'Salle', 2),
  ('00000000-0000-0000-0000-000000000001', 'T04', 'Table 04', 'Salle', 6),
  ('00000000-0000-0000-0000-000000000001', 'T05', 'Table 05', 'Salon VIP', 8),
  ('00000000-0000-0000-0000-000000000001', 'T06', 'Table 06', 'Terrasse', 4)
on conflict (restaurant_id, code) do nothing;
