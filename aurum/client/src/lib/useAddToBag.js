import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';

export default function useAddToBag() {
  const { addToCart } = useAuth();
  const { notify } = useStore();
  return (product, size) => {
    if (!size || product.stock <= 0) return;
    addToCart(product, size.key, size.label, size.price);
    notify(`${product.name}, ${size.label.toLowerCase()}, is in your bag`, 'success');
  };
}
