'use client';

import { useEffect, useState } from 'react';
import JsBarcode from 'jsbarcode';

interface InventoryItem {
  id: string;
  product_name: string;
  brand_name: string;
  product_size: string; // New Field
  barcode_digits: string;
}

export default function ItemDatabase() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchItems = async () => {
    setLoading(true);
    try {
      const res = await fetch('https://conchological-nontypographical-racheal.ngrok-free.dev/api/items', {
        cache: 'no-store' // Ensure we don't get cached data
      });
      const data = await res.json();
      setItems(data);
    } catch (err) {
      console.error("Failed to fetch inventory:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  useEffect(() => {
    items.forEach((item) => {
      const element = document.getElementById(`barcode-${item.id}`);
      if (element) {
        JsBarcode(element, item.barcode_digits, {
          format: "CODE128",
          width: 1.5,
          height: 40,
          displayValue: true,
          fontSize: 12,
          background: "transparent"
        });
      }
    });
  }, [items]);

  return (
    <div className="min-h-screen bg-gray-50 p-8 text-gray-900">
      <header className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Inventory Dashboard</h1>
          <p className="text-sm text-gray-500">Managing professional warehouse stock</p>
        </div>
        <button 
          onClick={fetchItems}
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium transition-colors shadow-sm"
        >
          {loading ? 'Refreshing...' : 'Refresh Data'}
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {items.map((item) => (
          <div key={item.id} className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-all">
            <div className="mb-4 flex justify-between items-start">
              <div>
                <h2 className="text-xl font-bold text-blue-600 leading-tight">{item.product_name}</h2>
                <p className="text-sm text-gray-500 uppercase font-semibold tracking-wide">
                  {item.brand_name || "Generic"}
                </p>
              </div>
              {item.product_size && (
                <span className="bg-gray-100 text-gray-700 text-xs font-bold px-2 py-1 rounded border border-gray-300">
                  {item.product_size}
                </span>
              )}
            </div>
            
            <div className="flex justify-center bg-gray-50 p-4 rounded-lg border border-dashed border-gray-200">
                <svg id={`barcode-${item.id}`}></svg>
            </div>
          </div>
        ))}
      </div>
      
      {!loading && items.length === 0 && (
        <div className="text-center py-20 bg-white rounded-2xl border-2 border-dashed border-gray-200">
          <p className="text-gray-400 text-lg">Your warehouse is currently empty.</p>
          <p className="text-sm text-gray-400">Scan an item with the Android app to begin.</p>
        </div>
      )}
    </div>
  );
}