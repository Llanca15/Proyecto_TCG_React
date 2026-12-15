import { useState } from 'react';
import { Alert, Button, Form, Table } from 'react-bootstrap';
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
        setMensaje('Producto agregado correctamente.');
      } else {
        await onActualizarProducto({ ...producto, id: productoEditando });
        setMensaje('Producto actualizado correctamente.');
      }
      setTipoMensaje('success');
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
      setMensaje(mensajeErrorApi(error, `No se pudo eliminar "${producto.nombre}".`));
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
      <section id="Manejar_inventario">
        <Form id="formProducto" noValidate className="mb-4" onSubmit={guardarProducto}>
          <h2>{productoEditando === null ? 'Agregar producto' : 'Editar producto'}</h2>
          {mensaje && (
            <Alert variant={tipoMensaje} role={tipoMensaje === 'danger' ? 'alert' : 'status'}>
              {mensaje}
            </Alert>
          )}

          <Form.Group className="mb-2" controlId="nombreProducto">
            <Form.Label>Nombre</Form.Label>
            <Form.Control
              name="nombre"
              placeholder="Ej. ETB Ascended Heroes"
              value={formulario.nombre}
              onChange={cambiarCampo}
              isInvalid={Boolean(errores.nombre)}
              required
            />
            <Form.Control.Feedback type="invalid">{errores.nombre}</Form.Control.Feedback>
          </Form.Group>

          <Form.Group className="mb-2" controlId="descripcionProducto">
            <Form.Label>Descripción</Form.Label>
            <Form.Control
              as="textarea"
              name="descripcion"
              placeholder="Describe el contenido del producto"
              value={formulario.descripcion}
              onChange={cambiarCampo}
              isInvalid={Boolean(errores.descripcion)}
              required
            />
            <Form.Control.Feedback type="invalid">{errores.descripcion}</Form.Control.Feedback>
          </Form.Group>

          <Form.Group className="mb-2" controlId="precioProducto">
            <Form.Label>Precio (CLP)</Form.Label>
            <Form.Control
              name="precio"
              type="number"
              min="1"
              step="1"
              placeholder="Ej. 59990"
              value={formulario.precio}
              onChange={cambiarCampo}
              isInvalid={Boolean(errores.precio)}
              required
            />
            <Form.Control.Feedback type="invalid">{errores.precio}</Form.Control.Feedback>
          </Form.Group>

          <Form.Group className="mb-2" controlId="descuentoProducto">
            <Form.Label>Descuento (%)</Form.Label>
            <Form.Control
              name="descuento"
              type="number"
              min="0"
              max="100"
              placeholder="0 a 100"
              value={formulario.descuento}
              onChange={cambiarCampo}
              isInvalid={Boolean(errores.descuento)}
            />
            <Form.Control.Feedback type="invalid">{errores.descuento}</Form.Control.Feedback>
          </Form.Group>

          <Form.Group className="mb-2" controlId="stockProducto">
            <Form.Label>Stock</Form.Label>
            <Form.Control
              name="stock"
              type="number"
              min="0"
              step="1"
              placeholder="Cantidad disponible"
              value={formulario.stock}
              onChange={cambiarCampo}
              isInvalid={Boolean(errores.stock)}
              required
            />
            <Form.Control.Feedback type="invalid">{errores.stock}</Form.Control.Feedback>
          </Form.Group>

          <Form.Group className="mb-2" controlId="categoriaProducto">
            <Form.Label>Categoría</Form.Label>
            <Form.Control
              name="categoria"
              placeholder="Ej. ETB, Booster Pack, Battle box"
              value={formulario.categoria}
              onChange={cambiarCampo}
              isInvalid={Boolean(errores.categoria)}
              required
            />
            <Form.Control.Feedback type="invalid">{errores.categoria}</Form.Control.Feedback>
          </Form.Group>

          <Form.Group className="mb-3" controlId="imagenProducto">
            <Form.Label>URL de imagen</Form.Label>
            <Form.Control
              name="imagen"
              type="text"
              placeholder="/images/productos_etb/ejemplo.jpg"
              value={formulario.imagen}
              onChange={cambiarCampo}
              isInvalid={Boolean(errores.imagen)}
              required
            />
            <Form.Control.Feedback type="invalid">{errores.imagen}</Form.Control.Feedback>
          </Form.Group>

          <Button type="submit" variant="danger">
            {productoEditando === null ? 'Agregar producto' : 'Guardar cambios'}
          </Button>
          {productoEditando !== null && (
            <Button className="ms-2" type="button" variant="secondary" onClick={cancelarEdicion}>
              Cancelar
            </Button>
          )}
        </Form>
      </section>

      <section className="admin-inventario">
        <h2>Inventario ({productos.length})</h2>
        <p>Arrastra una fila para cambiar el orden de los productos en la tienda.</p>
        {mensajeOrden && <p className="text-success" role="status">{mensajeOrden}</p>}
        {productos.length === 0 ? (
          <Alert variant="info">No hay productos en el inventario.</Alert>
        ) : (
          <Table responsive striped bordered hover>
            <thead>
              <tr>
                <th>Producto</th>
                <th>Categoría</th>
                <th>Precio</th>
                <th>Stock</th>
                <th>Acciones</th>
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
                  <td>{producto.nombre}</td>
                  <td>{producto.categoria}</td>
                  <td>{formatearPrecio(producto.precio)}</td>
                  <td>{producto.stock}</td>
                  <td className="admin-acciones">
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => editarProducto(producto)}
                      aria-label={`Editar ${producto.nombre}`}
                    >
                      Editar
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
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
