-- Refresh ROMZ menu catalog imagery and add World Cup-era single products.
-- Safe to run on existing databases: products are upserted by slug.

insert into public.products
  (category_id, slug, name, description, price_xaf, image_url, badge, is_featured, is_customisable, sort_order)
values
  ((select id from public.categories where slug = 'ice-creams'), 'build-your-own-ice-cream', 'Build Your Own Ice Cream', 'Choose 2-3 flavours and up to 2 toppings.', 1500, '/optimized/products/product-ice-cream.webp', 'Custom', true, true, 10),
  ((select id from public.categories where slug = 'ice-creams'), 'ice-cream-two-scoops', 'Ice Cream Cup (2 Scoops)', 'A ready-to-enjoy ROMZ ice cream cup with two scoops and toppings.', 1500, '/optimized/products/product-ice-cream.webp', '2 Scoops', false, false, 15),
  ((select id from public.categories where slug = 'gelatos'), 'mixed-flavours-gelato-sundae', 'Mixed Flavours Gelato Sundae', 'A colourful mix of ROMZ gelato.', 2000, '/optimized/products/product-ice-cream.webp', 'Popular', true, false, 20),
  ((select id from public.categories where slug = 'quick-bites'), 'beef-burger', 'Beef Burger', 'A satisfying beef burger prepared fresh to order.', 1000, '/optimized/products/product-beef-burger.webp', null, false, false, 30),
  ((select id from public.categories where slug = 'quick-bites'), 'chicken-burger', 'Chicken Burger', 'A fresh chicken burger layered with crisp toppings and ROMZ sauce.', 1000, '/optimized/products/product-chicken-burger.webp', null, false, false, 35),
  ((select id from public.categories where slug = 'quick-bites'), 'chicken-pops-and-fries', 'Chicken Pops & Fries', 'Crispy bite-sized chicken served with golden fries.', 3000, '/optimized/products/product-chicken-pops-fries.webp', 'Best seller', true, false, 40),
  ((select id from public.categories where slug = 'quick-bites'), 'medium-crispy-chicken', 'Medium Crispy Chicken', 'Crispy seasoned chicken served with fries.', 3500, '/optimized/products/product-medium-crispy-chicken.webp', null, false, false, 50),
  ((select id from public.categories where slug = 'quick-bites'), 'potato-fries', 'Potato Fries', 'Golden ROMZ fries served hot and crispy.', 1000, '/optimized/products/product-potato-fries.webp', null, false, false, 55),
  ((select id from public.categories where slug = 'quick-bites'), 'beef-shawarma-wraps', 'Beef Shawarma Wraps', 'Warm beef shawarma wraps with fresh vegetables and creamy sauce.', 1500, '/optimized/products/product-beef-shawarma-wrap.webp', null, false, false, 60),
  ((select id from public.categories where slug = 'quick-bites'), 'chicken-shawarma-wraps', 'Chicken Shawarma Wraps', 'Warm chicken shawarma wraps prepared fresh with ROMZ flavour.', 1500, '/optimized/products/product-chicken-shawarma-wrap.webp', null, false, false, 65),
  ((select id from public.categories where slug = 'desserts'), 'milkshake', 'Milkshake', 'Cold, creamy and blended to order.', 1500, '/optimized/products/product-milkshake.webp', null, false, false, 70),
  ((select id from public.categories where slug = 'desserts'), 'milky-popcorn', 'Milky Popcorn', 'Sweet milky popcorn for snacking, sharing and movie nights.', 500, '/optimized/products/product-milky-popcorn.webp', null, false, false, 75),
  ((select id from public.categories where slug = 'desserts'), 'slush-drink', 'Slush Drink', 'A bright, icy fruit slush drink served cold.', 1000, '/optimized/products/product-slush-drink.webp', null, false, false, 80),
  ((select id from public.categories where slug = 'desserts'), 'swiss-roll-cake', 'Swiss Roll Cake', 'Soft swiss roll cake with a creamy swirl.', 1000, '/optimized/products/product-swiss-roll-cake.webp', null, false, false, 85)
on conflict (slug) do update set
  category_id = excluded.category_id,
  name = excluded.name,
  description = excluded.description,
  price_xaf = excluded.price_xaf,
  image_url = excluded.image_url,
  badge = excluded.badge,
  is_active = true,
  is_featured = excluded.is_featured,
  is_customisable = excluded.is_customisable,
  sort_order = excluded.sort_order;

update public.products
set is_active = false
where slug in ('shawarma-wraps', 'cake-slice');
