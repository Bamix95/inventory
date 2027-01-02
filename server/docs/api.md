# API

All routes start with `/api`. Errors return `{ "message": "..." }`.

Web clients use cookies. Mobile clients send `x-client: mobile` and use `Authorization: Bearer <token>`.

| Method        | Route                                     | Access        | Body or query                                                                      |
| ------------- | ----------------------------------------- | ------------- | ---------------------------------------------------------------------------------- |
| GET           | /health, /health/live                     | Public        |                                                                                    |
| POST          | /auth/login                               | Public        | email, password                                                                    |
| POST          | /auth/refresh, /auth/logout               | Refresh token | refreshToken (mobile)                                                              |
| POST          | /auth/logout-all                          | Signed in     |                                                                                    |
| GET, PATCH    | /auth/me                                  | Signed in     | name                                                                               |
| PATCH         | /auth/password                            | Signed in     | currentPassword, newPassword                                                       |
| POST          | /auth/forgot-password                     | Public        | email                                                                              |
| POST          | /auth/reset-password, /auth/accept-invite | Email link    | token, password                                                                    |
| GET, POST     | /users                                    | Admin         | name, email, role                                                                  |
| PATCH         | /users/:id                                | Admin         | role, isActive                                                                     |
| POST          | /users/:id/invite                         | Admin         |                                                                                    |
| GET           | /categories                               | Signed in     |                                                                                    |
| POST          | /categories                               | Admin         | name                                                                               |
| PATCH, DELETE | /categories/:id                           | Admin         | name                                                                               |
| GET           | /products                                 | Signed in     | search, categoryId, lowStock, page, limit                                          |
| POST          | /products                                 | Signed in     | name, sku, price, costPrice (admin), quantity, lowStockLevel, categoryId, imageUrl |
| GET, PATCH    | /products/:id                             | Signed in     | Same fields, except quantity                                                       |
| DELETE        | /products/:id                             | Admin         |                                                                                    |
| POST          | /products/:id/stock                       | Signed in     | type (restock, damage, correction), quantity, note                                 |
| GET           | /products/:id/movements                   | Signed in     | page, limit                                                                        |
| GET, POST     | /sales                                    | Signed in     | items [productId, quantity], paymentMethod                                         |
| GET           | /sales/:id                                | Signed in     |                                                                                    |
| POST          | /sales/:id/void                           | Admin         |                                                                                    |
| GET           | /dashboard/overview                       | Signed in     |                                                                                    |
| GET           | /dashboard/analytics                      | Admin         | days (7, 30, 90)                                                                   |
| POST          | /uploads/signature                        | Signed in     |                                                                                    |
