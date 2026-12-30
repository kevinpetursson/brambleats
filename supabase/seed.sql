-- Starter catalog for a later live Supabase project.
-- Local demo mode uses lib/seed/catalog.ts instead.

insert into stores (id, name, status)
values
  ('11111111-1111-1111-1111-111111111111', 'FreshMart', 'validated'),
  ('22222222-2222-2222-2222-222222222222', 'Corner Grocers', 'pending');

insert into store_locations (id, store_id, label, city)
values
  ('33333333-3333-3333-3333-333333333333', '11111111-1111-1111-1111-111111111111', 'FreshMart Main Street', 'Sample City'),
  ('44444444-4444-4444-4444-444444444444', '22222222-2222-2222-2222-222222222222', 'Corner Grocers Queen', 'Sample City');

insert into aisle_orders (store_id, location_id, status, aisles)
values
  (
    '11111111-1111-1111-1111-111111111111',
    '33333333-3333-3333-3333-333333333333',
    'validated',
    '[
      {"category":"produce","aisle":"Aisle 1 Produce"},
      {"category":"bakery","aisle":"Aisle 2 Bakery"},
      {"category":"meat","aisle":"Aisle 3 Meat and fish"},
      {"category":"dairy","aisle":"Aisle 4 Dairy"},
      {"category":"frozen","aisle":"Aisle 5 Frozen"},
      {"category":"pantry","aisle":"Aisle 6 Pantry"},
      {"category":"spices","aisle":"Aisle 7 Spices"},
      {"category":"other","aisle":"Aisle 8 Other"}
    ]'::jsonb
  );

insert into recipes (id, title, summary, source_url, source_name, servings, prep_minutes, cook_minutes, tags, course, status)
values
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
    'Weeknight tomato pasta',
    'A simple tomato sauce with onion, garlic, and basil.',
    null,
    null,
    4,
    10,
    25,
    array['pasta','vegetarian'],
    'main',
    'published'
  ),
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2',
    'Red lentil soup',
    'A filling pot of lentils, carrot, and cumin.',
    'https://www.bbcgoodfood.com/recipes/red-lentil-soup',
    'BBC Good Food',
    4,
    15,
    30,
    array['soup','vegetarian','vegan'],
    'main',
    'published'
  ),
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3',
    'Community harvest stew',
    'A submitted stew waiting for recipe review.',
    null,
    null,
    4,
    20,
    45,
    array['soup','vegetarian'],
    'main',
    'pending'
  );

insert into recipe_ingredients (recipe_id, name, quantity, unit, category, package_size, package_unit, package_label, sort_order)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'pasta', 400, 'g', 'pantry', 400, 'g', '1 box pasta', 1),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'canned tomatoes', 796, 'ml', 'pantry', 796, 'ml', '1 can tomatoes', 2),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', 'red lentils', 250, 'g', 'pantry', 500, 'g', '1 bag red lentils', 1),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', 'carrot', 2, 'piece', 'produce', 1, 'bag', '1 bag carrots', 2);

insert into recipe_steps (recipe_id, body, sort_order)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'Soften onion and garlic in oil.', 1),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'Add tomatoes and simmer until thick.', 2),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'Toss with cooked pasta and basil.', 3),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', 'Cook onion and carrot in oil.', 1),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', 'Add lentils, broth, and cumin.', 2),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', 'Simmer until the lentils are soft.', 3);
