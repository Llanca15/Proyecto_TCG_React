import { useState } from 'react';
import { Alert, Button, Table } from 'react-bootstrap';
import { formatearPrecio } from '../data/productos.js';
import { mensajeErrorApi } from '../services/api.js';
import './Admin.css';

const formularioVacio = {
  nombre: '',
  descripcion: '',
  precio: '',
  descuento: '',
  stock: '',
  categoria: '',
  imagen: '',
};

const AdminPanel = ({
  productos,
  onAgregarProducto,
  onActualizarProducto,
  onEliminarProducto,
  onReordenarProductos,
}) => {
  const [formulario, setFormulario] = useState(formularioVacio);
  const [errores, setErrores] = useState({});
  const [productoEditando, setProductoEditando] = useState(null);
  const [mensaje, setMensaje] = useState('');
  const [tipoMensaje, setTipoMensaje] = useState('success');
  const [mensajeOrden, setMensajeOrden] = useState('');
  const [productoArrastrado, setProductoArrastrado] = useState(null);

  function cambiarCampo(event) {
    const { name, value } = event.target;
    setFormulario((actual) => ({ ...actual, [name]: value }));
    setErrores((actual) => ({ ...actual, [name]: '' }));
  }

  function validarFormulario() {
    const nuevosErrores = {};
    if (!formulario.nombre.trim()) {
      nuevosErrores.nombre = 'El nombre del producto es obligatorio.';
    }
    if (!formulario.descripcion.trim()) {
      nuevosErrores.descripcion = 'La descripción es obligatoria.';
    }
    const precio = Number(formulario.precio);
    if (!formulario.precio || !Number.isFinite(precio) || precio < 1) {
      nuevosErrores.precio = 'Ingresa un precio válido mayor o igual a 1 CLP.';
    }
    const descuento = formulario.descuento === '' ? 0 : Number(formulario.descuento);
    if (!Number.isFinite(descuento) || descuento < 0 || descuento > 100) {
      nuevosErrores.descuento = 'El descuento debe estar entre 0 y 100%.';
    }
    const stock = Number(formulario.stock);
    if (formulario.stock === '' || !Number.isInteger(stock) || stock < 0) {
      nuevosErrores.stock = 'El stock debe ser un número entero mayor o igual a 0.';
    }
    if (!formulario.categoria.trim()) {
      nuevosErrores.categoria = 'La categoría es obligatoria.';
    }
    if (!formulario.imagen.trim()) {
      nuevosErrores.imagen = 'La ruta o URL de la imagen es obligatoria.';
    }

    setErrores(nuevosErrores);
    return Object.keys(nuevosErrores).length === 0;
  }

  async function guardarProducto(event) {
    event.preventDefault();
    if (!validarFormulario()) return;

    const producto = {
      nombre: formulario.nombre.trim(),
      descripcion: formulario.descripcion.trim(),
      precio: Number(formulario.precio),
      descuento: Number(formulario.descuento) || 0,
      stock: Number(formulario.stock),
      categoria: formulario.categoria.trim(),
      imagen: formulario.imagen.trim(),
    };

    try {
      if (productoEditando === null) {
        await onAgregarProducto(producto);
        setTipoMensaje('success');
        setMensaje('Producto agregado correctamente.');
      } else {
        await onActualizarProducto({ ...producto, id: productoEditando });
        setTipoMensaje('success');
        setMensaje('Producto actualizado correctamente.');
      }
      cancelarEdicion();
    } catch (error) {
      setTipoMensaje('danger');
      setMensaje(
        mensajeErrorApi(
          error,
          productoEditando === null
            ? 'No se pudo agregar el producto.'
            : 'No se pudo actualizar el producto.'
        )
      );
    }
  }

  function editarProducto(producto) {
    setProductoEditando(producto.id);
    setErrores({});
    setFormulario({
      nombre: producto.nombre,
      descripcion: producto.descripcion || '',
      precio: String(producto.precio),
      descuento: String(producto.descuento || ''),
      stock: String(producto.stock),
      categoria: producto.categoria || '',
      imagen: producto.imagen,
    });
    setMensaje('');
    document.getElementById('formProducto')?.scrollIntoView?.({
      behavior: 'smooth',
      block: 'start',
    });
  }

  function cancelarEdicion() {
    setProductoEditando(null);
    setFormulario(formularioVacio);
    setErrores({});
  }

  async function eliminar(producto) {
    try {
      await onEliminarProducto(producto.id);
      if (productoEditando === producto.id) cancelarEdicion();
      setTipoMensaje('success');
      setMensaje(`Se eliminó "${producto.nombre}".`);
    } catch (error) {
      setTipoMensaje('danger');
      setMensaje(
        mensajeErrorApi(error, `No se pudo eliminar "${producto.nombre}".`)
      );
    }
  }

  async function soltarProducto(event, productoDestino) {
    event.preventDefault();
    if (productoArrastrado === null || productoArrastrado === productoDestino.id) {
      return;
    }

    const indiceOrigen = productos.findIndex(
      (producto) => producto.id === productoArrastrado
    );
    const indiceDestino = productos.findIndex(
      (producto) => producto.id === productoDestino.id
    );
    if (indiceOrigen === -1 || indiceDestino === -1) return;

    const productosReordenados = [...productos];
    const [productoMovido] = productosReordenados.splice(indiceOrigen, 1);
    productosReordenados.splice(indiceDestino, 0, productoMovido);
    try {
      await onReordenarProductos(productosReordenados);
      setMensajeOrden(`"${productoMovido.nombre}" ahora está en la posición ${indiceDestino + 1}.`);
      setProductoArrastrado(null);
    } catch {
      setMensajeOrden('No se pudo guardar el nuevo orden.');
    }
  }

  return (
    <div className="admin-panel">
      <div className="admin-page-heading">
        <span className="admin-eyebrow">Panel de control</span>
        <h1>Catálogo e inventario</h1>
        <p>Administra productos, precios y disponibilidad de la tienda.</p>
      </div>

      <section id="Manejar_inventario" aria-labelledby="formularioTitulo">
        <form
          id="formProducto"
          noValidate
          className="admin-form-card"
          onSubmit={guardarProducto}
        >
          <div className="admin-section-heading">
            <div>
              <span className="admin-eyebrow">
                {productoEditando === null ? 'Nuevo artículo' : 'Edición de artículo'}
              </span>
              <h2 id="formularioTitulo">
                {productoEditando === null ? 'Agregar producto' : 'Editar producto'}
              </h2>
              <p>Completa los datos para mantener actualizado el catálogo.</p>
            </div>
            {productoEditando !== null && (
              <span className="admin-edit-badge">Editando #{productoEditando}</span>
            )}
          </div>
          {mensaje && (
            <Alert variant={tipoMensaje} role="status" className="admin-alert">
              {mensaje}
            </Alert>
          )}

          <div className="admin-form-grid">
            <div className="admin-field admin-field-wide">
              <label className="form-label" htmlFor="nombreProducto">Nombre</label>
              <input
                className={`form-control ${errores.nombre ? 'is-invalid' : ''}`}
                id="nombreProducto"
                name="nombre"
                value={formulario.nombre}
                onChange={cambiarCampo}
                placeholder="Ej. Caja de sobres especial"
                required
              />
              <div className="invalid-feedback">{errores.nombre}</div>
            </div>
            <div className="admin-field admin-field-wide">
              <label className="form-label" htmlFor="descripcionProducto">Descripción</label>
              <textarea
                className={`form-control ${errores.descripcion ? 'is-invalid' : ''}`}
                id="descripcionProducto"
                name="descripcion"
                value={formulario.descripcion}
                onChange={cambiarCampo}
                placeholder="Describe brevemente el producto"
                rows={3}
                required
              />
              <div className="invalid-feedback">{errores.descripcion}</div>
            </div>
            <div className="admin-field">
              <label className="form-label" htmlFor="precioProducto">Precio (CLP)</label>
              <input
                className={`form-control ${errores.precio ? 'is-invalid' : ''}`}
                id="precioProducto"
                name="precio"
                type="number"
                min="1"
                step="1"
                value={formulario.precio}
                onChange={cambiarCampo}
                placeholder="0"
                required
              />
              <div className="invalid-feedback">{errores.precio}</div>
            </div>
            <div className="admin-field">
              <label className="form-label" htmlFor="descuentoProducto">Descuento (%)</label>
              <input
                className={`form-control ${errores.descuento ? 'is-invalid' : ''}`}
                id="descuentoProducto"
                name="descuento"
                type="number"
                min="0"
                max="100"
                value={formulario.descuento}
                onChange={cambiarCampo}
                placeholder="0"
              />
              <div className="invalid-feedback">{errores.descuento}</div>
            </div>
            <div className="admin-field">
              <label className="form-label" htmlFor="stockProducto">Stock</label>
              <input
                className={`form-control ${errores.stock ? 'is-invalid' : ''}`}
                id="stockProducto"
                name="stock"
                type="number"
                min="0"
                step="1"
                value={formulario.stock}
                onChange={cambiarCampo}
                placeholder="0"
                required
              />
              <div className="invalid-feedback">{errores.stock}</div>
            </div>
            <div className="admin-field">
              <label className="form-label" htmlFor="categoriaProducto">Categoría</label>
              <input
                className={`form-control ${errores.categoria ? 'is-invalid' : ''}`}
                id="categoriaProducto"
                name="categoria"
                value={formulario.categoria}
                onChange={cambiarCampo}
                placeholder="Ej. ETB, Sobres"
                required
              />
              <div className="invalid-feedback">{errores.categoria}</div>
            </div>
            <div className="admin-field admin-field-wide">
              <label className="form-label" htmlFor="imagenProducto">URL de imagen</label>
              <input
                className={`form-control ${errores.imagen ? 'is-invalid' : ''}`}
                id="imagenProducto"
                name="imagen"
                type="text"
                value={formulario.imagen}
                onChange={cambiarCampo}
                placeholder="/images/producto.jpg"
                required
              />
              <div className="invalid-feedback">{errores.imagen}</div>
            </div>
          </div>

          <div className="admin-form-footer">
            <p><span aria-hidden="true">*</span> Todos los campos son obligatorios excepto el descuento.</p>
            <div className="admin-form-actions">
              <Button type="submit" variant="danger" className="admin-submit-button">
                {productoEditando === null ? 'Agregar producto' : 'Guardar cambios'}
              </Button>
              {productoEditando !== null && (
                <Button
                  type="button"
                  variant="outline-secondary"
                  onClick={cancelarEdicion}
                >
                  Cancelar
                </Button>
              )}
            </div>
          </div>
        </form>
      </section>

      <section className="admin-inventario" aria-labelledby="inventarioTitulo">
        <div className="admin-inventory-heading">
          <div>
            <span className="admin-eyebrow">Gestión de stock</span>
            <h2 id="inventarioTitulo" aria-label={`Inventario (${productos.length})`}>
              <span>Inventario</span>
              <span className="admin-inventory-count" aria-hidden="true">
                {productos.length}
              </span>
            </h2>
            <p>Arrastra una fila para cambiar el orden de los productos en la tienda.</p>
          </div>
          <span className="admin-inventory-summary">
            {productos.length} {productos.length === 1 ? 'producto' : 'productos'}
          </span>
        </div>
        {mensajeOrden && <Alert variant="success" role="status">{mensajeOrden}</Alert>}
        {productos.length === 0 ? (
          <Alert variant="info">No hay productos en el inventario.</Alert>
        ) : (
          <Table responsive hover className="admin-table">
            <thead>
              <tr>
                <th scope="col">Producto</th>
                <th scope="col">Categoría</th>
                <th scope="col">Precio</th>
                <th scope="col">Stock disponible</th>
                <th scope="col" className="text-end">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {productos.map((producto) => (
                <tr
                  key={producto.id}
                  draggable
                  onDragStart={() => setProductoArrastrado(producto.id)}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => soltarProducto(event, producto)}
                  onDragEnd={() => setProductoArrastrado(null)}
                  className={productoArrastrado === producto.id ? 'producto-arrastrado' : ''}
                  aria-label={`Producto reordenable: ${producto.nombre}`}
                >
                  <td>
                    <div className="admin-product-name">
                      <span className="admin-product-avatar" aria-hidden="true">
                        {producto.nombre.charAt(0).toUpperCase()}
                      </span>
                      <span>{producto.nombre}</span>
                    </div>
                  </td>
                  <td><span className="admin-category">{producto.categoria}</span></td>
                  <td className="admin-price">{formatearPrecio(producto.precio)}</td>
                  <td>
                    <span className={`admin-stock ${producto.stock === 0 ? 'is-empty' : producto.stock < 5 ? 'is-low' : ''}`}>
                      {producto.stock === 0 ? 'Sin stock' : `${producto.stock} unidades`}
                    </span>
                  </td>
                  <td className="admin-acciones">
                    <Button
                      size="sm"
                      variant="outline-primary"
                      onClick={() => editarProducto(producto)}
                      aria-label={`Editar ${producto.nombre}`}
                    >
                      Editar
                    </Button>
                    <Button
                      size="sm"
                      variant="outline-danger"
                      onClick={() => eliminar(producto)}
                      aria-label={`Eliminar ${producto.nombre}`}
                    >
                      Eliminar
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </section>
    </div>
  );
};
export default AdminPanel;