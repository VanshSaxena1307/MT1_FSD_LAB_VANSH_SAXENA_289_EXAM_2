const API_URL = '/api/products';

const elements = {
  list: document.querySelector('#product-list'),
  tableWrap: document.querySelector('#table-wrap'),
  emptyState: document.querySelector('#empty-state'),
  emptyTitle: document.querySelector('#empty-title'),
  emptyCopy: document.querySelector('#empty-copy'),
  filter: document.querySelector('#category-filter'),
  notice: document.querySelector('#notice'),
  resultCount: document.querySelector('#result-count'),
  dialog: document.querySelector('#product-dialog'),
  form: document.querySelector('#product-form'),
  formError: document.querySelector('#form-error'),
  saveButton: document.querySelector('#save-button'),
  metricProducts: document.querySelector('#metric-products'),
  metricProductsCaption: document.querySelector('#metric-products-caption'),
  metricUnits: document.querySelector('#metric-units'),
  metricCategories: document.querySelector('#metric-categories'),
};

let noticeTimer;
let filterTimer;

async function request(url, options) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status}).`);
  }
  return data;
}

function setNotice(message, type = 'success') {
  window.clearTimeout(noticeTimer);
  elements.notice.textContent = message;
  elements.notice.classList.toggle('error', type === 'error');
  elements.notice.hidden = false;
  if (type !== 'error') {
    noticeTimer = window.setTimeout(() => { elements.notice.hidden = true; }, 4200);
  }
}

function clearNotice() {
  window.clearTimeout(noticeTimer);
  elements.notice.hidden = true;
  elements.notice.textContent = '';
}

function makeCell(className, text) {
  const cell = document.createElement('td');
  if (className) cell.className = className;
  if (text !== undefined) cell.textContent = text;
  return cell;
}

function makeProductRow(product) {
  const row = document.createElement('tr');

  const productCell = makeCell();
  const productInfo = document.createElement('div');
  productInfo.className = 'product-cell';
  const avatar = document.createElement('span');
  avatar.className = 'product-avatar';
  avatar.setAttribute('aria-hidden', 'true');
  avatar.textContent = product.name.trim().slice(0, 2) || '•';
  const text = document.createElement('div');
  const name = document.createElement('p');
  name.className = 'product-name';
  name.textContent = product.name;
  const id = document.createElement('span');
  id.className = 'product-id';
  id.textContent = `ID ${product.id}`;
  text.append(name, id);
  productInfo.append(avatar, text);
  productCell.append(productInfo);

  const categoryCell = makeCell();
  const category = document.createElement('span');
  category.className = 'category-chip';
  category.textContent = product.category;
  categoryCell.append(category);

  const priceCell = makeCell('price-value', new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 2,
  }).format(product.price));
  const quantityCell = makeCell('', `${product.quantity} ${product.quantity === 1 ? 'unit' : 'units'}`);
  const statusCell = makeCell();
  const status = document.createElement('span');
  status.className = `stock-pill ${product.inStock ? 'stock-yes' : 'stock-no'}`;
  status.textContent = product.inStock ? 'In stock' : 'Out of stock';
  statusCell.append(status);

  const actionsCell = makeCell();
  const actions = document.createElement('div');
  actions.className = 'row-actions';
  const edit = document.createElement('button');
  edit.type = 'button';
  edit.className = 'row-action';
  edit.setAttribute('aria-label', `Edit ${product.name}`);
  edit.title = 'Edit product';
  edit.textContent = '✎';
  edit.addEventListener('click', () => openEditor(product));
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'row-action delete';
  remove.setAttribute('aria-label', `Delete ${product.name}`);
  remove.title = 'Delete product';
  remove.textContent = '⌫';
  remove.addEventListener('click', () => deleteProduct(product));
  actions.append(edit, remove);
  actionsCell.append(actions);

  row.append(productCell, categoryCell, priceCell, quantityCell, statusCell, actionsCell);
  return row;
}

function updateSummary(products) {
  const categoryCount = new Set(products.map((product) => product.category.toLowerCase())).size;
  const totalUnits = products.reduce((sum, product) => sum + product.quantity, 0);
  elements.metricProducts.textContent = String(products.length);
  elements.metricProductsCaption.textContent = elements.filter.value
    ? `Matching “${elements.filter.value}”`
    : 'Across all categories';
  elements.metricUnits.textContent = new Intl.NumberFormat('en-IN').format(totalUnits);
  elements.metricCategories.textContent = String(categoryCount);
  elements.resultCount.textContent = `${products.length} ${products.length === 1 ? 'product' : 'products'}`;
}

function populateCategories(products) {
  const selected = elements.filter.value;
  const categories = [...new Map(products.map((product) => [product.category.toLowerCase(), product.category])).values()]
    .sort((a, b) => a.localeCompare(b));
  document.querySelector('#category-options').replaceChildren(
    ...categories.map((category) => new Option(category, category)),
  );
  elements.filter.value = selected;
}

function renderProducts(products) {
  elements.list.replaceChildren(...products.map(makeProductRow));
  elements.emptyState.hidden = products.length > 0;
  if (products.length === 0) {
    const filtered = Boolean(elements.filter.value);
    elements.emptyTitle.textContent = filtered ? 'No products in this category' : 'Your inventory is empty';
    elements.emptyCopy.textContent = filtered
      ? 'Choose another category to see more products.'
      : 'Add your first product to start building the catalog.';
  }
  updateSummary(products);
}

async function loadProducts({ keepNotice = false } = {}) {
  if (!keepNotice) clearNotice();
  elements.tableWrap.setAttribute('aria-busy', 'true');
  elements.resultCount.textContent = 'Loading products…';
  try {
    const allProducts = await request(API_URL);
    populateCategories(allProducts);
    const category = elements.filter.value;
    const products = category
      ? await request(`${API_URL}/filter?${new URLSearchParams({ category })}`)
      : allProducts;
    renderProducts(products);
  } catch (error) {
    renderProducts([]);
    elements.emptyTitle.textContent = 'Could not load products';
    elements.emptyCopy.textContent = 'Check that the API server is running, then refresh.';
    setNotice(error.message, 'error');
  } finally {
    elements.tableWrap.setAttribute('aria-busy', 'false');
  }
}

function clearFieldErrors() {
  document.querySelectorAll('.field-error').forEach((field) => { field.textContent = ''; });
  elements.formError.hidden = true;
  elements.formError.textContent = '';
}

function showFieldError(field, message) {
  const error = document.querySelector(`[data-error="${field}"]`);
  if (error) error.textContent = message;
}

function validateForm() {
  clearFieldErrors();
  const formData = new FormData(elements.form);
  const product = {
    name: String(formData.get('name') || '').trim(),
    category: String(formData.get('category') || '').trim(),
    price: Number(formData.get('price')),
    quantity: Number(formData.get('quantity')),
    inStock: formData.get('inStock') === 'true',
  };
  let valid = true;
  if (!product.name) { showFieldError('name', 'Enter a product name.'); valid = false; }
  if (!product.category) { showFieldError('category', 'Enter a category.'); valid = false; }
  if (!Number.isFinite(product.price) || product.price < 0 || formData.get('price') === '') {
    showFieldError('price', 'Enter a price of zero or more.'); valid = false;
  }
  if (!Number.isInteger(product.quantity) || product.quantity < 0 || formData.get('quantity') === '') {
    showFieldError('quantity', 'Enter a whole number of zero or more.'); valid = false;
  }
  if (!valid) {
    elements.formError.textContent = 'Please correct the highlighted fields.';
    elements.formError.hidden = false;
  }
  return valid ? product : null;
}

function openEditor(product) {
  clearFieldErrors();
  elements.form.reset();
  const editing = Boolean(product);
  document.querySelector('#dialog-title').textContent = editing ? 'Edit product' : 'Add a product';
  document.querySelector('#dialog-kicker').textContent = editing ? 'UPDATE ITEM' : 'NEW ITEM';
  elements.saveButton.textContent = editing ? 'Save changes' : 'Save product';
  document.querySelector('#product-id').value = editing ? product.id : '';
  if (editing) {
    document.querySelector('#product-name').value = product.name;
    document.querySelector('#product-category').value = product.category;
    document.querySelector('#product-price').value = product.price;
    document.querySelector('#product-quantity').value = product.quantity;
    document.querySelector('#product-stock').value = String(product.inStock);
  }
  elements.dialog.showModal();
  document.querySelector('#product-name').focus();
}

async function deleteProduct(product) {
  if (!window.confirm(`Delete “${product.name}” from the inventory?`)) return;
  clearNotice();
  try {
    await request(`${API_URL}/${product.id}`, { method: 'DELETE' });
    await loadProducts({ keepNotice: true });
    setNotice(`${product.name} was deleted.`);
  } catch (error) {
    setNotice(error.message, 'error');
  }
}

elements.form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const product = validateForm();
  if (!product) return;
  const id = document.querySelector('#product-id').value;
  const editing = Boolean(id);
  const originalLabel = elements.saveButton.textContent;
  elements.saveButton.disabled = true;
  elements.saveButton.textContent = editing ? 'Saving…' : 'Adding…';
  try {
    await request(editing ? `${API_URL}/${id}` : API_URL, {
      method: editing ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(product),
    });
    elements.dialog.close();
    await loadProducts({ keepNotice: true });
    setNotice(editing ? 'Product changes saved.' : 'Product added to your inventory.');
  } catch (error) {
    elements.formError.textContent = error.message;
    elements.formError.hidden = false;
  } finally {
    elements.saveButton.disabled = false;
    elements.saveButton.textContent = originalLabel;
  }
});

document.querySelector('#add-product-button').addEventListener('click', () => openEditor());
document.querySelector('#refresh-button').addEventListener('click', () => loadProducts());
document.querySelector('#close-dialog').addEventListener('click', () => elements.dialog.close());
document.querySelector('#cancel-dialog').addEventListener('click', () => elements.dialog.close());
elements.filter.addEventListener('input', () => {
  window.clearTimeout(filterTimer);
  filterTimer = window.setTimeout(() => loadProducts(), 300);
});
elements.filter.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    window.clearTimeout(filterTimer);
    loadProducts();
  }
});
elements.dialog.addEventListener('click', (event) => {
  if (event.target === elements.dialog) elements.dialog.close();
});

loadProducts();
