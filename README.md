# CampusHub - Product Record API

A lightweight Product Inventory dashboard backed by the existing Node.js and Express REST API. The browser interface uses plain HTML, CSS, and JavaScript; product data always comes from the API.

## Technologies

- Node.js
- Express.js
- JavaScript (CommonJS)
- Plain HTML and CSS

## Project files

```text
server.js                 API implementation and in-memory records
package.json              Project metadata and start command
package-lock.json         Exact dependency lockfile
postman_collection.json   Importable endpoint examples and status checks
public/index.html         Inventory dashboard page
public/styles.css         Responsive light theme
public/app.js             Browser behavior and API requests
screenshots/              Folder for genuine run/test captures
```

## Install and run

From this folder, install dependencies and start the server:

```sh
npm install
npm start
```

The server listens at `http://localhost:3000`. Open **http://localhost:3000/** in your browser to use the dashboard. Do not open `public/index.html` directly from File Explorer: the page needs Express to serve its CSS, JavaScript, and API requests. Set the `PORT` environment variable to use another port.

## Dashboard usage

- Browse the live product list and summary counts.
- Type a category to filter; matching is handled by the API and a no-results message appears when nothing matches.
- Choose **Add product** to create an item. Use the pencil and delete buttons in a row to edit or remove it.
- The form validates its fields before sending the API request and displays success or error feedback.
- Changes refresh from the API after each successful operation. Data remains in memory and resets when the server restarts.

## Endpoints

| Method | Path | Success |
| --- | --- | --- |
| GET | `/api/products` | 200, array of products |
| POST | `/api/products` | 201, created product |
| GET | `/api/products/:id` | 200, product |
| PUT | `/api/products/:id` | 200, updated product |
| DELETE | `/api/products/:id` | 200, deletion message |
| GET | `/api/products/filter?category=Electronics` | 200, matching array (possibly empty) |

Invalid request data returns 400 with a JSON `message`. A valid but nonexistent product ID returns 404 with a JSON `message`. A filter request without a category returns 400.

### Sample product body

Use this complete body for POST and PUT:

```json
{
  "name": "Water Bottle",
  "category": "Accessories",
  "price": 299,
  "quantity": 40,
  "inStock": true
}
```

All five fields are required. Name and category must be non-empty strings, price must be a non-negative number, quantity a non-negative integer, and `inStock` a boolean.

## Postman

Import `postman_collection.json` into Postman. It uses `http://localhost:3000` by default. Start the server, then run the collection in order so the created product ID is saved for later requests. Each request includes a status-code check.

The collection covers list, valid and invalid creation, existing and missing IDs, update, deletion, and matching and non-matching category filters.

## Storage and limitations

Records live in a JavaScript array in `server.js`. Changes exist only until the server stops or restarts; this project intentionally has no database or persistent storage. The API is for local assessment practice and has no authentication or multi-user storage.

No new screenshots were captured in this environment. The `screenshots` folder is included for genuine captures when available.

The dashboard was opened in a browser and checked for CSS/JavaScript loading, form validation, adding, editing, deleting, category filtering, and the empty-filter state. Those UI checks used a temporary product, which was deleted after verification. The API and asset URLs were also checked on localhost. The Postman collection is provided for import; it was not run in Postman.
