"use client";

import { useEffect, useState } from "react";

export default function Home() {
  const [productos, setProductos] = useState<any[]>([]);
  const [ventas, setVentas] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const [editingProducto, setEditingProducto] = useState<any | null>(null);

  const [notification, setNotification] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [form, setForm] = useState({
    nombre: "",
    precio: "",
    stock: ""
  });

  // =========================
  // INDICADORES
  // =========================
  const productosActivos = productos.filter((p) => p.activo !== false);

  const totalProductos = productosActivos.length;

  const totalStock = productosActivos.reduce(
    (acc, p) => acc + Number(p.stock),
    0
  );

  const totalInventario = productosActivos.reduce(
    (acc, p) => acc + Number(p.stock) * Number(p.precio),
    0
  );

  const totalVentas = ventas.length;

  // =========================
  // FETCH PRODUCTOS
  // =========================
  const fetchProductos = async () => {
    try {
      const res = await fetch("http://192.168.1.49:3000/productos");
      const data = await res.json();

      if (!data.success) throw new Error(data.message);

      setProductos(data.data);
    } catch (error: any) {
      setNotification({
        type: "error",
        message: error.message || "Error al cargar productos"
      });
    }
  };

  // =========================
  // FETCH VENTAS
  // =========================
  const fetchVentas = async () => {
    try {
      const res = await fetch("http://192.168.1.49:3000/ventas");
      const data = await res.json();

      if (!data.success) throw new Error(data.message);

      setVentas(data.data);
    } catch (error: any) {
      setNotification({
        type: "error",
        message: error.message || "Error al cargar ventas"
      });
    }
  };

  // =========================
  // VENDER
  // =========================
  const vender = async (id: number) => {
    const confirmar = confirm("¿Confirmar venta?");
    if (!confirmar) return;

    setLoading(true);

    try {
      const res = await fetch("http://192.168.1.49:3000/ventas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ producto_id: id, cantidad: 1 })
      });

      const data = await res.json();

      if (!data.success) throw new Error(data.message);

      setNotification({
        type: "success",
        message: "Venta registrada"
      });

      await fetchProductos();
      await fetchVentas();
    } catch (error: any) {
      setNotification({
        type: "error",
        message: error.message
      });
    } finally {
      setLoading(false);
    }
  };

  // =========================
  // CREAR / EDITAR
  // =========================
  const crearProducto = async (e: any) => {
    e.preventDefault();

    try {
      const isEditing = !!editingProducto;

      const url = isEditing
        ? `http://192.168.1.49:3000/productos/${editingProducto.id}`
        : "http://192.168.1.49:3000/productos";

      const method = isEditing ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: form.nombre,
          precio: Number(form.precio),
          stock: Number(form.stock)
        })
      });

      const data = await res.json();

      if (!data.success) throw new Error(data.message);

      setNotification({
        type: "success",
        message: isEditing
          ? "Producto actualizado"
          : "Producto creado"
      });

      setForm({ nombre: "", precio: "", stock: "" });
      setEditingProducto(null);

      fetchProductos();
    } catch (error: any) {
      setNotification({
        type: "error",
        message: error.message
      });
    }
  };

  // =========================
  // EDITAR
  // =========================
  const handleEdit = (p: any) => {
    setEditingProducto(p);

    setForm({
      nombre: p.nombre ?? "",
      precio: String(p.precio ?? ""),
      stock: String(p.stock ?? "")
    });
  };

  // =========================
  // CANCELAR
  // =========================
  const cancelEdit = () => {
    setEditingProducto(null);
    setForm({ nombre: "", precio: "", stock: "" });
  };

  // =========================
// SOFT DELETE (CORRECTO)
// =========================
const eliminarProducto = async (id: number) => {
  const confirmar = confirm("¿Deseas desactivar este producto?");
  if (!confirmar) return;

  try {
    const res = await fetch(
      `http://192.168.1.49:3000/productos/${id}/desactivar`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" }
      }
    );

    const data = await res.json();

    if (!data.success) {
      throw new Error(data.message);
    }

    setNotification({
      type: "success",
      message: "Producto desactivado correctamente"
    });

    fetchProductos();
  } catch (error: any) {
    setNotification({
      type: "error",
      message: error.message || "Error al eliminar producto"
    });
  }
};
  // =========================
  // EFFECTS
  // =========================
  useEffect(() => {
    fetchProductos();
    fetchVentas();
  }, []);

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  // =========================
  // UI
  // =========================
  return (
    <div className="min-h-screen bg-gray-100 p-6">

      <h1 className="text-3xl font-bold mb-6">
        Sistema de Inventario
      </h1>

      {/* DASHBOARD */}
      <div className="grid md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-4 rounded">Productos: {totalProductos}</div>
        <div className="bg-white p-4 rounded">Stock: {totalStock}</div>
        <div className="bg-white p-4 rounded">Inventario: ${totalInventario}</div>
        <div className="bg-white p-4 rounded">Ventas: {totalVentas}</div>
      </div>

      {/* NOTIFICACIÓN */}
      {notification && (
        <div className={`mb-4 p-3 rounded text-white ${
          notification.type === "success"
            ? "bg-green-600"
            : "bg-red-600"
        }`}>
          {notification.message}
        </div>
      )}

      {/* FORM */}
      <form
        onSubmit={crearProducto}
        className="bg-white p-4 rounded mb-6 grid md:grid-cols-4 gap-4"
      >
        <input
          placeholder="Nombre"
          value={form.nombre}
          onChange={(e) =>
            setForm({ ...form, nombre: e.target.value })
          }
          className="border p-2"
        />

        <input
          placeholder="Precio"
          type="number"
          value={form.precio}
          onChange={(e) =>
            setForm({ ...form, precio: e.target.value })
          }
          className="border p-2"
        />

        <input
          placeholder="Stock"
          type="number"
          value={form.stock}
          onChange={(e) =>
            setForm({ ...form, stock: e.target.value })
          }
          className="border p-2"
        />

        {/* ✅ FIX CRÍTICO AQUÍ */}
        <button
          type="submit"
          className="bg-green-600 text-white px-4 rounded"
        >
          {editingProducto ? "Actualizar" : "Crear"}
        </button>

        {editingProducto && (
          <button
            type="button"
            onClick={cancelEdit}
            className="bg-gray-500 text-white px-4 rounded"
          >
            Cancelar
          </button>
        )}
      </form>

      {/* PRODUCTOS */}
      <div className="grid md:grid-cols-3 gap-6">
        {productosActivos.map((p: any) => (
          <div key={p.id} className="bg-white p-4 rounded shadow">

            <h2 className="font-bold">{p.nombre}</h2>
            <p>${p.precio}</p>
            <p>Stock: {p.stock}</p>

            <button
              type="button"
              onClick={() => vender(p.id)}
              className="bg-blue-600 text-white w-full mt-2"
            >
              Vender
            </button>

            <button
              type="button"
              onClick={() => handleEdit(p)}
              className="bg-yellow-500 text-white w-full mt-2"
            >
              Editar
            </button>

            <button
              type="button"
              onClick={() => eliminarProducto(p.id)}
              className="bg-red-600 text-white w-full mt-2"
            >
              Eliminar
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}