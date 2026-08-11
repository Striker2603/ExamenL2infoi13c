import React, { useState, useEffect } from 'react';
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5000/api'
});

export default function App() {
  const [currentTab, setCurrentTab] = useState('catalog');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  
  // Modales
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);

  // Filtres & Recherche
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategory, setCatalogCategory] = useState('Tous');
  
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatus, setOrderStatus] = useState('Tous');

  // Formulaires
  const [formData, setFormData] = useState({
    name: '', category: 'Vetement', price: '', image_url: '', description: ''
  });

  const [orderData, setOrderData] = useState({
    customer_name: '', customer_phone: '', customer_address: '', quantity: 1
  });

  const loadProducts = () => {
    api.get('/products')
      .then(res => setProducts(res.data))
      .catch(err => console.error("Erreur produits:", err));
  };

  const loadOrders = () => {
    api.get('/orders')
      .then(res => setOrders(res.data))
      .catch(err => console.error("Erreur commandes:", err));
  };

  useEffect(() => {
    loadProducts();
    loadOrders();
  }, []);

  // --- PRODUITS (MySQL) ---
  const handleAddSubmit = (e) => {
    e.preventDefault();
    api.post('/products', formData)
      .then(() => {
        loadProducts();
        setShowAddModal(false);
        setFormData({ name: '', category: 'Vetement', price: '', image_url: '', description: '' });
      })
      .catch(err => alert(err.response?.data?.message || "Erreur lors de l'ajout."));
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    api.put(`/products/${editingProduct.id}`, editingProduct)
      .then(() => {
        loadProducts();
        setEditingProduct(null);
      })
      .catch(err => alert(err.response?.data?.message || "Erreur lors de la modification."));
  };

  const handleDeleteProduct = (id, name) => {
    if (window.confirm(`Voulez-vous vraiment supprimer le produit "${name}" ?`)) {
      api.delete(`/products/${id}`)
        .then(() => loadProducts())
        .catch(err => alert(err.response?.data?.message || "Erreur lors de la suppression."));
    }
  };

  // --- COMMANDES (SQL Server) ---
  const handleOrderSubmit = (e) => {
    e.preventDefault();
    const payload = {
      ...orderData,
      product_name: selectedProduct.name,
      price: selectedProduct.price
    };

    api.post('/orders', payload)
      .then(() => {
        alert("Commande enregistree avec succes !");
        setSelectedProduct(null);
        setOrderData({ customer_name: '', customer_phone: '', customer_address: '', quantity: 1 });
        loadOrders();
      })
      .catch(err => alert(err.response?.data?.message || "Erreur lors de la commande."));
  };

  const handleCompleteOrder = (id) => {
    api.put(`/orders/${id}/status`, { status: 'Termine' })
      .then(() => loadOrders())
      .catch(err => alert(err.response?.data?.message || "Erreur lors du changement de statut."));
  };

  const handleDeleteOrder = (id) => {
    if (window.confirm(`Voulez-vous vraiment supprimer la commande #${id} ?`)) {
      api.delete(`/orders/${id}`)
        .then(() => loadOrders())
        .catch(err => alert(err.response?.data?.message || "Erreur lors de la suppression."));
    }
  };

  // --- LOGIQUE DE FILTRAGE ---
  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(catalogSearch.toLowerCase()) ||
                          (p.description && p.description.toLowerCase().includes(catalogSearch.toLowerCase()));
    const matchesCategory = catalogCategory === 'Tous' || p.category === catalogCategory;
    return matchesSearch && matchesCategory;
  });

  const filteredOrders = orders.filter(o => {
    const term = orderSearch.toLowerCase();
    const matchesSearch = (o.customer_name && o.customer_name.toLowerCase().includes(term)) ||
                          (o.customer_phone && o.customer_phone.toLowerCase().includes(term)) ||
                          (o.product_name && o.product_name.toLowerCase().includes(term)) ||
                          (o.id && o.id.toString().includes(term));
    const matchesStatus = orderStatus === 'Tous' ||
                          (orderStatus === 'En attente' && (!o.status || o.status === 'En attente')) ||
                          (o.status === orderStatus);
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      {/* HEADER */}
      <header className="max-w-6xl mx-auto bg-white p-4 rounded-xl shadow-sm mb-6 flex flex-col md:flex-row justify-between items-center gap-4">
        <h1 className="text-2xl font-bold text-pink-600">Hera Fashion Majunga</h1>
        
        <div className="flex gap-2">
          <button 
            onClick={() => setCurrentTab('catalog')}
            className={`px-4 py-2 rounded-lg font-medium transition ${currentTab === 'catalog' ? 'bg-pink-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
          >
            Catalogue ({products.length})
          </button>
          <button 
            onClick={() => { setCurrentTab('orders'); loadOrders(); }}
            className={`px-4 py-2 rounded-lg font-medium transition ${currentTab === 'orders' ? 'bg-pink-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
          >
            Commandes ({orders.length})
          </button>
        </div>

        {currentTab === 'catalog' && (
          <button 
            onClick={() => setShowAddModal(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-medium transition"
          >
            + Ajouter Produit
          </button>
        )}
      </header>

      {/* RECHERCHE ET FILTRES : CATALOGUE */}
      {currentTab === 'catalog' && (
        <div className="max-w-6xl mx-auto mb-6 bg-white p-4 rounded-xl shadow-sm flex flex-col sm:flex-row gap-4">
          <input 
            type="text" 
            placeholder="Rechercher par nom..."
            className="flex-1 border p-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500"
            value={catalogSearch}
            onChange={(e) => setCatalogSearch(e.target.value)}
          />
          <select 
            className="border p-2.5 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-pink-500"
            value={catalogCategory}
            onChange={(e) => setCatalogCategory(e.target.value)}
          >
            <option value="Tous">Toutes les categories</option>
            <option value="Vetement">Vetement</option>
            <option value="Sac">Sac</option>
            <option value="Accessoire">Accessoire</option>
          </select>
        </div>
      )}

      {/* CATALOGUE */}
      {currentTab === 'catalog' && (
        <main className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
          {filteredProducts.length === 0 ? (
            <div className="col-span-full text-center py-12 text-gray-500 bg-white rounded-xl">
              Aucun produit ne correspond a votre recherche.
            </div>
          ) : (
            filteredProducts.map((product) => (
              <div key={product.id} className="bg-white rounded-xl shadow-sm p-4 flex flex-col justify-between">
                <div>
                  {product.image_url ? (
                    <img 
                      src={product.image_url} 
                      alt={product.name} 
                      className="w-full h-48 object-cover rounded-lg mb-3"
                      onError={(e) => { e.target.style.display = 'none'; }}
                    />
                  ) : (
                    <div className="w-full h-48 bg-gray-100 rounded-lg flex items-center justify-center text-gray-400 mb-3">
                      Aucune image
                    </div>
                  )}
                  <span className="text-xs font-semibold bg-pink-100 text-pink-800 px-2.5 py-0.5 rounded-full">{product.category}</span>
                  <h3 className="font-bold text-lg mt-2">{product.name}</h3>
                  <p className="text-gray-600 text-sm mt-1">{product.description}</p>
                  <p className="text-xl font-extrabold text-gray-900 mt-2">{product.price} Ar</p>
                </div>

                <div className="mt-4 space-y-2">
                  <button 
                    onClick={() => setSelectedProduct(product)}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2 rounded-lg transition"
                  >
                    Commander
                  </button>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => setEditingProduct(product)}
                      className="flex-1 bg-amber-500 hover:bg-amber-600 text-white py-1.5 rounded-lg text-sm font-medium transition"
                    >
                      Modifier
                    </button>
                    <button 
                      onClick={() => handleDeleteProduct(product.id, product.name)}
                      className="flex-1 bg-red-500 hover:bg-red-600 text-white py-1.5 rounded-lg text-sm font-medium transition"
                    >
                      Supprimer
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </main>
      )}

      {/* RECHERCHE ET FILTRES : COMMANDES */}
      {currentTab === 'orders' && (
        <div className="max-w-6xl mx-auto mb-6 bg-white p-4 rounded-xl shadow-sm flex flex-col sm:flex-row gap-4">
          <input 
            type="text" 
            placeholder="Rechercher par client, telephone ou produit..."
            className="flex-1 border p-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500"
            value={orderSearch}
            onChange={(e) => setOrderSearch(e.target.value)}
          />
          <select 
            className="border p-2.5 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-pink-500"
            value={orderStatus}
            onChange={(e) => setOrderStatus(e.target.value)}
          >
            <option value="Tous">Tous les statuts</option>
            <option value="En attente">En attente</option>
            <option value="Termine">Termine</option>
          </select>
        </div>
      )}

      {/* TABLEAU DES COMMANDES */}
      {currentTab === 'orders' && (
        <main className="max-w-6xl mx-auto bg-white rounded-xl shadow-sm p-6 overflow-x-auto">
          <h2 className="text-xl font-bold mb-4 text-gray-800">Gestion des Commandes (SQL Server)</h2>

          
          {filteredOrders.length === 0 ? (
            <p className="text-gray-500 py-4 text-center">Aucune commande trouvee.</p>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b bg-gray-50 text-gray-600 text-sm">
                  <th className="p-3"># ID</th>
                  <th className="p-3">Client</th>
                  <th className="p-3">Contact</th>
                  <th className="p-3">Produit</th>
                  <th className="p-3">Qte</th>
                  <th className="p-3">Total</th>
                  <th className="p-3">Statut</th>
                  <th className="p-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="border-b hover:bg-gray-50 text-sm">
                    <td className="p-3 font-semibold text-gray-700">#{order.id}</td>
                    <td className="p-3 font-bold">{order.customer_name}</td>
                    <td className="p-3 text-pink-600 font-medium">{order.customer_phone}</td>
                    <td className="p-3 font-medium">{order.product_name}</td>
                    <td className="p-3">{order.quantity}</td>
                    <td className="p-3 font-bold text-emerald-600">
                      {(Number(order.price) * Number(order.quantity)).toLocaleString()} Ar
                    </td>
                    <td className="p-3">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                        order.status === 'Termine' || order.status === 'Terminé'
                          ? 'bg-emerald-100 text-emerald-800' 
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {order.status || 'En attente'}
                      </span>
                    </td>
                    <td className="p-3 text-center">
                      <div className="flex justify-center gap-2">
                        {order.status !== 'Termine' && order.status !== 'Terminé' && (
                          <button 
                            onClick={() => handleCompleteOrder(order.id)}
                            className="bg-emerald-500 hover:bg-emerald-600 text-white px-2.5 py-1 rounded text-xs font-medium transition"
                          >
                            Terminer
                          </button>
                        )}
                        <button 
                          onClick={() => handleDeleteOrder(order.id)}
                          className="bg-red-500 hover:bg-red-600 text-white px-2.5 py-1 rounded text-xs font-medium transition"
                        >
                          Supprimer
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </main>
      )}

      {/* MODALE AJOUTER UN PRODUIT */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <h2 className="text-xl font-bold mb-4">Ajouter un produit</h2>
            <form onSubmit={handleAddSubmit} className="space-y-3">
              <input type="text" placeholder="Nom du produit" required className="w-full border p-2 rounded-lg" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
              <select className="w-full border p-2 rounded-lg" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})}>
                <option value="Vetement">Vetement</option>
                <option value="Sac">Sac</option>
                <option value="Accessoire">Accessoire</option>
              </select>
              <input type="number" placeholder="Prix (Ar)" required className="w-full border p-2 rounded-lg" value={formData.price} onChange={e => setFormData({...formData, price: e.target.value})} />
              <input type="text" placeholder="URL de l'image" className="w-full border p-2 rounded-lg" value={formData.image_url} onChange={e => setFormData({...formData, image_url: e.target.value})} />
              <textarea placeholder="Description" className="w-full border p-2 rounded-lg" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
              
              <div className="flex gap-2 justify-end mt-4">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 border rounded-lg">Annuler</button>
                <button type="submit" className="px-4 py-2 bg-pink-600 text-white rounded-lg">Enregistrer</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODALE MODIFIER UN PRODUIT */}
      {editingProduct && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <h2 className="text-xl font-bold mb-4">Modifier le produit</h2>
            <form onSubmit={handleEditSubmit} className="space-y-3">
              <input type="text" placeholder="Nom du produit" required className="w-full border p-2 rounded-lg" value={editingProduct.name} onChange={e => setEditingProduct({...editingProduct, name: e.target.value})} />
              <select className="w-full border p-2 rounded-lg" value={editingProduct.category} onChange={e => setEditingProduct({...editingProduct, category: e.target.value})}>
                <option value="Vetement">Vetement</option>
                <option value="Sac">Sac</option>
                <option value="Accessoire">Accessoire</option>
              </select>
              <input type="number" placeholder="Prix (Ar)" required className="w-full border p-2 rounded-lg" value={editingProduct.price} onChange={e => setEditingProduct({...editingProduct, price: e.target.value})} />
              <input type="text" placeholder="URL de l'image" className="w-full border p-2 rounded-lg" value={editingProduct.image_url || ''} onChange={e => setEditingProduct({...editingProduct, image_url: e.target.value})} />
              <textarea placeholder="Description" className="w-full border p-2 rounded-lg" value={editingProduct.description || ''} onChange={e => setEditingProduct({...editingProduct, description: e.target.value})} />
              
              <div className="flex gap-2 justify-end mt-4">
                <button type="button" onClick={() => setEditingProduct(null)} className="px-4 py-2 border rounded-lg">Annuler</button>
                <button type="submit" className="px-4 py-2 bg-amber-500 text-white rounded-lg">Sauvegarder</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODALE COMMANDER */}
      {selectedProduct && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <h2 className="text-xl font-bold mb-2">Commander : {selectedProduct.name}</h2>
            <p className="text-sm text-gray-500 mb-4">Prix unitaire : {selectedProduct.price} Ar</p>
            
            <form onSubmit={handleOrderSubmit} className="space-y-3">
              <input type="text" placeholder="Votre nom complet" required className="w-full border p-2 rounded-lg" value={orderData.customer_name} onChange={e => setOrderData({...orderData, customer_name: e.target.value})} />
              <input type="text" placeholder="Telephone / Facebook" required className="w-full border p-2 rounded-lg" value={orderData.customer_phone} onChange={e => setOrderData({...orderData, customer_phone: e.target.value})} />
              <input type="text" placeholder="Adresse de livraison (Optionnel)" className="w-full border p-2 rounded-lg" value={orderData.customer_address} onChange={e => setOrderData({...orderData, customer_address: e.target.value})} />
              <input type="number" min="1" placeholder="Quantite" className="w-full border p-2 rounded-lg" value={orderData.quantity} onChange={e => setOrderData({...orderData, quantity: e.target.value})} />

              <div className="flex gap-2 justify-end mt-4">
                <button type="button" onClick={() => setSelectedProduct(null)} className="px-4 py-2 border rounded-lg">Annuler</button>
                <button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded-lg">Valider la commande</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}