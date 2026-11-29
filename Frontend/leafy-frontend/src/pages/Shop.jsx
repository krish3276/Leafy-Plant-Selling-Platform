import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useParams, useLocation } from 'react-router-dom';
import {
  Search,
  ShoppingCart,
  Loader2,
  Heart,
  Sun,
  Droplets,
  Sprout,
  Star,
  Wrench,
  ShieldCheck,
} from 'lucide-react';
import { productAPI, cartAPI, authAPI } from '../utils/api';
import '../styles/Shop.css';

const priceFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const formatLabel = (value) => {
  if (!value || typeof value !== 'string') return '';
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
};

const getProductBadge = (product) => {
  if (product.stock === 0) {
    return { label: 'Out of Stock', type: 'out-of-stock' };
  }
  if (product.stock > 0 && product.stock < 10) {
    return { label: `Only ${product.stock} left`, type: 'low-stock' };
  }
  const reviewCount = Array.isArray(product.reviews) ? product.reviews.length : 0;
  if (Number(product.rating) >= 4.5 && reviewCount >= 3) {
    return { label: 'Bestseller', type: 'bestseller' };
  }
  if (product.createdAt) {
    const ageMs = Date.now() - new Date(product.createdAt).getTime();
    if (ageMs >= 0 && ageMs < 14 * 24 * 60 * 60 * 1000) {
      return { label: 'New Arrival', type: 'new-arrival' };
    }
  }
  return null;
};

function Shop() {
  const navigate = useNavigate();
  const location = useLocation();
  const { category } = useParams();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [addingToCart, setAddingToCart] = useState(null);
  const [wishlistIds, setWishlistIds] = useState(new Set());
  const [addingToWishlist, setAddingToWishlist] = useState(null);
  const [notification, setNotification] = useState(null);
  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({
    category: '',
    search: '',
    sort: 'newest',
  });

  // Fetch products on mount and when filters change
  useEffect(() => {
    fetchProducts();
  }, [filters]);

  // Load user's existing wishlist if logged in
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (!token) return;

    authAPI
      .getProfile()
      .then((res) => {
        if (res.success && Array.isArray(res.user?.wishlist)) {
          const ids = new Set(
            res.user.wishlist.map((item) => (typeof item === 'string' ? item : item._id))
          );
          setWishlistIds(ids);
        }
      })
      .catch(() => {
        // Ignore profile fetch errors on public shop page
      });
  }, []);

  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const routeSearch = searchParams.get('search') || '';
    const routeCategory = category || '';

    setSearchInput(routeSearch);

    setFilters((prev) => {
      const nextFilters = {
        ...prev,
        category: routeCategory,
        search: routeSearch,
      };

      if (prev.category === nextFilters.category && prev.search === nextFilters.search) {
        return prev;
      }

      return nextFilters;
    });
  }, [category, location.search]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await productAPI.getAllProducts(filters);
      
      if (response.success) {
        setProducts(response.products);
      }
    } catch (err) {
      console.error('Error fetching products:', err);
      setError('Failed to load products. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCategoryChange = (category) => {
    const newCategory = category === filters.category ? '' : category;
    setFilters({ ...filters, category: newCategory });
    // Keep URL in sync with selected category
    if (newCategory) {
      navigate(filters.search ? `/shop/${newCategory}?search=${encodeURIComponent(filters.search)}` : `/shop/${newCategory}`);
    } else {
      navigate(filters.search ? `/shop?search=${encodeURIComponent(filters.search)}` : '/shop');
    }
  };

  const handleSearchChange = (e) => {
    setSearchInput(e.target.value);
  };

  const applySearch = () => {
    const nextSearch = searchInput.trim();
    setFilters({ ...filters, search: nextSearch });

    if (filters.category) {
      navigate(nextSearch ? `/shop/${filters.category}?search=${encodeURIComponent(nextSearch)}` : `/shop/${filters.category}`);
    } else {
      navigate(nextSearch ? `/shop?search=${encodeURIComponent(nextSearch)}` : '/shop');
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    applySearch();
  };

  const handleSortChange = (e) => {
    setFilters({ ...filters, sort: e.target.value });
  };

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const toggleWishlist = async (e, productId) => {
    e.preventDefault();
    e.stopPropagation();

    const token = localStorage.getItem('authToken');
    if (!token) {
      showNotification('Please log in to save items to wishlist', 'error');
      setTimeout(() => navigate('/login'), 1500);
      return;
    }

    setAddingToWishlist(productId);
    try {
      const response = await authAPI.addToWishlist(productId);
      if (response.success) {
        setWishlistIds((prev) => new Set(prev).add(productId));
        showNotification(response.message || 'Added to wishlist!', 'success');
      }
    } catch (err) {
      console.error('Error updating wishlist:', err);
      showNotification(err.message || 'Failed to update wishlist', 'error');
    } finally {
      setAddingToWishlist(null);
    }
  };

  const addToCart = async (productId) => {
    const token = localStorage.getItem('authToken');
    
    if (!token) {
      showNotification('Please log in to add items to cart', 'error');
      setTimeout(() => navigate('/login'), 1500);
      return;
    }

    setAddingToCart(productId);
    try {
      const response = await cartAPI.addToCart(productId, 1);
      if (response.success) {
        showNotification('🌱 Added to cart!', 'success');
        // Dispatch custom event to update navbar cart count
        window.dispatchEvent(new CustomEvent('cartUpdated'));
      }
    } catch (err) {
      console.error('Error adding to cart:', err);
      showNotification(err.message || 'Failed to add to cart', 'error');
    } finally {
      setAddingToCart(null);
    }
  };

  if (loading) {
    return (
      <div className="shop-container">
        <div className="loading">Loading products...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="shop-container">
        <div className="error">{error}</div>
      </div>
    );
  }

  return (
    <div className="shop-container">
      {/* Notification Toast */}
      {notification && (
        <div className={`shop-notification ${notification.type}`}>
          {notification.message}
        </div>
      )}
      <div className="shop-header">
        <h1>
          {filters.category === '' && 'Shop All Plants'}
          {filters.category === 'indoor' && 'Indoor Plants'}
          {filters.category === 'outdoor' && 'Outdoor Plants'}
          {filters.category === 'succulents' && 'Succulents'}
          {filters.category === 'accessories' && 'Plant Care Tools & Accessories'}
        </h1>
        <p>
          {filters.category === '' && 'Discover our full collection of beautiful plants'}
          {filters.category === 'indoor' && 'Transform your indoor spaces with our curated selection'}
          {filters.category === 'outdoor' && 'Beautify your garden and patio with outdoor plants'}
          {filters.category === 'succulents' && 'Low-maintenance succulents for modern spaces'}
          {filters.category === 'accessories' && 'Everything you need for healthy, thriving plants'}
        </p>
      </div>

      {/* Filters Section */}
      <div className="shop-filters">
        <div className="filter-group search-filter-group">
          <form className="search-form" onSubmit={handleSearchSubmit}>
            <input
              type="text"
              placeholder="Search plants..."
              value={searchInput}
              onChange={handleSearchChange}
              className="search-input"
            />
            <button type="submit" className="search-btn">Search</button>
          </form>
        </div>

        <div className="filter-group category-filter-group">
          <label>Category:</label>
          <div className="category-buttons">
            <button
              className={filters.category === '' ? 'active' : ''}
              onClick={() => handleCategoryChange('')}
            >
              All
            </button>
            <button
              className={filters.category === 'indoor' ? 'active' : ''}
              onClick={() => handleCategoryChange('indoor')}
            >
              Indoor
            </button>
            <button
              className={filters.category === 'outdoor' ? 'active' : ''}
              onClick={() => handleCategoryChange('outdoor')}
            >
              Outdoor
            </button>
            <button
              className={filters.category === 'succulents' ? 'active' : ''}
              onClick={() => handleCategoryChange('succulents')}
            >
              Succulents
            </button>
            <button
              className={filters.category === 'accessories' ? 'active' : ''}
              onClick={() => handleCategoryChange('accessories')}
            >
              Accessories
            </button>
          </div>
        </div>

        <div className="filter-group sort-filter-group">
          <label>Sort by:</label>
          <select value={filters.sort} onChange={handleSortChange}>
            <option value="newest">Newest</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
            <option value="name">Name: A-Z</option>
          </select>
        </div>
      </div>

      {/* Products Grid */}
      <div className="products-section">
        {products.length === 0 ? (
          <div className="no-products">
            <p>No products found. Try adjusting your filters.</p>
          </div>
        ) : (
          <div className="products-grid">
            {products.map((product) => {
              const badge = getProductBadge(product);
              const isWishlisted = wishlistIds.has(product._id);
              const reviewCount = Array.isArray(product.reviews) ? product.reviews.length : 0;
              const hasRating = Number(product.rating) > 0 || reviewCount > 0;
              const hasDiscount =
                Number(product.originalPrice) > Number(product.price) &&
                Number(product.price) > 0;
              const discountPercent = hasDiscount
                ? Math.round(
                    ((Number(product.originalPrice) - Number(product.price)) /
                      Number(product.originalPrice)) *
                      100
                  )
                : 0;

              return (
                <div key={product._id} className="product-card">
                  <div className="product-image-wrap">
                    <Link to={`/product/${product._id}`} className="product-image-link">
                      <div className="product-image">
                        <img src={product.image} alt={product.name} loading="lazy" />
                      </div>
                    </Link>

                    {badge && (
                      <span className={`product-badge badge-${badge.type}`}>
                        {badge.label}
                      </span>
                    )}

                    <button
                      type="button"
                      className={`wishlist-icon-btn ${isWishlisted ? 'wishlisted' : ''}`}
                      onClick={(e) => toggleWishlist(e, product._id)}
                      disabled={addingToWishlist === product._id}
                      aria-label={isWishlisted ? 'Saved in wishlist' : 'Add to wishlist'}
                      title={isWishlisted ? 'Saved in wishlist' : 'Add to wishlist'}
                    >
                      <Heart
                        size={18}
                        fill={isWishlisted ? '#ef4444' : 'none'}
                        stroke={isWishlisted ? '#ef4444' : '#374151'}
                      />
                    </button>

                    {hasRating && (
                      <div
                        className="product-rating-pill"
                        aria-label={`Rated ${Number(product.rating).toFixed(1)} out of 5`}
                      >
                        <span className="rating-value">{Number(product.rating).toFixed(1)}</span>
                        <Star size={12} fill="#134e35" stroke="#134e35" />
                        {reviewCount > 0 && (
                          <>
                            <span className="rating-divider">|</span>
                            <span className="rating-count">{reviewCount}</span>
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="product-info">
                    <span className="product-category">{product.category}</span>

                    <Link to={`/product/${product._id}`} className="product-name-link">
                      <h3 className="product-name">{product.name}</h3>
                    </Link>

                    {product.description && (
                      <p className="product-subtitle">{product.description}</p>
                    )}

                    <div className="product-price-row">
                      <span className="product-price">
                        {priceFormatter.format(Number(product.price || 0))}
                      </span>
                      {hasDiscount && (
                        <>
                          <span className="product-original-price">
                            {priceFormatter.format(Number(product.originalPrice))}
                          </span>
                          <span className="product-discount-badge">
                            {discountPercent}% OFF
                          </span>
                        </>
                      )}
                    </div>

                    {product.category !== 'accessories' ? (
                      <div className="product-meta">
                        {product.sunlight && (
                          <span className="care-chip" title="Sunlight requirement">
                            <Sun size={14} />
                            <span>{formatLabel(product.sunlight)} Light</span>
                          </span>
                        )}
                        {product.waterFrequency && (
                          <span className="care-chip" title="Watering frequency">
                            <Droplets size={14} />
                            <span>{product.waterFrequency}</span>
                          </span>
                        )}
                        {product.difficulty && (
                          <span className="care-chip" title="Care difficulty">
                            <Sprout size={14} />
                            <span>{formatLabel(product.difficulty)} Care</span>
                          </span>
                        )}
                      </div>
                    ) : (
                      (product.toolType || product.warranty) && (
                        <div className="product-meta">
                          {product.toolType && (
                            <span className="care-chip">
                              <Wrench size={14} />
                              <span>{product.toolType.replace(/-/g, ' ')}</span>
                            </span>
                          )}
                          {product.warranty && (
                            <span className="care-chip">
                              <ShieldCheck size={14} />
                              <span>{product.warranty}</span>
                            </span>
                          )}
                        </div>
                      )
                    )}

                    <button
                      className={`add-to-cart-btn ${addingToCart === product._id ? 'adding' : ''}`}
                      onClick={() => addToCart(product._id)}
                      disabled={product.stock === 0 || addingToCart === product._id}
                    >
                      {product.stock === 0 ? (
                        'Out of Stock'
                      ) : addingToCart === product._id ? (
                        <>
                          <Loader2 size={18} className="spin" />
                          Adding...
                        </>
                      ) : (
                        <>
                          <ShoppingCart size={18} />
                          Add to Cart
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Results Info */}
      <div className="results-info">
        Showing {products.length} product{products.length !== 1 ? 's' : ''}
      </div>
    </div>
  );
}

export default Shop;
