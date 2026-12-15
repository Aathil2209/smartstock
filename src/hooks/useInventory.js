import { useCallback, useEffect, useState } from "react";
import * as service from "../services/inventoryService.js";
import { dateToString } from "../utils/format.js";

// MongoDB documents -> shapes the UI uses (same mapping as the original app,
// but dates are taken in local time so "Today" filters match what people see).
function formatProduct(product) {
  return { ...product, id: product._id };
}

function formatSale(sale) {
  return {
    id: sale._id,
    orderId: sale.orderId || sale._id,
    customer: sale.customerName,
    payment: sale.paymentMethod || "Cash",
    productId: sale.product,
    productName: sale.productName,
    quantity: sale.quantity,
    price: sale.sellingPrice,
    total: sale.total,
    createdAt: sale.createdAt,
    date: dateToString(new Date(sale.createdAt)),
  };
}

export default function useInventory() {
  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [productsError, setProductsError] = useState("");
  const [salesError, setSalesError] = useState("");
  const [lastSynced, setLastSynced] = useState(null);

  const applyResults = useCallback(([productsResult, salesResult]) => {
    if (productsResult.status === "fulfilled") {
      setProducts(productsResult.value.map(formatProduct));
      setProductsError("");
    } else {
      setProductsError(productsResult.reason.message);
    }

    if (salesResult.status === "fulfilled") {
      setSales(salesResult.value.map(formatSale));
      setSalesError("");
    } else {
      setSalesError(salesResult.reason.message);
    }

    if (productsResult.status === "fulfilled" && salesResult.status === "fulfilled") {
      setLastSynced(new Date());
    }
  }, []);

  const load = useCallback(
    () => Promise.allSettled([service.getProducts(), service.getSales()]).then(applyResults),
    [applyResults],
  );

  // Initial load
  useEffect(() => {
    let active = true;

    Promise.allSettled([service.getProducts(), service.getSales()]).then((results) => {
      if (!active) return;
      applyResults(results);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [applyResults]);

  // Manual refresh (top bar / retry buttons)
  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  // ---- Product actions ----
  const addProduct = useCallback(async (productData) => {
    const data = await service.createProduct(productData);
    setProducts((previous) => [formatProduct(data), ...previous]);
  }, []);

  const updateProduct = useCallback(async (id, productData) => {
    const data = await service.updateProduct(id, productData);
    setProducts((previous) =>
      previous.map((p) => (String(p.id) === String(id) ? formatProduct(data) : p)),
    );
  }, []);

  const deleteProduct = useCallback(async (id) => {
    await service.deleteProduct(id);
    setProducts((previous) => previous.filter((p) => String(p.id) !== String(id)));
  }, []);

  // ---- Sales ----
  // The server reduces stock; we reload both lists so everything stays in sync.
  const createSale = useCallback(
    async (saleData) => {
      await service.createSale(saleData);
      await load();
    },
    [load],
  );

  const createOrder = useCallback(
    async (order) => {
      const rows = await service.createOrder(order);
      await load();
      return rows;
    },
    [load],
  );

  return {
    products,
    sales,
    loading,
    refreshing,
    productsError,
    salesError,
    lastSynced,
    refresh,
    addProduct,
    updateProduct,
    deleteProduct,
    createSale,
    createOrder,
  };
}
