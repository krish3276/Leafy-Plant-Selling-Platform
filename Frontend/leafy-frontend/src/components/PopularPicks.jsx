import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import './PopularPicks.css';
import { productAPI } from '../utils/api';

const priceFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const getPopularBadge = (product) => {
  if (product.stock === 0) return { label: 'Out of Stock', type: 'out-of-stock' };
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

function PopularPicks() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPopularProducts();
  }, []);

  const fetchPopularProducts = async () => {
    try {
      setLoading(true);
      const response = await productAPI.getAllProducts({ sort: 'newest' });
      
      if (response.success) {
        // Get only first 4 products for Popular Picks
        setProducts(response.products.slice(0, 4));
      }
    } catch (error) {
      console.error('Error fetching popular products:', error);
      // Fallback to empty array if fetch fails
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <section className="popular-picks">
        <div className="popular-container">
          <h2 className="section-title">Our Popular Picks</h2>
          <div className="loading-message">Loading products...</div>
        </div>
      </section>
    );
  }

  if (products.length === 0) {
    return (
      <section className="popular-picks">
        <div className="popular-container">
          <h2 className="section-title">Our Popular Picks</h2>
          <p className="no-products-message">No products available at the moment.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="popular-picks">
      <div className="popular-container">
        <h2 className="section-title">Our Popular Picks</h2>
        <div className="products-grid">
          {products.map((product) => {
            const badge = getPopularBadge(product);
            const reviewCount = Array.isArray(product.reviews) ? product.reviews.length : 0;
            const hasRating = Number(product.rating) > 0 || reviewCount > 0;
            const hasDiscount =
              Number(product.originalPrice) > Number(product.price) &&
              Number(product.price) > 0;

            return (
              <div key={product._id} className="product-card">
                <Link to={`/product/${product._id}`} className="popular-image-link">
                  <div className="product-image">
                    <img src={product.image} alt={product.name} loading="lazy" />
                    {badge && (
                      <span className={`popular-badge badge-${badge.type}`}>
                        {badge.label}
                      </span>
                    )}
                    {hasRating && (
                      <div className="popular-rating-pill">
                        <span>{Number(product.rating).toFixed(1)}</span>
                        <Star size={12} fill="#134e35" stroke="#134e35" />
                        {reviewCount > 0 && (
                          <>
                            <span className="popular-rating-divider">|</span>
                            <span className="popular-rating-count">{reviewCount}</span>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </Link>

                <div className="product-info">
                  <Link to={`/product/${product._id}`} className="popular-title-link">
                    <h3 className="product-name">{product.name}</h3>
                  </Link>
                  {product.description && (
                    <p className="popular-subtitle">{product.description}</p>
                  )}
                  <div className="popular-footer">
                    <div className="popular-price-group">
                      <span className="product-price">
                        {priceFormatter.format(Number(product.price || 0))}
                      </span>
                      {hasDiscount && (
                        <span className="popular-original-price">
                          {priceFormatter.format(Number(product.originalPrice))}
                        </span>
                      )}
                    </div>
                    <Link to={`/product/${product._id}`} className="popular-view-btn">
                      View Product
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div className="view-all-container">
          <Link to="/shop" className="view-all-btn">
            View All Plants →
          </Link>
        </div>
      </div>
    </section>
  );
}

export default PopularPicks;
