import { useCallback, useEffect, useMemo, useState } from "react";
import { Boxes, Plus, RefreshCw, Trash2, Warehouse as WarehouseIcon } from "lucide-react";
import { inventoryApi } from "../api/inventoryApi";
import { Alert } from "../../../components/common/Alert";
import { Badge } from "../../../components/common/Badge";
import { Button } from "../../../components/common/Button";
import { ConfirmDialog } from "../../../components/common/ConfirmDialog";
import { Input } from "../../../components/common/Input";
import { Modal } from "../../../components/common/Modal";
import { Skeleton } from "../../../components/common/Skeleton";
import { useAuthStore } from "../../../stores/authStore";
import { formatCurrency, formatDate } from "../../../utils/formatters";

const payload = (response) => response?.data ?? response;
const rows = (response, key) => {
  const data = payload(response);
  return Array.isArray(data) ? data : data?.[key] || [];
};
const idOf = (item) => item?._id || item?.id;
const tabs = [
  ["products", "Products"],
  ["stocks", "Stock levels"],
  ["warehouses", "Warehouses"],
  ["suppliers", "Suppliers"],
  ["categories", "Categories"],
  ["movements", "Movements"],
  ["purchaseOrders", "Purchase orders"],
];
const emptyItem = () => ({ productId: "", quantity: "1", unitCost: "" });

export function InventoryPage() {
  const role = useAuthStore((state) => state.user?.role?.toLowerCase());
  const canManage = ["company_owner", "hr_manager"].includes(role);
  const [activeTab, setActiveTab] = useState("products");
  const [data, setData] = useState({
    products: [], stocks: [], warehouses: [], suppliers: [], categories: [], movements: [], purchaseOrders: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formType, setFormType] = useState("products");
  const [form, setForm] = useState({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderItems, setOrderItems] = useState([]);
  const [attachments, setAttachments] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadInventory = useCallback(async () => {
    setIsLoading(true);
    setError("");
    const requests = await Promise.allSettled([
      inventoryApi.products.getAll(),
      inventoryApi.stocks.getAll(),
      inventoryApi.warehouses.getAll(),
      inventoryApi.suppliers.getAll(),
      inventoryApi.categories.getAll(),
      inventoryApi.movements.getAll(),
      inventoryApi.purchaseOrders.getAll(),
    ]);
    const next = {};
    const failures = [];
    requests.forEach((result, index) => {
      const [key, apiKey] = [
        ["products", "products"],
        ["stocks", "stocks"],
        ["warehouses", "warehouses"],
        ["suppliers", "suppliers"],
        ["categories", "categories"],
        ["movements", "stockMovements"],
        ["purchaseOrders", "purchaseOrders"],
      ][index];
      if (result.status === "fulfilled") next[key] = rows(result.value, apiKey);
      else {
        next[key] = [];
        failures.push(`${tabs.find(([tab]) => tab === key)?.[1] || key}: ${result.reason?.message || "request failed"}`);
      }
    });
    setData(next);
    if (failures.length) setError(`Some inventory data could not be loaded. ${failures.join(" · ")}`);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const totals = useMemo(() => ({
    products: data.products.length,
    warehouses: data.warehouses.length,
    lowStock: data.stocks.filter((stock) => {
      const product = data.products.find((item) => idOf(item) === String(stock.productId?._id || stock.productId));
      return Number(stock.quantity) <= (Number(product?.lowStockAlert) || 0);
    }).length,
    pendingOrders: data.purchaseOrders.filter((order) => ["draft", "pending", "approved"].includes(order.status)).length,
  }), [data]);

  const openCreate = (type) => {
    setError("");
    setNotice("");
    setFormType(type);
    if (type === "categories") setForm({ name: "", description: "" });
    if (type === "warehouses") setForm({ name: "", code: "", address: "" });
    if (type === "suppliers") setForm({ name: "", email: "", phone: "", company: "", address: "", contactPerson: "" });
    if (type === "products") setForm({ name: "", description: "", sku: "", categoryId: "", warehouseId: "", supplierId: "", unitPrice: "", costPrice: "", lowStockAlert: "0", unit: "unit" });
    if (type === "stocks") setForm({ productId: "", warehouseId: "", quantity: "0", reservedQuantity: "0" });
    if (type === "movements") setForm({ productId: "", warehouseId: "", type: "purchase", quantity: "", referenceType: "manual", notes: "" });
    if (type === "purchaseOrders") setForm({
      supplierId: "", warehouseId: "", orderNumber: `PO-${Date.now()}`, expectedDate: "",
      tax: "0", discount: "0", notes: "", items: [emptyItem()],
    });
    setIsFormOpen(true);
  };

  const createResource = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setIsSaving(true);
    try {
      if (formType === "products") {
        await inventoryApi.products.create({
          ...form,
          unitPrice: Number(form.unitPrice),
          costPrice: Number(form.costPrice),
          lowStockAlert: Number(form.lowStockAlert || 0),
          quantity: 0,
        });
      } else if (formType === "stocks") {
        await inventoryApi.stocks.create({
          ...form,
          quantity: Number(form.quantity),
          reservedQuantity: Number(form.reservedQuantity || 0),
        });
      } else if (formType === "movements") {
        await inventoryApi.movements.create({ ...form, quantity: Number(form.quantity) });
      } else if (formType === "purchaseOrders") {
        const items = form.items.filter((item) => item.productId).map((item) => ({
          productId: item.productId,
          quantity: Number(item.quantity),
          unitCost: Number(item.unitCost),
        }));
        const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unitCost, 0);
        await inventoryApi.purchaseOrders.create({
          ...form,
          items,
          tax: Number(form.tax || 0),
          discount: Number(form.discount || 0),
          subtotal,
          total: subtotal + Number(form.tax || 0) - Number(form.discount || 0),
        });
      } else {
        await inventoryApi[formType].create(form);
      }
      setIsFormOpen(false);
      setNotice(`${tabs.find(([key]) => key === formType)?.[1]?.replace(/s$/, "") || "Record"} created.`);
      await loadInventory();
    } catch (requestError) {
      setError(requestError.message || "Could not create this inventory record.");
    } finally {
      setIsSaving(false);
    }
  };

  const openOrder = async (order) => {
    setSelectedOrder(order);
    setError("");
    try {
      const [itemsResponse, attachmentsResponse] = await Promise.all([
        inventoryApi.getPurchaseOrderItems(idOf(order)),
        inventoryApi.getPurchaseOrderAttachments(idOf(order)),
      ]);
      setOrderItems(rows(itemsResponse, "items"));
      const attachmentData = payload(attachmentsResponse);
      setAttachments(Array.isArray(attachmentData) ? attachmentData : attachmentData?.attachments || []);
    } catch (requestError) {
      setError(requestError.message || "Could not load purchase order details.");
      setOrderItems([]);
      setAttachments([]);
    }
  };

  const changeOrderStatus = async (order, status) => {
    setError("");
    setNotice("");
    try {
      await inventoryApi.updatePurchaseOrderStatus(idOf(order), status);
      setNotice("Purchase order status updated.");
      await loadInventory();
      setSelectedOrder((current) => current ? { ...current, status } : current);
    } catch (requestError) {
      setError(requestError.message || "Could not update purchase order status.");
    }
  };

  const uploadAttachment = async (event) => {
    event.preventDefault();
    if (!selectedOrder || !selectedFile) return;
    setIsSaving(true);
    setError("");
    try {
      const body = new FormData();
      body.append("attachment", selectedFile);
      await inventoryApi.uploadPurchaseOrderAttachment(idOf(selectedOrder), body);
      await openOrder(selectedOrder);
      setSelectedFile(null);
      setNotice("Attachment uploaded.");
    } catch (requestError) {
      setError(requestError.message || "Could not upload the attachment.");
    } finally {
      setIsSaving(false);
    }
  };

  const addOrderItem = () => setForm((current) => ({ ...current, items: [...current.items, emptyItem()] }));
  const updateOrderItem = (index, key, value) => setForm((current) => ({
    ...current,
    items: current.items.map((item, itemIndex) => itemIndex === index ? { ...item, [key]: value } : item),
  }));

  const deleteRecord = async () => {
    if (!deleteTarget) return;
    setIsSaving(true);
    setError("");
    try {
      const apiMap = {
        products: inventoryApi.products,
        stocks: inventoryApi.stocks,
        warehouses: inventoryApi.warehouses,
        suppliers: inventoryApi.suppliers,
        categories: inventoryApi.categories,
        movements: inventoryApi.movements,
        purchaseOrders: inventoryApi.purchaseOrders,
      };
      const api = apiMap[deleteTarget.tab];
      if (!api?.remove) throw new Error("Delete is not available for this record type.");
      await api.remove(deleteTarget.id);
      setNotice("Record deleted.");
      setDeleteTarget(null);
      await loadInventory();
    } catch (requestError) {
      setError(requestError.message || "Could not delete record.");
    } finally {
      setIsSaving(false);
    }
  };

  const activeRows = data[activeTab] || [];
  const canCreate = canManage && tabs.some(([key]) => key === activeTab);

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-3 border-b border-slate-200">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-slate-900">Inventory</h1>
          <p className="mt-0.5 text-xs text-slate-500">Products, stock, warehouses, and orders.</p>
        </div>
        <div className="flex gap-2">
          {canCreate && <Button size="sm" onClick={() => openCreate(activeTab)} leftIcon={<Plus className="h-3.5 w-3.5" />}>Add {tabs.find(([key]) => key === activeTab)?.[1]?.replace(/s$/, "")}</Button>}
        </div>
      </header>

      {error && <Alert type="error" message={error} />}
      {notice && <Alert type="success" message={notice} onClose={() => setNotice("")} />}

      <section className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        {[
          ["Products", totals.products],
          ["Warehouses", totals.warehouses],
          ["Low Stock", totals.lowStock],
          ["Open Orders", totals.pendingOrders]
        ].map(([label, value]) => (
          <div key={label} className="surface-card p-3">
            <span className="text-[11px] font-medium text-slate-400 block">{label}</span>
            <span className="text-lg font-semibold text-slate-900 font-mono block mt-1">{value}</span>
          </div>
        ))}
      </section>

      <section className="surface-card overflow-hidden">
        <nav aria-label="Inventory sections" className="flex gap-1 overflow-x-auto border-b border-slate-200 p-2">
          {tabs.map(([key, label]) => <button key={key} type="button" onClick={() => setActiveTab(key)} className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${activeTab === key ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}>{label}</button>)}
        </nav>
        {isLoading ? <div className="space-y-3 p-5"><Skeleton className="h-8 w-full" /><Skeleton className="h-8 w-full" /><Skeleton className="h-8 w-full" /></div> : activeRows.length === 0 ? <div className="p-10 text-center"><Boxes className="mx-auto h-8 w-8 text-slate-400" /><p className="mt-3 text-sm text-slate-600">No {tabs.find(([key]) => key === activeTab)?.[1].toLowerCase()} found.</p></div> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-600"><tr>{getHeaders(activeTab, canManage).map((header) => <th key={header} className="px-4 py-3">{header}</th>)}</tr></thead>
              <tbody className="divide-y divide-slate-100">
                {activeRows.map((record) => <tr key={idOf(record)}>{getCells(activeTab, record, data, { canManage, onOrder: openOrder, onOrderStatus: changeOrderStatus, onDelete: (item) => setDeleteTarget({ tab: activeTab, id: idOf(item), name: item.name || item.orderNumber || item.sku || item.code || "record" }) })}</tr>)}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal isOpen={isFormOpen} onClose={() => setIsFormOpen(false)} title={`Add ${tabs.find(([key]) => key === formType)?.[1]?.replace(/s$/, "") || "record"}`} description="Required fields are validated by the service." size="xl">
        <form onSubmit={createResource} className="space-y-4">
          {formType === "categories" && <><Input label="Name" required value={form.name || ""} onChange={(event) => setForm({ ...form, name: event.target.value })} /><TextArea label="Description" value={form.description || ""} onChange={(value) => setForm({ ...form, description: value })} /></>}
          {formType === "warehouses" && <><Input label="Name" required value={form.name || ""} onChange={(event) => setForm({ ...form, name: event.target.value })} /><Input label="Code" required value={form.code || ""} onChange={(event) => setForm({ ...form, code: event.target.value })} /><Input label="Address" value={form.address || ""} onChange={(event) => setForm({ ...form, address: event.target.value })} /><p className="text-xs text-slate-500">Warehouse manager assignment is not available from the current backend employee lookup.</p></>}
          {formType === "suppliers" && <><Input label="Name" required value={form.name || ""} onChange={(event) => setForm({ ...form, name: event.target.value })} /><Input label="Company" value={form.company || ""} onChange={(event) => setForm({ ...form, company: event.target.value })} /><div className="grid gap-3 sm:grid-cols-2"><Input label="Email" type="email" value={form.email || ""} onChange={(event) => setForm({ ...form, email: event.target.value })} /><Input label="Phone" value={form.phone || ""} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></div><Input label="Contact person" value={form.contactPerson || ""} onChange={(event) => setForm({ ...form, contactPerson: event.target.value })} /><TextArea label="Address" value={form.address || ""} onChange={(value) => setForm({ ...form, address: value })} /></>}
          {formType === "products" && <><Input label="Name" required value={form.name || ""} onChange={(event) => setForm({ ...form, name: event.target.value })} /><TextArea label="Description" value={form.description || ""} onChange={(value) => setForm({ ...form, description: value })} /><div className="grid gap-3 sm:grid-cols-2"><Input label="SKU" required value={form.sku || ""} onChange={(event) => setForm({ ...form, sku: event.target.value })} /><Input label="Unit" required value={form.unit || ""} onChange={(event) => setForm({ ...form, unit: event.target.value })} /></div><ReferenceSelect label="Category" required value={form.categoryId} records={data.categories} onChange={(value) => setForm({ ...form, categoryId: value })} /><ReferenceSelect label="Default warehouse" required value={form.warehouseId} records={data.warehouses} onChange={(value) => setForm({ ...form, warehouseId: value })} /><ReferenceSelect label="Supplier" required value={form.supplierId} records={data.suppliers} onChange={(value) => setForm({ ...form, supplierId: value })} /><div className="grid gap-3 sm:grid-cols-3"><Input label="Unit price" type="number" min="0" step="0.01" required value={form.unitPrice || ""} onChange={(event) => setForm({ ...form, unitPrice: event.target.value })} /><Input label="Cost price" type="number" min="0" step="0.01" required value={form.costPrice || ""} onChange={(event) => setForm({ ...form, costPrice: event.target.value })} /><Input label="Low stock threshold" type="number" min="0" value={form.lowStockAlert || "0"} onChange={(event) => setForm({ ...form, lowStockAlert: event.target.value })} /></div></>}
          {formType === "stocks" && <><ReferenceSelect label="Product" required value={form.productId} records={data.products} onChange={(value) => setForm({ ...form, productId: value })} /><ReferenceSelect label="Warehouse" required value={form.warehouseId} records={data.warehouses} onChange={(value) => setForm({ ...form, warehouseId: value })} /><div className="grid gap-3 sm:grid-cols-2"><Input label="Quantity on hand" type="number" min="0" required value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} /><Input label="Reserved quantity" type="number" min="0" value={form.reservedQuantity} onChange={(event) => setForm({ ...form, reservedQuantity: event.target.value })} /></div></>}
          {formType === "movements" && <><ReferenceSelect label="Product" required value={form.productId} records={data.products} onChange={(value) => setForm({ ...form, productId: value })} /><ReferenceSelect label="Warehouse" required value={form.warehouseId} records={data.warehouses} onChange={(value) => setForm({ ...form, warehouseId: value })} /><div className="grid gap-3 sm:grid-cols-2"><label className="block text-xs font-semibold text-slate-700">Movement type<select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })} className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">{["purchase", "sale", "return", "adjustment", "transfer_in", "transfer_out"].map((type) => <option key={type} value={type}>{type.replace("_", " ")}</option>)}</select></label><Input label="Quantity" type="number" min="0.01" step="0.01" required value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} /></div><TextArea label="Notes" value={form.notes} onChange={(value) => setForm({ ...form, notes: value })} /><p className="text-xs text-amber-800">Transfer in/out are separate backend movements; record both sides carefully. They are not an atomic transfer operation.</p></>}
          {formType === "purchaseOrders" && <><div className="grid gap-3 sm:grid-cols-2"><ReferenceSelect label="Supplier" required value={form.supplierId} records={data.suppliers} onChange={(value) => setForm({ ...form, supplierId: value })} /><ReferenceSelect label="Warehouse" required value={form.warehouseId} records={data.warehouses} onChange={(value) => setForm({ ...form, warehouseId: value })} /></div><div className="grid gap-3 sm:grid-cols-2"><Input label="Order number" required value={form.orderNumber} onChange={(event) => setForm({ ...form, orderNumber: event.target.value })} /><Input label="Expected date" type="date" value={form.expectedDate} onChange={(event) => setForm({ ...form, expectedDate: event.target.value })} /></div><div><div className="mb-2 flex items-center justify-between"><h3 className="text-sm font-semibold">Items</h3><Button size="sm" variant="outline" onClick={addOrderItem}>Add item</Button></div>{form.items?.map((item, index) => <div key={index} className="mb-3 grid gap-2 rounded-md border border-slate-200 p-3 sm:grid-cols-[1fr_100px_140px_auto]"><ReferenceSelect label="Product" required value={item.productId} records={data.products} onChange={(value) => updateOrderItem(index, "productId", value)} /><Input label="Quantity" type="number" min="1" required value={item.quantity} onChange={(event) => updateOrderItem(index, "quantity", event.target.value)} /><Input label="Unit cost" type="number" min="0" step="0.01" required value={item.unitCost} onChange={(event) => updateOrderItem(index, "unitCost", event.target.value)} />{form.items.length > 1 && <Button type="button" size="sm" variant="outline" onClick={() => setForm((current) => ({ ...current, items: current.items.filter((_, itemIndex) => itemIndex !== index) }))}>Remove</Button>}</div>)}</div><div className="grid gap-3 sm:grid-cols-2"><Input label="Tax" type="number" min="0" step="0.01" value={form.tax} onChange={(event) => setForm({ ...form, tax: event.target.value })} /><Input label="Discount" type="number" min="0" step="0.01" value={form.discount} onChange={(event) => setForm({ ...form, discount: event.target.value })} /></div><TextArea label="Notes" value={form.notes} onChange={(value) => setForm({ ...form, notes: value })} /></>}
          <div className="flex justify-end gap-2 pt-2"><Button variant="outline" onClick={() => setIsFormOpen(false)}>Cancel</Button><Button type="submit" isLoading={isSaving}>{formType === "purchaseOrders" ? "Create purchase order" : "Create"}</Button></div>
        </form>
      </Modal>

      <Modal isOpen={Boolean(selectedOrder)} onClose={() => setSelectedOrder(null)} title={selectedOrder ? `Purchase order ${selectedOrder.orderNumber}` : "Purchase order"} description="Order items and secure attachments." size="lg">
        {selectedOrder && <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-semibold">{formatCurrency(selectedOrder.total || 0)}</p><p className="text-xs text-slate-500">Expected {selectedOrder.expectedDate ? formatDate(selectedOrder.expectedDate) : "date not set"}</p></div>{canManage && <select aria-label="Purchase order status" value={selectedOrder.status} onChange={(event) => changeOrderStatus(selectedOrder, event.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs">{["draft", "pending", "approved", "received", "cancelled"].map((status) => <option key={status}>{status}</option>)}</select>}</div>
          <section><h3 className="mb-2 text-sm font-semibold">Order items</h3>{orderItems.length ? <div className="space-y-2">{orderItems.map((item) => <div key={idOf(item)} className="flex justify-between rounded-md bg-slate-50 p-3 text-sm"><span>{item.productId?.name || `Product ${String(item.productId?._id || item.productId).slice(-6)}`} × {item.quantity}</span><span>{formatCurrency(item.total || item.unitCost * item.quantity)}</span></div>)}</div> : <p className="text-sm text-slate-500">No order items are available.</p>}</section>
          <section><h3 className="mb-2 text-sm font-semibold">Attachments</h3>{attachments.map((attachment) => <a key={idOf(attachment)} href={attachment.downloadUrl || attachment.url} target="_blank" rel="noreferrer" className="mb-2 block text-sm text-teal-900 underline">{attachment.originalName || attachment.filename || "Download attachment"}</a>)}{!attachments.length && <p className="text-sm text-slate-500">No attachments uploaded.</p>}{canManage && <form onSubmit={uploadAttachment} className="mt-3 flex flex-wrap items-center gap-2"><input type="file" required accept=".pdf,.png,.jpg,.jpeg" onChange={(event) => setSelectedFile(event.target.files?.[0] || null)} className="min-w-0 flex-1 text-xs" /><Button type="submit" size="sm" isLoading={isSaving} disabled={!selectedFile}>Upload file</Button></form>}</section>
        </div>}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={deleteRecord}
        isLoading={isSaving}
        title="Delete inventory record"
        message={`Delete ${deleteTarget?.name || "this record"}? This cannot be undone.`}
        confirmText="Confirm Delete"
      />
    </div>
  );
}

function TextArea({ label, value, onChange }) {
  return <label className="block text-xs font-semibold text-slate-700">{label}<textarea rows={3} value={value || ""} onChange={(event) => onChange(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal" /></label>;
}

function ReferenceSelect({ label, value, records, onChange, required = false }) {
  return <label className="block text-xs font-semibold text-slate-700">{label}<select required={required} value={value || ""} onChange={(event) => onChange(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"><option value="">Select {label.toLowerCase()}</option>{records.map((record) => <option key={idOf(record)} value={idOf(record)}>{record.name || record.title || record.sku || record.orderNumber || record.code}</option>)}</select></label>;
}

function getHeaders(tab, canManage = false) {
  const headers = {
    products: ["Product", "SKU", "Category", "Default warehouse", "Price", "Status"],
    stocks: ["Product ID", "Warehouse ID", "On hand", "Reserved", "Available"],
    warehouses: ["Warehouse", "Code", "Address", "Status"],
    suppliers: ["Supplier", "Company", "Contact", "Email", "Status"],
    categories: ["Category", "Description", "Status"],
    movements: ["Product ID", "Warehouse ID", "Type", "Quantity", "Date", "Notes"],
    purchaseOrders: ["Order", "Supplier", "Warehouse", "Total", "Status", "Expected", "Details"],
  };
  const base = headers[tab] || [];
  if (!canManage || tab === "purchaseOrders") return base;
  return [...base, "Actions"];
}

function getCells(tab, record, data, actions) {
  const cell = (content) => <td className="px-4 py-3 text-slate-700">{content || "Not available"}</td>;
  const actionCell = actions.canManage ? (
    <td className="px-4 py-3 text-right">
      <Button size="xs" variant="outline" onClick={() => actions.onDelete?.(record)} leftIcon={<Trash2 className="h-3 w-3" />}>
        Delete
      </Button>
    </td>
  ) : null;
  if (tab === "products") return <>
    {cell(<><p className="font-medium text-slate-900">{record.name}</p><p className="text-xs text-slate-500">{record.description || ""}</p></>)}
    {cell(record.sku)}
    {cell(data.categories.find((item) => idOf(item) === String(record.categoryId?._id || record.categoryId))?.name || record.categoryId?.name)}
    {cell(data.warehouses.find((item) => idOf(item) === String(record.warehouseId?._id || record.warehouseId))?.name || record.warehouseId?.name)}
    {cell(formatCurrency(record.unitPrice || 0))}
    {cell(<Badge variant={record.isActive ? "success" : "default"} size="sm">{record.isActive ? "Active" : "Inactive"}</Badge>)}
    {actionCell}
  </>;
  if (tab === "stocks") {
    const productId = String(record.productId?._id || record.productId);
    const warehouseId = String(record.warehouseId?._id || record.warehouseId);
    return <>{cell(data.products.find((product) => idOf(product) === productId)?.name || `Product ${productId.slice(-6)}`)}{cell(data.warehouses.find((warehouse) => idOf(warehouse) === warehouseId)?.name || `Warehouse ${warehouseId.slice(-6)}`)}{cell(record.quantity)}{cell(record.reservedQuantity || 0)}{cell(Math.max(0, Number(record.quantity || 0) - Number(record.reservedQuantity || 0)))}{actionCell}</>;
  }
  if (tab === "warehouses") return <>{cell(<><p className="font-medium text-slate-900">{record.name}</p></>)}{cell(record.code)}{cell(record.address)}{cell(<Badge variant={record.isActive ? "success" : "default"} size="sm">{record.isActive ? "Active" : "Inactive"}</Badge>)}{actionCell}</>;
  if (tab === "suppliers") return <>{cell(<><p className="font-medium text-slate-900">{record.name}</p></>)}{cell(record.company)}{cell(record.contactPerson || record.phone)}{cell(record.email)}{cell(<Badge variant={record.isActive ? "success" : "default"} size="sm">{record.isActive ? "Active" : "Inactive"}</Badge>)}{actionCell}</>;
  if (tab === "categories") return <>{cell(record.name)}{cell(record.description)}{cell(<Badge variant={record.isActive ? "success" : "default"} size="sm">{record.isActive ? "Active" : "Inactive"}</Badge>)}{actionCell}</>;
  if (tab === "movements") {
    const productId = String(record.productId?._id || record.productId);
    const warehouseId = String(record.warehouseId?._id || record.warehouseId);
    return <>{cell(data.products.find((product) => idOf(product) === productId)?.name || `Product ${productId.slice(-6)}`)}{cell(data.warehouses.find((warehouse) => idOf(warehouse) === warehouseId)?.name || `Warehouse ${warehouseId.slice(-6)}`)}{cell(record.type?.replace("_", " "))}{cell(record.quantity)}{cell(record.createdAt ? formatDate(record.createdAt) : "")}{cell(record.notes)}{actionCell}</>;
  }
  if (tab === "purchaseOrders") return <>
    {cell(<><p className="font-medium text-slate-900">{record.orderNumber}</p><p className="text-xs text-slate-500">{record.orderDate ? formatDate(record.orderDate) : ""}</p></>)}
    {cell(data.suppliers.find((supplier) => idOf(supplier) === String(record.supplierId?._id || record.supplierId))?.name || record.supplierId?.name)}
    {cell(data.warehouses.find((warehouse) => idOf(warehouse) === String(record.warehouseId?._id || record.warehouseId))?.name || record.warehouseId?.name)}
    {cell(formatCurrency(record.total || 0))}
    {cell(actions.canManage ? <select aria-label={`Status for ${record.orderNumber}`} value={record.status} onChange={(event) => actions.onOrderStatus(record, event.target.value)} className="rounded border border-slate-300 bg-white px-2 py-1 text-xs">{["draft", "pending", "approved", "received", "cancelled"].map((status) => <option key={status}>{status}</option>)}</select> : <Badge size="sm">{record.status}</Badge>)}
    {cell(record.expectedDate ? formatDate(record.expectedDate) : "")}
    <td className="px-4 py-3"><div className="flex gap-1"><Button size="sm" variant="outline" onClick={() => actions.onOrder(record)}>View</Button>{actions.canManage && <Button size="xs" variant="outline" onClick={() => actions.onDelete?.(record)} leftIcon={<Trash2 className="h-3 w-3" />}>Delete</Button>}</div></td>
  </>;
  return null;
}

