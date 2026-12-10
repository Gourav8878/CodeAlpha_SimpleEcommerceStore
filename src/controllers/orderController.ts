import crypto from 'node:crypto';
import type { NextFunction, Response } from 'express';
import db from '../database/db.ts';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import { AppError } from '../middleware/errorHandler.ts';
import { isPositiveInt, isValidPhone, sanitizeString } from '../utils/validators.ts';

const FREE_SHIPPING_THRESHOLD = 100;
const STANDARD_SHIPPING_FEE = 8;

function generateOrderNumber(): string {
  const now = new Date();
  const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const randomPart = crypto.randomInt(100000, 999999);
  return `VEL-${datePart}-${randomPart}`;
}

export function createOrder(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const customerName = sanitizeString(req.body?.customerName);
    const phone = sanitizeString(req.body?.phone);
    const shippingAddress = sanitizeString(req.body?.shippingAddress);
    const city = sanitizeString(req.body?.city);
    const state = sanitizeString(req.body?.state);
    const postalCode = sanitizeString(req.body?.postalCode);
    const paymentMethod = sanitizeString(req.body?.paymentMethod) || 'Cash on Delivery';
    const items = Array.isArray(req.body?.items) ? req.body.items : [];

    if (customerName.length < 2 || customerName.length > 100) {
      res.status(400).json({ error: 'Please enter a valid recipient full name.' });
      return;
    }
    if (!isValidPhone(phone)) {
      res.status(400).json({ error: 'Please enter a valid phone number.' });
      return;
    }
    if (shippingAddress.length < 5 || shippingAddress.length > 200) {
      res.status(400).json({ error: 'Please enter a complete street address.' });
      return;
    }
    if (city.length < 2 || state.length < 2 || postalCode.length < 3) {
      res.status(400).json({ error: 'Please enter valid city, state, and postal code.' });
      return;
    }
    if (items.length === 0) {
      res.status(400).json({ error: 'Your cart is empty.' });
      return;
    }
    if (paymentMethod !== 'Cash on Delivery') {
      res.status(400).json({ error: 'Unsupported payment method selected.' });
      return;
    }

    const consolidatedMap = new Map<number, number>();
    for (const rawItem of items) {
      const productId = Number(rawItem?.productId);
      const quantity = Number(rawItem?.quantity);
      if (!isPositiveInt(productId) || !isPositiveInt(quantity)) {
        res.status(400).json({ error: 'Invalid cart item or quantity.' });
        return;
      }
      consolidatedMap.set(productId, (consolidatedMap.get(productId) || 0) + quantity);
    }

    const userId = req.user.id;
    const userEmail = req.user.email;

    const placeOrderTransaction = db.transaction(() => {
      let subtotal = 0;
      const verifiedItems: Array<{
        productId: number;
        productName: string;
        productImage: string;
        quantity: number;
        unitPrice: number;
        lineTotal: number;
      }> = [];

      for (const [productId, quantity] of consolidatedMap.entries()) {
        const product = db.prepare('SELECT * FROM products WHERE id = ?').get(productId) as
          | { id: number; name: string; price: number; stock: number; image_url: string }
          | undefined;

        if (!product) {
          throw new AppError(`Product ID ${productId} is no longer available.`, 404);
        }

        if (product.stock < quantity) {
          throw new AppError(
            `Only ${product.stock} unit(s) available for "${product.name}". Please adjust your cart.`,
            400
          );
        }

        const lineTotal = Number((product.price * quantity).toFixed(2));
        subtotal = Number((subtotal + lineTotal).toFixed(2));

        verifiedItems.push({
          productId: product.id,
          productName: product.name,
          productImage: product.image_url,
          quantity,
          unitPrice: product.price,
          lineTotal,
        });
      }

      const shippingFee = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
      const totalAmount = Number((subtotal + shippingFee).toFixed(2));
      const orderNumber = generateOrderNumber();

      const orderResult = db
        .prepare(`
          INSERT INTO orders (
            order_number, user_id, customer_name, customer_email, phone,
            shipping_address, city, state, postal_code, payment_method,
            subtotal, shipping_fee, total_amount, status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending')
        `)
        .run(
          orderNumber,
          userId,
          customerName,
          userEmail,
          phone,
          shippingAddress,
          city,
          state,
          postalCode,
          paymentMethod,
          subtotal,
          shippingFee,
          totalAmount
        );

      const orderId = Number(orderResult.lastInsertRowid);

      const insertOrderItem = db.prepare(`
        INSERT INTO order_items (
          order_id, product_id, product_name, product_image, quantity, unit_price, line_total
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `);

      const decrementStock = db.prepare(
        'UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?'
      );

      for (const item of verifiedItems) {
        insertOrderItem.run(
          orderId,
          item.productId,
          item.productName,
          item.productImage,
          item.quantity,
          item.unitPrice,
          item.lineTotal
        );

        const stockUpdate = decrementStock.run(item.quantity, item.productId, item.quantity);
        if (stockUpdate.changes === 0) {
          throw new AppError(`Insufficient stock for "${item.productName}".`, 409);
        }
      }

      const createdOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<
        string,
        unknown
      >;
      const createdItems = db
        .prepare('SELECT * FROM order_items WHERE order_id = ?')
        .all(orderId);

      return { ...createdOrder, items: createdItems };
    });

    const order = placeOrderTransaction();

    res.status(201).json({
      message: 'Order placed successfully.',
      order,
    });
  } catch (err) {
    next(err);
  }
}

export function getUserOrders(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const orders = db
      .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC, id DESC')
      .all(req.user.id) as Array<Record<string, unknown> & { id: number }>;

    const getItemsStmt = db.prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC');

    const enrichedOrders = orders.map((order) => ({
      ...order,
      items: getItemsStmt.all(order.id),
    }));

    res.status(200).json({ orders: enrichedOrders });
  } catch (err) {
    next(err);
  }
}

export function getOrderByNumber(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const orderNumber = sanitizeString(req.params.orderNumber);
    const order = db
      .prepare('SELECT * FROM orders WHERE order_number = ? AND user_id = ?')
      .get(orderNumber, req.user.id) as (Record<string, unknown> & { id: number }) | undefined;

    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
    res.status(200).json({ order: { ...order, items } });
  } catch (err) {
    next(err);
  }
}
