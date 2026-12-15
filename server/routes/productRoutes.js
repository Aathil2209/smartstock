import express from 'express';
import { requireAdmin } from '../roles.js';
import Product from '../models/Product.js';

const router = express.Router();
router.get('/', async (req, res) => {
  try {
    const query = Product.find({ owner: req.storeId }).sort({ createdAt: -1 });
    if (!req.isAdmin) query.select('-purchasePrice'); // customers never see cost
    res.json(await query);
  }
  catch (error) { res.status(500).json({ message: error.message }); }
});
router.post('/', requireAdmin, async (req, res) => {
  try { res.status(201).json(await Product.create({ ...req.body, owner: req.user.id })); }
  catch (error) { res.status(400).json({ message: error.message }); }
});
router.put('/:id', requireAdmin, async (req, res) => {
  try {
    const { owner, _id, __v, ...updates } = req.body;
    const product = await Product.findOneAndUpdate({ _id: req.params.id, owner: req.user.id }, updates, { returnDocument: 'after', runValidators: true });
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (error) { res.status(400).json({ message: error.message }); }
});
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const product = await Product.findOneAndDelete({ _id: req.params.id, owner: req.user.id });
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json({ message: 'Product deleted successfully' });
  } catch (error) { res.status(500).json({ message: error.message }); }
});
export default router;
