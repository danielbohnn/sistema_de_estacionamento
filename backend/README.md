# API para o Sistema de Gerenciamento de Estacionamento
## Executando a aplicação
Modo de desenvolvimento:
```bash
cd backend
fastapi dev src/main.py
```

## Gerando documentação do Sphinx
```bash
uv run sphinx-build -b html docs/source docs/build
```

## Acessando documentação
| URL                                                 | Content              |
|-----------------------------------------------------|----------------------|
| `http://localhost:8000/documentation/`              | Sphinx index         |
| `http://localhost:8000/documentation/genindex.html` | General index        |
| `http://localhost:8000/documentation/search.html`   | Documentation search |
| `http://localhost:8000/docs`                        | FastAPI Swagger UI   |
| `http://localhost:8000/redoc`                       | FastAPI ReDoc        |

## Os Módulos Componentes da API
- **Routes**: são formadas pela URL + método HTTP associado com a operação à ser realizada e.g. `GET /users`;
- **Endpoint**: O *handler*que processa a requisição à uma rota e.g. uma função Python (`get_users()`) que retorna a lista de usuários;
- **Response**: Os dados retornados pelo backend ao client e.g. JSON contendo a lista de usuários;

| Method   | Typical purpose                             | Example                       |
|----------|---------------------------------------------|-------------------------------|
| `GET`    | Retrieve information.                       | Retrieve a list of users.     |
| `POST`   | Create a resource or initiate an operation. | Register a user.              |
| `PUT`    | Replace a resource.                         | Replace a user's information. |
| `PATCH`  | Partially update a resource.                | Change a user's email.        |
| `DELETE` | Delete a resource.                          | Remove a user.                |


## Camadas da API
Seguindo a ordem Routes → Controllers → Services → Models

| Layer          | Responsibility                                                               |
|----------------|------------------------------------------------------------------------------|
| `routes/`      | Define HTTP endpoints, methods, and request parameters.                      |
| `controllers/` | Handle HTTP-level concerns, including status codes and exceptions.           |
| `services/`    | Implement application logic, filtering, reservations, and state transitions. |
| `models/`      | Define domain entities and their behavior.                                   |
| `tests/`       | Test individual components and API endpoints.                                |

### Exemplo Fluxo de Processamento de Requests
1. HTTP Request
2. `parking_space_routes`
3. `parking_space_controller`
4. `parking_space_service`
5. `ParkingSpace`
6. Updated object returned
7. `parking_space_controller`
8. HTTP Response (200)
