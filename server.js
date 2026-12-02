const express = require('express');
const path = require('node:path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Records reset whenever the server restarts; no database is used.
const products = [
  { id: 301, name: 'Wireless Mouse', category: 'Electronics', price: 799, quantity: 25, inStock: true },
  { id: 302, name: 'Notebook', category: 'Stationery', price: 60, quantity: 100, inStock: true },
  { id: 303, name: 'USB Keyboard', category: 'Electronics', price: 999, quantity: 0, inStock: false },
];
let nextProductId = 304;

function validateProduct(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'Request body must be a JSON object.';
  }

  const { name, category, price, quantity, inStock } = body;
  if (typeof name !== 'string' || !name.trim()) return 'Name must be a non-empty string.';
  if (typeof category !== 'string' || !category.trim()) return 'Category must be a non-empty string.';
  if (typeof price !== 'number' || !Number.isFinite(price) || price < 0) return 'Price must be a non-negative number.';
  if (!Number.isInteger(quantity) || quantity < 0) return 'Quantity must be a non-negative integer.';
  if (typeof inStock !== 'boolean') return 'inStock must be a boolean.';
  return null;
}

function findProduct(id) {
  if (!/^\d+$/.test(id)) return undefined;
  const numericId = Number(id);
  if (!Number.isSafeInteger(numericId) || numericId < 1) return undefined;
  return products.find((product) => product.id === numericId);
}

app.get('/api/products', (req, res) => {
  res.status(200).json(products);
});

app.post('/api/products', (req, res) => {
  const error = validateProduct(req.body);
  if (error) return res.status(400).json({ message: error });

  const product = {
    id: nextProductId++,
    name: req.body.name.trim(),
    category: req.body.category.trim(),
    price: req.body.price,
    quantity: req.body.quantity,
    inStock: req.body.inStock,
  };
  products.push(product);
  return res.status(201).json(product);
});

// Keep this route above /:id so "filter" is not read as an ID.
app.get('/api/products/filter', (req, res) => {
  const category = req.query.category;
  if (typeof category !== 'string' || !category.trim()) {
    return res.status(400).json({ message: 'A category query parameter is required.' });
  }

  const matches = products.filter(
    (product) => product.category.toLowerCase() === category.trim().toLowerCase(),
  );
  return res.status(200).json(matches);
});

app.get('/api/products/:id', (req, res) => {
  const product = findProduct(req.params.id);
  if (!product) return res.status(404).json({ message: 'Product not found.' });
  return res.status(200).json(product);
});

app.put('/api/products/:id', (req, res) => {
  const product = findProduct(req.params.id);
  if (!product) return res.status(404).json({ message: 'Product not found.' });

  const error = validateProduct(req.body);
  if (error) return res.status(400).json({ message: error });

  Object.assign(product, {
    name: req.body.name.trim(),
    category: req.body.category.trim(),
    price: req.body.price,
    quantity: req.body.quantity,
    inStock: req.body.inStock,
  });
  return res.status(200).json(product);
});

app.delete('/api/products/:id', (req, res) => {
  const product = findProduct(req.params.id);
  if (!product) return res.status(404).json({ message: 'Product not found.' });

  products.splice(products.indexOf(product), 1);
  return res.status(200).json({ message: 'Product deleted successfully.' });
});

// Return JSON for malformed JSON bodies and other parser errors.
app.use((error, req, res, next) => {
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    return res.status(400).json({ message: 'Request body contains invalid JSON.' });
  }
  return next(error);
});

app.use((req, res) => {
  res.status(404).json({ message: 'Route not found.' });
});

if (require.main === module) {
  app.listen(PORT, () => console.log(`CampusHub Product API listening on http://localhost:${PORT}`));
}

module.exports = app;
