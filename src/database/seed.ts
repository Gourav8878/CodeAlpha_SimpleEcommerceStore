import bcrypt from 'bcryptjs';
import db from './db.ts';

export interface SeedProduct {
  name: string;
  slug: string;
  description: string;
  price: number;
  category: string;
  image_url: string;
  stock: number;
  featured: number;
}

const SAMPLE_PRODUCTS: SeedProduct[] = [
  {
    name: 'Studio ANC Wireless Headphones',
    slug: 'studio-anc-wireless-headphones',
    description:
      'Over-ear active noise-cancelling headphones engineered with custom 40mm acoustic drivers, 38-hour battery life, multipoint Bluetooth 5.3, and memory-foam ear cushions for all-day studio clarity.',
    price: 179.0,
    category: 'Audio & Tech',
    image_url: '/src/assets/images/product_anc_headphones_1796916819603.jpg',
    stock: 18,
    featured: 1,
  },
  {
    name: 'Nordic Silver Leather Watch',
    slug: 'nordic-silver-leather-watch',
    description:
      '38mm surgical-grade brushed stainless steel case paired with a warm ivory dial, vegetable-tanned black calfskin strap, scratch-resistant sapphire crystal, and precision Japanese movement.',
    price: 165.0,
    category: 'Watches',
    image_url: '/src/assets/images/product_nordic_watch_1796916823187.jpg',
    stock: 12,
    featured: 1,
  },
  {
    name: 'Trailhead Waxed Canvas Backpack',
    slug: 'trailhead-waxed-canvas-backpack',
    description:
      'Weather-resistant 22L everyday commuter pack crafted from heavy waxed canvas with full-grain leather strap closures, padded 16-inch laptop sleeve, and hidden travel pocket.',
    price: 128.0,
    category: 'Carry & Travel',
    image_url: '/src/assets/images/product_canvas_backpack_1796916823024.jpg',
    stock: 15,
    featured: 1,
  },
  {
    name: 'Artisan Stoneware Mug Set',
    slug: 'artisan-stoneware-mug-set',
    description:
      'Two-piece 320ml ceramic coffee mug set in speckled warm oat and matte charcoal glazes. High-fired stoneware retains warmth longer and is dishwasher and microwave safe.',
    price: 38.0,
    category: 'Home & Desk',
    image_url: '/src/assets/images/product_ceramic_mugs_1796916820662.jpg',
    stock: 28,
    featured: 1,
  },
  {
    name: 'Lumen Architect LED Desk Lamp',
    slug: 'lumen-architect-led-desk-lamp',
    description:
      'Minimalist matte-black aluminum task lamp featuring a solid brushed brass pivot joint, stepless warm-to-daylight dimming, and 95+ CRI eye-care illumination.',
    price: 89.0,
    category: 'Home & Desk',
    image_url: '/src/assets/images/product_desk_lamp_1796916821231.jpg',
    stock: 11,
    featured: 1,
  },
  {
    name: 'Aero True Wireless Earbuds',
    slug: 'aero-true-wireless-earbuds',
    description:
      'Compact acoustic earbuds housed in a bead-blasted aluminum charging case. Delivers crisp vocal isolation, adaptive transparency mode, and 28 hours of combined battery.',
    price: 119.0,
    category: 'Audio & Tech',
    image_url: '/images/product-earbuds.svg',
    stock: 20,
    featured: 0,
  },
  {
    name: 'Kinetix Aluminum Laptop Stand',
    slug: 'kinetix-aluminum-laptop-stand',
    description:
      'Precision CNC-machined anodized aluminum riser engineered to elevate laptops to an ergonomic 18-degree typing and eye-line angle with silicone contact pads.',
    price: 74.0,
    category: 'Audio & Tech',
    image_url: '/images/product-desk-stand.svg',
    stock: 16,
    featured: 0,
  },
  {
    name: 'Sovereign Field Chronograph',
    slug: 'sovereign-field-chronograph',
    description:
      'Matte-slate chronograph timepiece with dual sub-dials, luminous indices, 10 ATM water resistance, and quick-release woven nylon and leather strap compatibility.',
    price: 210.0,
    category: 'Watches',
    image_url: '/images/product-chronograph.svg',
    stock: 7,
    featured: 1,
  },
  {
    name: 'Metro Commuter Tech Briefcase',
    slug: 'metro-commuter-tech-briefcase',
    description:
      'Slim architectural commuter folio built from water-repellent ballistic weave with sealed YKK zippers, luggage pass-through band, and modular cable pockets.',
    price: 96.0,
    category: 'Carry & Travel',
    image_url: '/images/product-briefcase.svg',
    stock: 14,
    featured: 0,
  },
];

export function seedDatabase({ force = false } = {}): { seeded: boolean; count?: number; message?: string } {
  const existingCount = (db.prepare('SELECT COUNT(*) AS count FROM products').get() as { count: number }).count;

  if (existingCount > 0 && !force) {
    return { seeded: false, message: 'Database already contains products.' };
  }

  const runSeed = db.transaction(() => {
    if (force) {
      db.prepare('DELETE FROM order_items').run();
      db.prepare('DELETE FROM orders').run();
      db.prepare('DELETE FROM products').run();
    }

    const insertProduct = db.prepare(`
      INSERT INTO products (name, slug, description, price, category, image_url, stock, featured)
      VALUES (@name, @slug, @description, @price, @category, @image_url, @stock, @featured)
      ON CONFLICT(slug) DO UPDATE SET
        name = excluded.name,
        description = excluded.description,
        price = excluded.price,
        category = excluded.category,
        image_url = excluded.image_url,
        stock = excluded.stock,
        featured = excluded.featured
    `);

    for (const product of SAMPLE_PRODUCTS) {
      insertProduct.run(product);
    }

    // Seed a demo customer with sample orders for immediate evaluation
    const demoEmail = 'demo@velorastore.com';
    let demoUser = db.prepare('SELECT id FROM users WHERE email = ?').get(demoEmail) as
      | { id: number }
      | undefined;

    if (!demoUser) {
      const passwordHash = bcrypt.hashSync('Demo@1234', 10);
      const info = db
        .prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)')
        .run('Alex Morgan', demoEmail, passwordHash);
      demoUser = { id: Number(info.lastInsertRowid) };

      const headphones = db
        .prepare('SELECT id, name, price, image_url FROM products WHERE slug = ?')
        .get('studio-anc-wireless-headphones') as
        | { id: number; name: string; price: number; image_url: string }
        | undefined;
      const mugs = db
        .prepare('SELECT id, name, price, image_url FROM products WHERE slug = ?')
        .get('artisan-stoneware-mug-set') as
        | { id: number; name: string; price: number; image_url: string }
        | undefined;
      const watch = db
        .prepare('SELECT id, name, price, image_url FROM products WHERE slug = ?')
        .get('nordic-silver-leather-watch') as
        | { id: number; name: string; price: number; image_url: string }
        | undefined;

      if (headphones && mugs && watch) {
        const order1Subtotal = Number((headphones.price + mugs.price).toFixed(2));
        const ord1 = db
          .prepare(`
            INSERT INTO orders (
              order_number, user_id, customer_name, customer_email, phone,
              shipping_address, city, state, postal_code, payment_method,
              subtotal, shipping_fee, total_amount, status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', '-6 days'))
          `)
          .run(
            'VEL-20261204-841209',
            demoUser.id,
            'Alex Morgan',
            demoEmail,
            '+1 (555) 234-8910',
            '420 Mercer Street, Apt 5B',
            'Seattle',
            'WA',
            '98109',
            'Cash on Delivery',
            order1Subtotal,
            0,
            order1Subtotal,
            'Delivered'
          );

        db.prepare(`
          INSERT INTO order_items (order_id, product_id, product_name, product_image, quantity, unit_price, line_total)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(ord1.lastInsertRowid, headphones.id, headphones.name, headphones.image_url, 1, headphones.price, headphones.price);

        db.prepare(`
          INSERT INTO order_items (order_id, product_id, product_name, product_image, quantity, unit_price, line_total)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(ord1.lastInsertRowid, mugs.id, mugs.name, mugs.image_url, 1, mugs.price, mugs.price);

        const ord2 = db
          .prepare(`
            INSERT INTO orders (
              order_number, user_id, customer_name, customer_email, phone,
              shipping_address, city, state, postal_code, payment_method,
              subtotal, shipping_fee, total_amount, status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', '-2 days'))
          `)
          .run(
            'VEL-20261208-392014',
            demoUser.id,
            'Alex Morgan',
            demoEmail,
            '+1 (555) 234-8910',
            '420 Mercer Street, Apt 5B',
            'Seattle',
            'WA',
            '98109',
            'Cash on Delivery',
            watch.price,
            0,
            watch.price,
            'Processing'
          );

        db.prepare(`
          INSERT INTO order_items (order_id, product_id, product_name, product_image, quantity, unit_price, line_total)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(ord2.lastInsertRowid, watch.id, watch.name, watch.image_url, 1, watch.price, watch.price);
      }
    }
  });

  runSeed();
  return { seeded: true, count: SAMPLE_PRODUCTS.length };
}

const isDirectExecution =
  process.argv[1] && process.argv[1].endsWith('seed.ts');

if (isDirectExecution) {
  const result = seedDatabase({ force: process.argv.includes('--force') });
  console.log('Seed result:', result);
  process.exit(0);
}
