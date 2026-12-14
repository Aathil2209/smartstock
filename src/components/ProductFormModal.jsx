import { useState } from "react";
import Modal from "./Modal.jsx";
import Icon from "./Icon.jsx";
import ProductThumb from "./ProductThumb.jsx";
import { CURRENCY, DEFAULT_MIN_STOCK, getMin, marginPercent } from "../utils/format.js";

const emptyForm = {
  name: "",
  image: "",
  category: "",
  purchasePrice: "",
  sellingPrice: "",
  stock: "",
  minStock: String(DEFAULT_MIN_STOCK),
};

function toForm(product) {
  if (!product) return { ...emptyForm };
  return {
    name: product.name,
    image: product.image || "",
    category: product.category,
    purchasePrice: String(product.purchasePrice),
    sellingPrice: String(product.sellingPrice),
    stock: String(product.stock),
    minStock: String(getMin(product)),
  };
}

// Same validation rules and messages as the original form.
export default function ProductFormModal({ product, categories, onSave, onClose }) {
  const editing = Boolean(product);
  const [form, setForm] = useState(() => toForm(product));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  // Shrinks the photo before saving so the database stays small.
  async function handleImage(event) {
    const file = event.target.files[0];
    if (!file) return;
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 480 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const image = canvas.toDataURL("image/jpeg", 0.82);
      setForm((current) => ({ ...current, image }));
    } catch {
      setError("Could not read that image. Try a JPG or PNG.");
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!form.name.trim() || !form.category.trim()) {
      setError("Please enter product name and category.");
      return;
    }

    if (
      form.purchasePrice === "" ||
      form.sellingPrice === "" ||
      form.stock === "" ||
      Number(form.purchasePrice) < 0 ||
      Number(form.sellingPrice) < 0 ||
      Number(form.stock) < 0
    ) {
      setError("Prices and quantity must be 0 or more.");
      return;
    }

    if (form.minStock === "" || Number(form.minStock) < 0) {
      setError("Minimum stock level must be 0 or more.");
      return;
    }

    const productData = {
      name: form.name.trim(),
      image: form.image,
      category: form.category.trim(),
      purchasePrice: Number(form.purchasePrice),
      sellingPrice: Number(form.sellingPrice),
      stock: Math.floor(Number(form.stock)),
      minStock: Math.floor(Number(form.minStock)),
    };

    try {
      setSaving(true);
      setError("");
      await onSave(productData);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  const previewProduct = {
    name: form.name || "New product",
    category: form.category || "General",
    image: form.image,
  };
  const margin = marginPercent({
    purchasePrice: Number(form.purchasePrice) || 0,
    sellingPrice: Number(form.sellingPrice) || 0,
  });
  const showMargin = Number(form.sellingPrice) > 0 && form.purchasePrice !== "";

  return (
    <Modal
      title={editing ? "Edit product" : "Add product"}
      subtitle={editing ? "Update details, pricing and stock levels." : "Add an item to your catalogue."}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="product-form" className="btn btn--primary" disabled={saving}>
            {saving && <span className="spinner" />}
            {saving ? "Saving..." : editing ? "Save changes" : "Add product"}
          </button>
        </>
      }
    >
      <form id="product-form" onSubmit={handleSubmit} noValidate>
        <div className="form-preview">
          <ProductThumb product={previewProduct} size={52} />
          <div>
            <p className="form-preview__name">{form.name.trim() || "New product"}</p>
            <p className="form-preview__meta">{form.category.trim() || "Category"}</p>
          </div>
          {showMargin && (
            <span className={margin >= 0 ? "pill pill--success" : "pill pill--danger"}>
              {margin.toFixed(0)}% margin
            </span>
          )}
        </div>

        <div className="field">
          <label htmlFor="pf-image">Product photo</label>
          <input id="pf-image" className="input" type="file" accept="image/*" onChange={handleImage} />
          {form.image && (
            <button type="button" className="btn btn--secondary" onClick={() => setForm({ ...form, image: "" })}>
              Remove photo
            </button>
          )}
        </div>

        <div className="field">
          <label htmlFor="pf-name">Product name</label>
          <input
            id="pf-name"
            className="input"
            type="text"
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="e.g. Wireless Mouse"
            data-autofocus
          />
        </div>

        <div className="field">
          <label htmlFor="pf-category">Category</label>
          <input
            id="pf-category"
            className="input"
            type="text"
            name="category"
            list="pf-categories"
            value={form.category}
            onChange={handleChange}
            placeholder="e.g. Accessories"
          />
          <datalist id="pf-categories">
            {categories.map((category) => (
              <option key={category} value={category} />
            ))}
          </datalist>
        </div>

        <div className="form-row">
          <div className="field">
            <label htmlFor="pf-purchase">Purchase price</label>
            <div className="input-affix">
              <span>{CURRENCY}</span>
              <input
                id="pf-purchase"
                className="input"
                type="number"
                name="purchasePrice"
                min="0"
                step="0.01"
                value={form.purchasePrice}
                onChange={handleChange}
                placeholder="0.00"
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="pf-selling">Selling price</label>
            <div className="input-affix">
              <span>{CURRENCY}</span>
              <input
                id="pf-selling"
                className="input"
                type="number"
                name="sellingPrice"
                min="0"
                step="0.01"
                value={form.sellingPrice}
                onChange={handleChange}
                placeholder="0.00"
              />
            </div>
          </div>
        </div>

        <div className="form-row">
          <div className="field">
            <label htmlFor="pf-stock">Quantity in stock</label>
            <input
              id="pf-stock"
              className="input"
              type="number"
              name="stock"
              min="0"
              step="1"
              value={form.stock}
              onChange={handleChange}
              placeholder="0"
            />
          </div>

          <div className="field">
            <label htmlFor="pf-min">Minimum stock level</label>
            <input
              id="pf-min"
              className="input"
              type="number"
              name="minStock"
              min="0"
              step="1"
              value={form.minStock}
              onChange={handleChange}
            />
            <p className="field__hint">You'll get an alert at or below this level.</p>
          </div>
        </div>

        {error && (
          <p className="form-error" role="alert">
            <Icon name="alert" size={16} />
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}
