
import mongoose from 'mongoose';
import express from 'express';
import Sale from '../models/Sale.js';
import { requireAdmin } from '../roles.js';
import Product from '../models/Product.js';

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
            { new: true }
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

// CREATE one order with many products (all succeed or none)
router.post('/bulk', async (req, res) => {
    const { items, customerName, paymentMethod } = req.body;
    const payment = req.isAdmin ? 'Cash' : paymentMethod === 'UPI' ? 'UPI' : 'COD';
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
                { new: true }
            );
            if (!product) throw new Error('Not enough stock for an item in the cart. Refresh and try again.');
            taken.push([productId, quantity]);
            rows.push({
                owner: req.storeId, orderId, paymentMethod: payment, buyer: req.user.id, product: product._id, productName: product.name,
                quantity, sellingPrice: product.sellingPrice, total: product.sellingPrice * quantity,
                customerName: req.isAdmin ? customerName || 'Walk-in Customer' : req.user.name
            });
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
