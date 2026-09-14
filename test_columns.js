const url = "https://raqjssulymtgbeywdbjo.supabase.co/rest/v1/products";
const apikey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJhcWpzc3VseW10Z2JleXdkYmpvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkxMDA1MTIsImV4cCI6MjA5NDY3NjUxMn0.mnEwOHMM0vRjg54dvX5LIX56lshaRbiPUNVMPrTp4xo";
const payload = {
  "id": "test_123", "name": "Test", "original_price": 100, "cost_price": 50, "discount_percentage": 10,
  "category": "test", "subcategory": "test", "description": "test", "image": "test", "images": [], 
  "sizes": [], "colors": [], "size_options": [], "color_options": [], "color_image_map": {}, 
  "sku": "test", "stock_quantity": 10, "in_stock": true, "rating": 5, "reviews_count": 0, 
  "is_featured": false, "is_flash_sale": false, "is_new": false, "is_best_seller": false, 
  "is_most_loved": false, "daily_drop": false, "video_url": "test", "status": "published",
  "created_at": new Date().toISOString(), "updated_at": new Date().toISOString()
};

async function findMissing() {
  while (true) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "apikey": apikey, "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (data.message && data.message.includes("Could not find the '")) {
      const col = data.message.split("'")[1];
      console.log("Missing column:", col);
      delete payload[col];
    } else {
      console.log("Result:", data);
      break;
    }
  }
}
findMissing();
