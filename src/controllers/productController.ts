import type { NextFunction, Request, Response } from 'express';
import db from '../database/db.ts';
import { sanitizeString } from '../utils/validators.ts';

export function listProducts(req: Request, res: Response, next: NextFunction): void {
  try {
    const search = sanitizeString(req.query.search);
    const category = sanitizeString(req.query.category);
    const sort = sanitizeString(req.query.sort) || 'featured';
    const featured = req.query.featured === 'true';

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (search) {
      conditions.push('(name LIKE ? OR description LIKE ? OR category LIKE ?)');
      const term = `%${search}%`;
      params.push(term, term, term);
    }

    if (category && category.toLowerCase() !== 'all') {
      conditions.push('category = ?');
      params.push(category);
    }

    if (featured) {
      conditions.push('featured = 1');
    }

    let orderBy = 'featured DESC, id ASC';
    if (sort === 'price_asc') orderBy = 'price ASC, id ASC';
    else if (sort === 'price_desc') orderBy = 'price DESC, id ASC';
    else if (sort === 'newest') orderBy = 'created_at DESC, id DESC';

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const products = db
      .prepare(`SELECT * FROM products ${whereClause} ORDER BY ${orderBy}`)
      .all(...params);

    const categoryRows = db
      .prepare('SELECT DISTINCT category FROM products ORDER BY category ASC')
      .all() as { category: string }[];

    res.status(200).json({
      products,
      categories: categoryRows.map((row) => row.category),
    });
  } catch (err) {
    next(err);
  }
}

export function getProductById(req: Request, res: Response, next: NextFunction): void {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid product ID.' });
      return;
    }

    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as
      | { id: number; category: string }
      | undefined;

    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const relatedProducts = db
      .prepare(
        'SELECT * FROM products WHERE category = ? AND id != ? ORDER BY featured DESC, id ASC LIMIT 3'
      )
      .all(product.category, product.id);

    res.status(200).json({
      product,
      relatedProducts,
    });
  } catch (err) {
    next(err);
  }
}
