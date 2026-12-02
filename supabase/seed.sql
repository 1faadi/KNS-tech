-- ---------------------------------------------------------------------------
-- Demo seed (mirrors src/lib/sample-data.ts). Applied by `supabase db reset` locally; for production run only if you want demo data.
insert into categories (slug, name, description, sort_order) values
  ('laptops', 'Laptops', 'Business and consumer laptops from Dell, HP, Lenovo and Apple.', 1),
  ('desktops', 'Desktops & Workstations', 'Office desktops, all-in-ones and workstations.', 2),
  ('networking', 'Networking', 'Switches, routers, access points and firewalls.', 3),
  ('printers', 'Printers & Scanners', 'Laser, inkjet and multifunction printers.', 4),
  ('cctv-biometrics', 'CCTV & Biometrics', 'IP cameras, NVRs and attendance devices.', 5),
  ('accessories', 'Accessories', 'Monitors, keyboards, storage and UPS.', 6)
on conflict (slug) do nothing;

insert into brands (slug, name) values
  ('dell', 'Dell'), ('hp', 'HP'), ('lenovo', 'Lenovo'), ('cisco', 'Cisco'),
  ('epson', 'Epson'), ('hikvision', 'Hikvision'), ('tp-link', 'TP-Link')
on conflict (slug) do nothing;

insert into products (slug, name, sku, category_id, brand_id, short_description, specs, in_stock, featured) values
  ('dell-latitude-5440', 'Dell Latitude 5440', 'DL-5440-I5', (select id from categories where slug='laptops'), (select id from brands where slug='dell'), '14" business laptop, Intel Core i5 13th Gen, 16GB RAM, 512GB SSD', '{"Processor":"Intel Core i5-1335U","RAM":"16GB DDR4","Storage":"512GB NVMe SSD","Display":"14\" FHD IPS","Warranty":"1 year"}'::jsonb, true, true),
  ('hp-probook-450-g10', 'HP ProBook 450 G10', 'HP-450G10', (select id from categories where slug='laptops'), (select id from brands where slug='hp'), '15.6" business laptop, Intel Core i7 13th Gen, 16GB RAM', '{"Processor":"Intel Core i7-1355U","RAM":"16GB","Storage":"512GB SSD","Display":"15.6\" FHD"}'::jsonb, true, true),
  ('lenovo-thinkpad-e14-gen-5', 'Lenovo ThinkPad E14 Gen 5', 'TP-E14G5', (select id from categories where slug='laptops'), (select id from brands where slug='lenovo'), '14" ThinkPad, AMD Ryzen 5 7530U, 8GB RAM, 512GB SSD', '{"Processor":"AMD Ryzen 5 7530U","RAM":"8GB","Storage":"512GB SSD"}'::jsonb, false, false),
  ('dell-optiplex-7010-sff', 'Dell OptiPlex 7010 SFF', 'DO-7010', (select id from categories where slug='desktops'), (select id from brands where slug='dell'), 'Small form factor office desktop, Core i5 13th Gen', '{"Processor":"Intel Core i5-13500","RAM":"8GB","Storage":"256GB SSD"}'::jsonb, true, true),
  ('hp-prodesk-400-g9', 'HP ProDesk 400 G9 Mini', 'HP-400G9', (select id from categories where slug='desktops'), (select id from brands where slug='hp'), 'Compact mini PC for offices, Core i3', '{"Processor":"Intel Core i3-12100T","RAM":"8GB"}'::jsonb, true, false),
  ('cisco-catalyst-c1000-24t', 'Cisco Catalyst C1000-24T-4G-L', 'C1000-24T-4G-L', (select id from categories where slug='networking'), (select id from brands where slug='cisco'), '24-port Gigabit managed switch with 4x 1G SFP uplinks', '{"Ports":"24x 1G RJ45","Uplinks":"4x 1G SFP","Management":"Managed L2"}'::jsonb, true, true),
  ('tp-link-tl-sg1016d', 'TP-Link TL-SG1016D', 'TL-SG1016D', (select id from categories where slug='networking'), (select id from brands where slug='tp-link'), '16-port Gigabit unmanaged desktop/rackmount switch', '{"Ports":"16x 1G RJ45","Management":"Unmanaged"}'::jsonb, true, false),
  ('tp-link-eap225', 'TP-Link Omada EAP225 Access Point', 'EAP225', (select id from categories where slug='networking'), (select id from brands where slug='tp-link'), 'AC1350 ceiling-mount dual-band Wi-Fi access point, PoE', '{"Standard":"802.11ac Wave 2","Power":"PoE 802.3af"}'::jsonb, true, false),
  ('epson-l3250', 'Epson EcoTank L3250', 'C11CJ67', (select id from categories where slug='printers'), (select id from brands where slug='epson'), 'Wi-Fi all-in-one ink tank printer (print, scan, copy)', '{"Type":"Ink tank MFP","Connectivity":"Wi-Fi, USB"}'::jsonb, true, true),
  ('hp-laserjet-pro-m404dn', 'HP LaserJet Pro M404dn', 'W1A53A', (select id from categories where slug='printers'), (select id from brands where slug='hp'), 'Mono laser printer with duplex and network', '{"Type":"Mono laser","Speed":"38 ppm","Duplex":"Automatic"}'::jsonb, true, false),
  ('hikvision-ds-2cd1043g2-liu', 'Hikvision DS-2CD1043G2-LIU 4MP IP Camera', 'DS-2CD1043G2-LIU', (select id from categories where slug='cctv-biometrics'), (select id from brands where slug='hikvision'), '4MP smart hybrid-light bullet IP camera with built-in mic', '{"Resolution":"4MP","Night":"Smart hybrid light 30m","Audio":"Built-in mic"}'::jsonb, true, true),
  ('dell-p2423h-monitor', 'Dell P2423H 24" Monitor', 'P2423H', (select id from categories where slug='accessories'), (select id from brands where slug='dell'), '24" Full HD IPS office monitor, height adjustable', '{"Size":"23.8\"","Resolution":"1920x1080","Ports":"HDMI, DP, VGA, USB"}'::jsonb, true, false)
on conflict (slug) do nothing;
