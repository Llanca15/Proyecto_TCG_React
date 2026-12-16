import { Form, Row, Col } from 'react-bootstrap'

function Buscador({
  texto,
  onCambiarTexto,
  categoria,
  onCambiarCategoria,
  categorias
}) {
  return (
    <Form
      className="mb-4"
      onSubmit={(evento) => evento.preventDefault()}
    >
      <Row className="g-2">
        <Col md={8}>
          <Form.Group controlId="buscador-texto">
            <Form.Label className="visually-hidden">
              Buscar colección por nombre
            </Form.Label>
            <Form.Control
              type="search"
              autoComplete="off"
              placeholder="Buscar coleccion por nombre..."
              value={texto}
              onChange={(evento) =>
                onCambiarTexto(evento.target.value)
              }
            />
          </Form.Group>
        </Col>

        <Col md={4}>
          <Form.Group controlId="buscador-categoria">
            <Form.Label className="visually-hidden">
              Filtrar por categoría
            </Form.Label>
            <Form.Select
              autoComplete="off"
              value={categoria}
              onChange={(evento) =>
                onCambiarCategoria(evento.target.value)
              }
            >
              <option value="Todas">
                Todas las categorías
              </option>

              {categorias.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Form.Select>
          </Form.Group>
        </Col>
      </Row>
    </Form>
  )
}

export default Buscador
