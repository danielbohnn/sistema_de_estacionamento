# API para o Sistema de Gerenciamento de Estacionamento
## Executando a Aplicação
Modo de desenvolvimento:
```bash
cd backend
fastapi dev src/main.py
```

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


