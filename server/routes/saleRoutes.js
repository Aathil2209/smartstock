
import mongoose from 'mongoose';
import express from 'express';
import Sale from '../models/Sale.js';
import { requireAdmin } from '../roles.js';
import Product from '../models/Product.js';
import { applyDiscount, splitDiscount, validateDetails } from '../orderRules.js';

const router = express.Router();

// GET all sales
router.get('/', async (req, res) => {
    try {
        const sales = await Sale.find(req.isAdmin ? { owner: req.storeId } : { owner: req.storeId, buyer: req.user.id }).sort({ createdAt: -1 });
        res.json(sales);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// CREATE new sale
router.post('/', requireAdmin, async (req, res) => {
    try {
        const { productId, quantity, customerName } = req.body;

        if (!productId || !Number.isInteger(Number(quantity)) || Number(quantity) < 1) {
            return res.status(400).json({
                message: 'Valid product and quantity are required'
            });
        }

        // Find product
        const product = await Product.findOne({ _id: productId, owner: req.user.id });

        if (!product) {
            return res.status(404).json({
                message: 'Product not found'
            });
        }

        // Check stock
        if (product.stock < Number(quantity)) {
            return res.status(400).json({
                message: 'Insufficient stock'
            });
        }

        // Reduce stock safely
        const updatedProduct = await Product.findOneAndUpdate(
            {
                _id: productId,
                owner: req.user.id,
                stock: { $gte: Number(quantity) }
            },
            {
                $inc: { stock: -Number(quantity) }
            },
            { returnDocument: 'after' }
        );

        if (!updatedProduct) {
            return res.status(400).json({
                message: 'Stock changed. Please try again.'
            });
        }

        // Calculate total using database selling price
        const total = product.sellingPrice * Number(quantity);

        try {
            const sale = await Sale.create({
                owner: req.user.id,
                product: product._id,
                productName: product.name,
                quantity: Number(quantity),
                sellingPrice: product.sellingPrice,
                total,
                customerName: customerName || 'Walk-in Customer'
            });

            res.status(201).json(sale);
        } catch (error) {
            // Restore stock if sale saving fails
            await Product.findOneAndUpdate({ _id: productId, owner: req.user.id }, {
                $inc: { stock: Number(quantity) }
            });

            throw error;
        }

    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// PRICE QUOTE for a cart (+ optional discount code). Prices always come from the database.
router.post('/quote', async (req, res) => {
    try {
        const wanted = new Map();
        for (const { productId, quantity } of Array.isArray(req.body?.items) ? req.body.items : []) {
            const qty = Number(quantity);
            if (!mongoose.isValidObjectId(productId) || !Number.isInteger(qty) || qty < 1) {
                return res.status(400).json({ message: 'Valid product and quantity are required' });
            }
            wanted.set(String(productId), (wanted.get(String(productId)) || 0) + qty);
        }
        if (!wanted.size) return res.status(400).json({ message: 'Cart is empty' });
        const products = await Product.find({ _id: { $in: [...wanted.keys()] }, owner: req.storeId }).select('sellingPrice');
        if (products.length !== wanted.size) return res.status(400).json({ message: 'An item in your cart is no longer available.' });
        const subtotal = products.reduce((n, p) => n + p.sellingPrice * wanted.get(String(p._id)), 0);
        const { code, amount, label } = applyDiscount(subtotal, req.body?.discountCode);
        res.json({ subtotal, discount: amount, total: subtotal - amount, code, label });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// CREATE one order with many products (all succeed or none)
router.post('/bulk', async (req, res) => {
    const { items, customerName, paymentMethod } = req.body;
    const payment = req.isAdmin ? 'Cash' : paymentMethod === 'UPI' ? 'UPI' : 'COD';
    let delivery = { name: '', phone: '', address: '', pincode: '' };
    if (!req.isAdmin) {
        const checked = validateDetails(req.body?.delivery);
        if (checked.error) return res.status(400).json({ message: checked.error });
        delivery = checked.clean;
    }
    const wanted = new Map();
    for (const { productId, quantity } of Array.isArray(items) ? items : []) {
        const qty = Number(quantity);
        if (!productId || !Number.isInteger(qty) || qty < 1) {
            return res.status(400).json({ message: 'Valid product and quantity are required' });
        }
        wanted.set(String(productId), (wanted.get(String(productId)) || 0) + qty);
    }
    if (!wanted.size) return res.status(400).json({ message: 'Cart is empty' });

    const orderId = new mongoose.Types.ObjectId().toString();
    const taken = [];
    try {
        const rows = [];
        for (const [productId, quantity] of wanted) {
            const product = await Product.findOneAndUpdate(
                { _id: productId, owner: req.storeId, stock: { $gte: quantity } },
                { $inc: { stock: -quantity } },
                { returnDocument: 'after' }
            );
            if (!product) throw new Error('Not enough stock for an item in the cart. Refresh and try again.');
            taken.push([productId, quantity]);
            rows.push({
                owner: req.storeId, orderId, paymentMethod: payment, buyer: req.user.id, product: product._id, productName: product.name,
                quantity, sellingPrice: product.sellingPrice, total: product.sellingPrice * quantity,
                customerName: req.isAdmin ? customerName || 'Walk-in Customer' : delivery.name,
                customerPhone: delivery.phone, address: delivery.address, pincode: delivery.pincode
            });
        }
        // Discount is applied once to the whole order, then spread across its lines.
        const subtotal = rows.reduce((n, r) => n + r.total, 0);
        const { code, amount } = applyDiscount(subtotal, req.body?.discountCode);
        if (amount > 0) {
            const shares = splitDiscount(rows.map((r) => r.total), amount);
            rows.forEach((r, i) => { r.discountCode = code; r.discountAmount = shares[i]; r.total = Math.round((r.total - shares[i]) * 100) / 100; });
        }
        res.status(201).json(await Sale.insertMany(rows));
    } catch (error) {
        await Sale.deleteMany({ orderId, owner: req.storeId });
        for (const [productId, quantity] of taken) {
            await Product.updateOne({ _id: productId, owner: req.storeId }, { $inc: { stock: quantity } });
        }
        res.status(400).json({ message: error.message });
    }
});

export default router;
