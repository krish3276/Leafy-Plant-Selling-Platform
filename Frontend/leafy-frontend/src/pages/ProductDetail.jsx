import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  ShoppingCart,
  Heart,
  Minus,
  Plus,
  Sun,
  Droplets,
  Ruler,
  Leaf,
  Star,
  Truck,
  Shield,
  RotateCcw,
} from 'lucide-react';
import { authAPI, productAPI, cartAPI } from '../utils/api';
import '../styles/ProductDetail.css';

const priceFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);
  const [addingToWishlist, setAddingToWishlist] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [notification, setNotification] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState('');

  useEffect(() => {
    fetchProduct();
  }, [id]);

  useEffect(() => {
    const syncWishlistState = async () => {
      const token = localStorage.getItem('authToken');

      if (!token || !product) {
        setIsWishlisted(false);
        return;
      }

      try {
        const response = await authAPI.getProfile();
        const wishlist = response.user?.wishlist || [];
        setIsWishlisted(
          wishlist.some((item) => item._id === product._id || item === product._id)
        );
      } catch (error) {
        console.error('Error syncing wishlist state:', error);
      }
    };

    syncWishlistState();
  }, [product]);

  const fetchProduct = async () => {
    try {
      setLoading(true);
      const response = await productAPI.getProductById(id);
      if (response.success) {
        setProduct(response.product);
      } else {
        setError('Product not found');
      }
    } catch (err) {
      console.error('Error fetching product:', err);
      setError('Failed to load product');
    } finally {
      setLoading(false);
    }
  };

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleQuantityChange = (delta) => {
    const newQty = quantity + delta;
    if (newQty >= 1 && newQty <= (product?.stock || 10)) {
      setQuantity(newQty);
    }
  };

  const addToCart = async () => {
    const token = localStorage.getItem('authToken');

    if (!token) {
      showNotification('Please log in to add items to cart', 'error');
      setTimeout(() => navigate('/login'), 1500);
      return;
    }

    setAddingToCart(true);
    try {
      const response = await cartAPI.addToCart(product._id, quantity);
      if (response.success) {
        showNotification(`🌱 Added ${quantity} item(s) to cart!`, 'success');
        window.dispatchEvent(new CustomEvent('cartUpdated'));
      }
    } catch (err) {
      console.error('Error adding to cart:', err);
      showNotification(err.message || 'Failed to add to cart', 'error');
    } finally {
      setAddingToCart(false);
    }
  };

  const addToWishlist = async () => {
    const token = localStorage.getItem('authToken');

    if (!token) {
      showNotification('Please log in to save items to your wishlist', 'error');
      setTimeout(() => navigate('/login'), 1500);
      return;
    }

    if (isWishlisted) {
      showNotification('This plant is already in your wishlist', 'success');
      return;
    }

    setAddingToWishlist(true);
    try {
      const response = await authAPI.addToWishlist(product._id);
      if (response.success) {
        setIsWishlisted(true);
        showNotification(response.message || 'Added to wishlist!', 'success');
        const profileResponse = await authAPI.getProfile();
        if (profileResponse.success && profileResponse.user) {
          const normalizedUser = {
            ...profileResponse.user,
            name: `${profileResponse.user.firstName || ''} ${profileResponse.user.lastName || ''}`.trim(),
          };
          localStorage.setItem('user', JSON.stringify(normalizedUser));
        }
      }
    } catch (err) {
      console.error('Error adding to wishlist:', err);
      showNotification(err.message || 'Failed to add to wishlist', 'error');
    } finally {
      setAddingToWishlist(false);
    }
  };

  const getDifficultyColor = (difficulty) => {
    switch (difficulty) {
      case 'easy':
        return '#4caf50';
      case 'medium':
        return '#ff9800';
      case 'hard':
        return '#f44336';
      default:
        return '#666';
    }
  };

  const getSunlightIcon = (level) => {
    const count = level === 'low' ? 1 : level === 'medium' ? 2 : 3;
    return Array(count).fill('☀️').join('');
  };

  if (loading) {
    return (
      <div className="product-detail-container">
        <div className="product-loading">
          <div className="loader"></div>
          <p>Loading product...</p>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="product-detail-container">
        <div className="product-error">
          <h2>Product Not Found</h2>
          <p>{error}</p>
          <Link to="/shop" className="back-to-shop">
            Back to Shop
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="product-detail-container">
      {/* Notification */}
      {notification && (
        <div className={`product-notification ${notification.type}`}>
          {notification.message}
        </div>
      )}

      {/* Breadcrumb */}
      <div className="breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to="/shop">Shop</Link>
        <span>/</span>
        <Link to={`/shop/${product.category}`}>{product.category}</Link>
        <span>/</span>
        <span className="current">{product.name}</span>
      </div>

      <Link to="/shop" className="back-link">
        <ArrowLeft size={18} />
        Back to Shop
      </Link>

      <div className="product-detail-content">
        {/* Product Image */}
        <div className="product-image-section">
          <div className="main-image">
            <img src={product.image} alt={product.name} />
            {product.stock === 0 && (
              <div className="out-of-stock-overlay">Out of Stock</div>
            )}
            {product.stock > 0 && product.stock < 10 && (
              <div className="low-stock-badge">Only {product.stock} left!</div>
            )}
          </div>
        </div>

        {/* Product Info */}
        <div className="product-info-section">
          <span className="product-category-badge">{product.category}</span>
          <h1 className="product-title">{product.name}</h1>

          {/* Rating */}
          <div className="product-rating">
            <div className="stars">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  size={18}
                  fill={star <= Math.round(Number(product.rating || 0)) ? '#ffc107' : 'none'}
                  stroke={star <= Math.round(Number(product.rating || 0)) ? '#ffc107' : '#ddd'}
                />
              ))}
            </div>
            <a href="#reviews" className="rating-text">
              {Number(product.rating || 0).toFixed(1)} ({product.reviews?.length || 0}{' '}
              {product.reviews?.length === 1 ? 'review' : 'reviews'})
            </a>
          </div>

          <p className="product-price">{priceFormatter.format(Number(product.price || 0))}</p>

          <p className="product-description">{product.description}</p>

          {/* Plant Care Info - for plants */}
          {product.category !== 'accessories' && (
            <div className="care-info">
              <div className="care-item">
                <Sun size={20} />
                <div>
                  <span className="care-label">Sunlight</span>
                  <span className="care-value">{getSunlightIcon(product.sunlight)} {product.sunlight || 'Medium'}</span>
                </div>
              </div>
              <div className="care-item">
                <Droplets size={20} />
                <div>
                  <span className="care-label">Watering</span>
                  <span className="care-value">{product.waterFrequency || 'Once a week'}</span>
                </div>
              </div>
              <div className="care-item">
                <Ruler size={20} />
                <div>
                  <span className="care-label">Size</span>
                  <span className="care-value">{product.size || 'Medium'}</span>
                </div>
              </div>
              <div className="care-item">
                <Leaf size={20} />
                <div>
                  <span className="care-label">Difficulty</span>
                  <span
                    className="care-value"
                    style={{ color: getDifficultyColor(product.difficulty) }}
                  >
                    {product.difficulty || 'Medium'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Tool/Accessory Info - for accessories */}
          {product.category === 'accessories' && (
            <div className="care-info">
              {product.toolType && (
                <div className="care-item">
                  <span className="care-label">Type</span>
                  <span className="care-value">🛠️ {product.toolType.replace(/-/g, ' ')}</span>
                </div>
              )}
              {product.material && (
                <div className="care-item">
                  <span className="care-label">Material</span>
                  <span className="care-value">{product.material}</span>
                </div>
              )}
              {product.color && (
                <div className="care-item">
                  <span className="care-label">Color</span>
                  <span className="care-value">{product.color}</span>
                </div>
              )}
              {product.warranty && (
                <div className="care-item">
                  <Shield size={20} />
                  <div>
                    <span className="care-label">Warranty</span>
                    <span className="care-value">{product.warranty}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Additional Details for Accessories */}
          {product.category === 'accessories' && (
            <div className="additional-specs">
              {product.dimensions && (
                <div className="spec-item">
                  <strong>Dimensions:</strong> {product.dimensions}
                </div>
              )}
              {product.weight && (
                <div className="spec-item">
                  <strong>Weight:</strong> {product.weight}
                </div>
              )}
              {product.compatible && product.compatible.length > 0 && (
                <div className="spec-item">
                  <strong>Compatible With:</strong> {product.compatible.join(', ')}
                </div>
              )}
            </div>
          )}

          {/* Features */}
          {product.features && product.features.length > 0 && (
            <div className="product-features">
              <h3>Features</h3>
              <ul>
                {product.features.map((feature, index) => (
                  <li key={index}>✓ {feature}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Add to Cart Section */}
          <div className="add-to-cart-section">
            <div className="quantity-selector">
              <button
                onClick={() => handleQuantityChange(-1)}
                disabled={quantity <= 1}
              >
                <Minus size={18} />
              </button>
              <span className="quantity-value">{quantity}</span>
              <button
                onClick={() => handleQuantityChange(1)}
                disabled={quantity >= product.stock}
              >
                <Plus size={18} />
              </button>
            </div>

            <button
              className={`add-to-cart-btn ${addingToCart ? 'loading' : ''}`}
              onClick={addToCart}
              disabled={product.stock === 0 || addingToCart}
            >
              <ShoppingCart size={20} />
              {product.stock === 0
                ? 'Out of Stock'
                : addingToCart
                ? 'Adding...'
                : 'Add to Cart'}
            </button>

            <button
              className={`wishlist-btn ${isWishlisted ? 'active' : ''}`}
              title={isWishlisted ? 'Added to Wishlist' : 'Add to Wishlist'}
              onClick={addToWishlist}
              disabled={addingToWishlist}
            >
              <Heart size={20} fill={isWishlisted ? 'currentColor' : 'none'} />
            </button>
          </div>

          {/* Shipping Info */}
          <div className="shipping-info">
            <div className="shipping-item">
              <Truck size={18} />
              <span>Free shipping on orders over ₹50</span>
            </div>
            <div className="shipping-item">
              <Shield size={18} />
              <span>Plant health guarantee</span>
            </div>
            <div className="shipping-item">
              <RotateCcw size={18} />
              <span>30-day return policy</span>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Reviews Section */}
      <section id="reviews" className="product-reviews-section">
        <div className="reviews-header">
          <div>
            <h2>Customer Reviews</h2>
            <p className="reviews-subtitle">
              {product.reviews?.length > 0
                ? `${Number(product.rating || 0).toFixed(1)} out of 5 based on ${product.reviews.length} ${
                    product.reviews.length === 1 ? 'review' : 'reviews'
                  }`
                : 'No reviews yet — be the first to share your experience!'}
            </p>
          </div>
          {product.reviews?.length > 0 && (
            <div className="reviews-summary-badge">
              <Star size={20} fill="#ffc107" stroke="#ffc107" />
              <span>{Number(product.rating || 0).toFixed(1)}</span>
            </div>
          )}
        </div>

        <div className="reviews-layout">
          {/* Write a Review Form */}
          <div className="review-form-card">
            <h3>Write a Review</h3>
            {!localStorage.getItem('authToken') ? (
              <div className="review-login-prompt">
                <p>Please log in to share a review for this product.</p>
                <Link to="/login" className="review-login-btn">
                  Log In to Review
                </Link>
              </div>
            ) : (() => {
              let currentUserId = null;
              try {
                const stored = JSON.parse(localStorage.getItem('user') || 'null');
                currentUserId = stored?.id || stored?._id || null;
              } catch {
                currentUserId = null;
              }
              const alreadyReviewed =
                currentUserId &&
                Array.isArray(product.reviews) &&
                product.reviews.some((r) => String(r.user) === String(currentUserId));

              if (alreadyReviewed) {
                return (
                  <p className="already-reviewed-note">
                    You have already submitted a review for this product. Thank you for your feedback!
                  </p>
                );
              }

              const handleReviewSubmit = async (e) => {
                e.preventDefault();
                setReviewError('');
                if (!reviewComment.trim()) {
                  setReviewError('Please write a short comment before submitting.');
                  return;
                }
                try {
                  setSubmittingReview(true);
                  const res = await productAPI.addReview(product._id, {
                    rating: reviewRating,
                    comment: reviewComment.trim(),
                  });
                  if (res.success) {
                    setProduct((prev) => ({
                      ...prev,
                      reviews: res.reviews || prev.reviews,
                      rating: res.rating ?? prev.rating,
                    }));
                    setReviewComment('');
                    setReviewRating(5);
                    showNotification('Thank you! Your review has been posted.', 'success');
                  }
                } catch (err) {
                  setReviewError(err.message || 'Failed to submit review');
                } finally {
                  setSubmittingReview(false);
                }
              };

              return (
                <form className="review-form" onSubmit={handleReviewSubmit}>
                  <div className="review-rating-input">
                    <label>Your Rating</label>
                    <div className="star-picker">
                      {[1, 2, 3, 4, 5].map((star) => {
                        const active = star <= (hoverRating || reviewRating);
                        return (
                          <button
                            key={star}
                            type="button"
                            className="star-picker-btn"
                            onMouseEnter={() => setHoverRating(star)}
                            onMouseLeave={() => setHoverRating(0)}
                            onClick={() => setReviewRating(star)}
                            aria-label={`Rate ${star} out of 5`}
                          >
                            <Star
                              size={24}
                              fill={active ? '#ffc107' : 'none'}
                              stroke={active ? '#ffc107' : '#cbd5e1'}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="review-comment-input">
                    <label htmlFor="review-comment">Your Review</label>
                    <textarea
                      id="review-comment"
                      rows={4}
                      placeholder="How did your plant arrive? How is it growing?"
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      maxLength={500}
                      required
                    />
                  </div>

                  {reviewError && <p className="review-error-msg">{reviewError}</p>}

                  <button
                    type="submit"
                    className="submit-review-btn"
                    disabled={submittingReview}
                  >
                    {submittingReview ? 'Submitting...' : 'Submit Review'}
                  </button>
                </form>
              );
            })()}
          </div>

          {/* Reviews List */}
          <div className="reviews-list">
            {Array.isArray(product.reviews) && product.reviews.length > 0 ? (
              [...product.reviews]
                .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                .map((review, index) => (
                  <article key={review._id || index} className="review-card">
                    <div className="review-card-top">
                      <div>
                        <strong className="reviewer-name">{review.name || 'Customer'}</strong>
                        <span className="review-date">
                          {review.createdAt
                            ? new Date(review.createdAt).toLocaleDateString('en-IN', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                              })
                            : ''}
                        </span>
                      </div>
                      <div className="review-stars">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            size={15}
                            fill={star <= review.rating ? '#ffc107' : 'none'}
                            stroke={star <= review.rating ? '#ffc107' : '#d1d5db'}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="review-comment">{review.comment}</p>
                  </article>
                ))
            ) : (
              <div className="no-reviews-box">
                <p>No customer reviews yet for {product.name}.</p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export default ProductDetail;
