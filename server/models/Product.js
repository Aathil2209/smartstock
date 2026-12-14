import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    name: {
        type: String,
        required: true
    },
    category: {
        type: String,
        required: true
    },
    purchasePrice: {
        type: Number,
        required: true
    },
    sellingPrice: {
        type: Number,
        required: true
    },
    image: {
        type: String,
        default: '',
        match: /^($|data:image\/)/
    },
    stock: {
        type: Number,
        default: 0
    },
    minStock: {
        type: Number,
        default: 10
    }
}, { timestamps: true });

const Product = mongoose.model('Product', productSchema);

export default Product;