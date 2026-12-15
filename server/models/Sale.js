import mongoose from 'mongoose';

const saleSchema = new mongoose.Schema({
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
        required: true
    },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    paymentMethod: { type: String, enum: ['Cash', 'COD', 'UPI'], default: 'Cash' },
    orderId: { type: String, index: true },
    productName: {
        type: String,
        required: true
    },
    quantity: {
        type: Number,
        required: true,
        min: 1
    },
    sellingPrice: {
        type: Number,
        required: true
    },
    total: {
        type: Number,
        required: true
    },
    customerName: {
        type: String,
        default: 'Walk-in Customer'
    },
    customerPhone: { type: String, default: '' },
    address: { type: String, default: '' },
    pincode: { type: String, default: '' },
    discountCode: { type: String, default: '' },
    discountAmount: { type: Number, default: 0 }
}, { timestamps: true });

const Sale = mongoose.model('Sale', saleSchema);

export default Sale;