const STORAGE_KEY = 'gestion-stock-produits';

const productForm = document.getElementById('product-form');
const referenceInput = document.getElementById('reference');
const nameInput = document.getElementById('name');
const quantityInput = document.getElementById('quantity');
const alertThresholdInput = document.getElementById('alert-threshold');
const resetFormButton = document.getElementById('reset-form');
const productList = document.getElementById('product-list');
const alertList = document.getElementById('alert-list');
const filterStock = document.getElementById('filter-stock');

let products = loadProducts();
renderProducts();
renderAlerts();

productForm.addEventListener('submit', event => {
  event.preventDefault();
  const reference = referenceInput.value.trim();
  const name = nameInput.value.trim();
  const quantity = Number(quantityInput.value);
  const alertThreshold = Number(alertThresholdInput.value);

  if (!reference || !name || Number.isNaN(quantity) || Number.isNaN(alertThreshold)) {
    return;
  }

  const existingIndex = products.findIndex(item => item.reference.toLowerCase() === reference.toLowerCase());

  if (existingIndex >= 0) {
    products[existingIndex].name = name;
    products[existingIndex].quantity = quantity;
    products[existingIndex].alertThreshold = alertThreshold;
  } else {
    products.push({
      reference,
      name,
      quantity,
      alertThreshold,
      updatedAt: new Date().toISOString(),
    });
  }

  saveProducts();
  renderProducts();
  renderAlerts();
  productForm.reset();
  quantityInput.value = '';
  alertThresholdInput.value = 5;
});

resetFormButton.addEventListener('click', () => {
  productForm.reset();
  alertThresholdInput.value = 5;
});

filterStock.addEventListener('change', () => {
  renderProducts();
});

function loadProducts() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('Erreur lecture stockage', error);
    return [];
  }
}

function saveProducts() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
}

function renderProducts() {
  const filter = filterStock.value;
  const filtered = products.filter(product => {
    if (filter === 'low') {
      return product.quantity <= product.alertThreshold;
    }
    return true;
  });

  if (filtered.length === 0) {
    productList.innerHTML = '<tr><td colspan="6">Aucun produit trouvé.</td></tr>';
    return;
  }

  productList.innerHTML = filtered
    .map(product => {
      const isLow = product.quantity <= product.alertThreshold;
      return `
        <tr>
          <td>${escapeHtml(product.reference)}</td>
          <td>${escapeHtml(product.name)}</td>
          <td>${product.quantity}</td>
          <td>${product.alertThreshold}</td>
          <td><span class="status ${isLow ? 'low' : 'ok'}">${isLow ? 'Faible' : 'OK'}</span></td>
          <td class="product-action">
            <button type="button" onclick="editProduct('${encodeURIComponent(product.reference)}')">Modifier</button>
            <button type="button" class="delete" onclick="deleteProduct('${encodeURIComponent(product.reference)}')">Supprimer</button>
          </td>
        </tr>
      `;
    })
    .join('');
}

function renderAlerts() {
  const lowProducts = products.filter(product => product.quantity <= product.alertThreshold);

  if (lowProducts.length === 0) {
    alertList.innerHTML = '<li>Aucun produit en dessous du seuil d’alerte.</li>';
    return;
  }

  alertList.innerHTML = lowProducts
    .map(product => `
      <li><strong>${escapeHtml(product.name)}</strong> (réf. ${escapeHtml(product.reference)}) a une quantité de ${product.quantity} et un seuil de ${product.alertThreshold}.</li>
    `)
    .join('');
}

window.editProduct = reference => {
  const decoded = decodeURIComponent(reference);
  const product = products.find(item => item.reference.toLowerCase() === decoded.toLowerCase());
  if (!product) return;

  referenceInput.value = product.reference;
  nameInput.value = product.name;
  quantityInput.value = product.quantity;
  alertThresholdInput.value = product.alertThreshold;
};

window.deleteProduct = reference => {
  const decoded = decodeURIComponent(reference);
  products = products.filter(item => item.reference.toLowerCase() !== decoded.toLowerCase());
  saveProducts();
  renderProducts();
  renderAlerts();
};

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
